import {
  Injectable,
  NotFoundException,
  UnprocessableEntityException,
} from '@nestjs/common';
import { PrismaService } from '../../database/prisma.service';
import { ActivityLogService } from '../activity-logs/activity-logs.service';
import { CreateServiceDto } from './dto/create-service.dto';
import { UpdateServiceDto } from './dto/update-service.dto';

@Injectable()
export class ServicesService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly activityLogService: ActivityLogService,
  ) {}

  async findAll(onlyActive = false) {
    const where: any = {};
    if (onlyActive) {
      where.active = true;
    }

    return this.prisma.services.findMany({
      where,
      orderBy: { name: 'asc' },
    });
  }

  async create(dto: CreateServiceDto, adminUser: any) {
    const existing = await this.prisma.services.findFirst({
      where: { name: dto.name },
    });

    if (existing) {
      throw new UnprocessableEntityException({
        message: 'The name has already been taken.',
        errors: {
          name: ['The name has already been taken.'],
        },
      });
    }

    const now = new Date();
    const service = await this.prisma.services.create({
      data: {
        name: dto.name,
        description: dto.description ?? null,
        active: true,
        created_at: now,
        updated_at: now,
      },
    });

    await this.activityLogService.log({
      userId: adminUser.id,
      action: 'create_service',
      tableName: 'services',
      recordId: service.id,
      details: { name: service.name },
    });

    return service;
  }

  async update(id: number, dto: UpdateServiceDto, adminUser: any) {
    const service = await this.prisma.services.findUnique({
      where: { id: BigInt(id) },
    });

    if (!service) {
      throw new NotFoundException('Service non trouvé.');
    }

    const existing = await this.prisma.services.findFirst({
      where: {
        name: dto.name,
        NOT: { id: BigInt(id) },
      },
    });

    if (existing) {
      throw new UnprocessableEntityException({
        message: 'The name has already been taken.',
        errors: {
          name: ['The name has already been taken.'],
        },
      });
    }

    const updated = await this.prisma.services.update({
      where: { id: BigInt(id) },
      data: {
        name: dto.name,
        description: dto.description ?? null,
        updated_at: new Date(),
      },
    });

    await this.activityLogService.log({
      userId: adminUser.id,
      action: 'update_service',
      tableName: 'services',
      recordId: updated.id,
      details: { name: updated.name },
    });

    return updated;
  }

  async toggleActive(id: number, adminUser: any) {
    const service = await this.prisma.services.findUnique({
      where: { id: BigInt(id) },
    });

    if (!service) {
      throw new NotFoundException('Service non trouvé.');
    }

    const newActive = !service.active;
    const updated = await this.prisma.services.update({
      where: { id: BigInt(id) },
      data: {
        active: newActive,
        updated_at: new Date(),
      },
    });

    await this.activityLogService.log({
      userId: adminUser.id,
      action: newActive ? 'activate_service' : 'deactivate_service',
      tableName: 'services',
      recordId: updated.id,
      details: { name: updated.name, active: newActive },
    });

    return {
      message: newActive
        ? 'Service activé avec succès.'
        : 'Service désactivé avec succès.',
      service: updated,
    };
  }
}
