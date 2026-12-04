import {
  Injectable,
  NotFoundException,
  ForbiddenException,
  UnprocessableEntityException,
} from '@nestjs/common';
import { PrismaService } from '../../database/prisma.service';
import { ActivityLogService } from '../activity-logs/activity-logs.service';
import { sanitizeUser } from '../users/users.service';
import { CreateClientDto } from './dto/create-client.dto';
import { UpdateClientDto } from './dto/update-client.dto';

export function formatClient(client: any) {
  if (!client) return null;
  const { users, ...rest } = client;
  return {
    ...rest,
    commercial: users ? sanitizeUser(users) : undefined,
  };
}

@Injectable()
export class ClientsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly activityLogService: ActivityLogService,
  ) {}

  async findAll(user: any) {
    const where: any = {};
    if (user.role === 'commercial') {
      where.commercial_id = BigInt(user.id);
    }

    const clientsList = await this.prisma.clients.findMany({
      where,
      include: { users: true },
      orderBy: { created_at: 'desc' },
    });

    return clientsList.map(formatClient);
  }

  async getRegions(user: any) {
    const where: any = {
      region: { not: '' },
    };

    if (user.role === 'commercial') {
      where.commercial_id = BigInt(user.id);
    }

    const records = await this.prisma.clients.findMany({
      where,
      select: { region: true },
      distinct: ['region'],
      orderBy: { region: 'asc' },
    });

    return records.map((r) => r.region).filter(Boolean);
  }

  async findOne(id: number, user: any) {
    const client = await this.prisma.clients.findUnique({
      where: { id: BigInt(id) },
      include: { users: true },
    });

    if (!client) {
      throw new NotFoundException('Client non trouvé.');
    }

    if (user.role === 'commercial' && Number(client.commercial_id) !== Number(user.id)) {
      throw new ForbiddenException('Accès interdit à ce client.');
    }

    return formatClient(client);
  }

  async create(dto: CreateClientDto, user: any) {
    let commercialId: bigint;

    if (user.role === 'admin') {
      if (!dto.commercial_id) {
        throw new UnprocessableEntityException({
          message: 'The commercial id field is required.',
          errors: {
            commercial_id: ['The commercial id field is required.'],
          },
        });
      }

      const commUser = await this.prisma.users.findUnique({
        where: { id: BigInt(dto.commercial_id) },
      });

      if (!commUser) {
        throw new UnprocessableEntityException({
          message: 'The selected commercial id is invalid.',
          errors: {
            commercial_id: ['The selected commercial id is invalid.'],
          },
        });
      }

      commercialId = BigInt(dto.commercial_id);
    } else {
      commercialId = BigInt(user.id);
    }

    const now = new Date();
    const created = await this.prisma.clients.create({
      data: {
        nom: dto.nom,
        prenom: dto.prenom,
        telephone: dto.telephone,
        email: dto.email,
        adresse: dto.adresse,
        region: dto.region,
        entreprise: dto.entreprise,
        commercial_id: commercialId,
        created_at: now,
        updated_at: now,
      },
    });

    // Inline Activity Logging
    await this.activityLogService.log({
      userId: user.id,
      action: 'create_client',
      tableName: 'clients',
      recordId: created.id,
      details: {
        nom: created.nom,
        prenom: created.prenom,
        entreprise: created.entreprise,
        commercial_id: Number(created.commercial_id),
      },
    });

    return created;
  }

  async update(id: number, dto: UpdateClientDto, user: any) {
    const client = await this.prisma.clients.findUnique({
      where: { id: BigInt(id) },
    });

    if (!client) {
      throw new NotFoundException('Client non trouvé.');
    }

    if (user.role === 'commercial' && Number(client.commercial_id) !== Number(user.id)) {
      throw new ForbiddenException('Accès interdit à ce client.');
    }

    let commercialId = client.commercial_id;

    if (user.role === 'admin') {
      if (!dto.commercial_id) {
        throw new UnprocessableEntityException({
          message: 'The commercial id field is required.',
          errors: {
            commercial_id: ['The commercial id field is required.'],
          },
        });
      }

      const commUser = await this.prisma.users.findUnique({
        where: { id: BigInt(dto.commercial_id) },
      });

      if (!commUser) {
        throw new UnprocessableEntityException({
          message: 'The selected commercial id is invalid.',
          errors: {
            commercial_id: ['The selected commercial id is invalid.'],
          },
        });
      }

      commercialId = BigInt(dto.commercial_id);
    }

    const oldValues: any = {};
    const newValues: any = {};

    const fieldsToTrack: (keyof typeof dto)[] = [
      'nom',
      'prenom',
      'telephone',
      'email',
      'adresse',
      'region',
      'entreprise',
    ];

    for (const field of fieldsToTrack) {
      if ((client as any)[field] !== dto[field]) {
        oldValues[field] = (client as any)[field];
        newValues[field] = dto[field];
      }
    }

    if (Number(client.commercial_id) !== Number(commercialId)) {
      oldValues['commercial_id'] = Number(client.commercial_id);
      newValues['commercial_id'] = Number(commercialId);
    }

    const updated = await this.prisma.clients.update({
      where: { id: BigInt(id) },
      data: {
        nom: dto.nom,
        prenom: dto.prenom,
        telephone: dto.telephone,
        email: dto.email,
        adresse: dto.adresse,
        region: dto.region,
        entreprise: dto.entreprise,
        commercial_id: commercialId,
        updated_at: new Date(),
      },
    });

    await this.activityLogService.log({
      userId: user.id,
      action: 'update_client',
      tableName: 'clients',
      recordId: updated.id,
      details: {
        old: oldValues,
        new: newValues,
      },
    });

    return updated;
  }

  async destroy(id: number, user: any) {
    const client = await this.prisma.clients.findUnique({
      where: { id: BigInt(id) },
    });

    if (!client) {
      throw new NotFoundException('Client non trouvé.');
    }

    if (user.role === 'commercial' && Number(client.commercial_id) !== Number(user.id)) {
      throw new ForbiddenException('Accès interdit.');
    }

    await this.prisma.clients.delete({
      where: { id: BigInt(id) },
    });

    return {
      message: 'Client supprimé avec succès.',
    };
  }
}
