import {
  Injectable,
  NotFoundException,
  ForbiddenException,
  UnprocessableEntityException,
} from '@nestjs/common';
import { PrismaService } from '../../database/prisma.service';
import { ActivityLogService } from '../activity-logs/activity-logs.service';
import { CreateRappelDto } from './dto/create-rappel.dto';
import { UpdateRappelStatusDto } from './dto/update-rappel-status.dto';

export function formatRappel(rappel: any) {
  if (!rappel) return null;
  const { contacts, clients, services, ...rest } = rappel;
  return {
    ...rest,
    contact: contacts ?? undefined,
    client: clients ?? undefined,
    service: services ?? undefined,
  };
}

@Injectable()
export class RappelsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly activityLogService: ActivityLogService,
  ) {}

  async findAll(user: any) {
    const where: any = {};
    if (user.role === 'commercial') {
      where.clients = {
        commercial_id: BigInt(user.id),
      };
    }

    const rappelsList = await this.prisma.rappels.findMany({
      where,
      include: {
        contacts: true,
        clients: true,
        services: true,
      },
      orderBy: { date_rappel: 'asc' },
    });

    return rappelsList.map(formatRappel);
  }

  async create(dto: CreateRappelDto, user: any) {
    const client = await this.prisma.clients.findUnique({
      where: { id: BigInt(dto.client_id) },
    });

    if (!client) {
      throw new NotFoundException('Client non trouvé.');
    }

    if (user.role === 'commercial' && Number(client.commercial_id) !== Number(user.id)) {
      throw new ForbiddenException(
        'Accès interdit. Ce client ne fait pas partie de votre portefeuille.',
      );
    }

    const now = new Date();
    const created = await this.prisma.rappels.create({
      data: {
        contact_id: null,
        client_id: BigInt(dto.client_id),
        service_id: BigInt(dto.service_id),
        date_rappel: new Date(dto.date_rappel),
        etat: 'En attente',
        raison: null,
        created_at: now,
        updated_at: now,
      },
    });

    return created;
  }

  async updateStatus(id: number, dto: UpdateRappelStatusDto, user: any) {
    const rappel = await this.prisma.rappels.findUnique({
      where: { id: BigInt(id) },
      include: {
        clients: true,
        contacts: true,
      },
    });

    if (!rappel) {
      throw new NotFoundException('Rappel non trouvé.');
    }

    if (
      user.role === 'commercial' &&
      rappel.clients &&
      Number(rappel.clients.commercial_id) !== Number(user.id)
    ) {
      throw new ForbiddenException('Accès interdit.');
    }

    if (dto.etat === 'Non traité' && (!dto.raison || dto.raison.trim() === '')) {
      throw new UnprocessableEntityException({
        message: 'The raison field is required when etat is Non traité.',
        errors: {
          raison: ['The raison field is required when etat is Non traité.'],
        },
      });
    }

    const oldEtat = rappel.etat;
    const newRaison = dto.etat === 'Non traité' ? (dto.raison ?? null) : null;

    const updated = await this.prisma.rappels.update({
      where: { id: BigInt(id) },
      data: {
        etat: dto.etat,
        raison: newRaison,
        updated_at: new Date(),
      },
    });

    if (oldEtat !== updated.etat) {
      const commId = rappel.contacts
        ? Number(rappel.contacts.commercial_id)
        : rappel.clients
          ? Number(rappel.clients.commercial_id)
          : null;

      await this.activityLogService.log({
        userId: user.id ?? commId,
        action: 'update_rappel_status',
        tableName: 'rappels',
        recordId: updated.id,
        details: {
          old_status: oldEtat,
          new_status: updated.etat,
          raison: updated.raison,
        },
      });
    }

    return {
      message: 'Statut du rappel mis à jour avec succès.',
      rappel: updated,
    };
  }
}
