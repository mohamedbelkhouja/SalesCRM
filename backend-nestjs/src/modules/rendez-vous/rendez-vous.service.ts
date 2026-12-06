import {
  Injectable,
  NotFoundException,
  ForbiddenException,
  UnprocessableEntityException,
} from '@nestjs/common';
import { PrismaService } from '../../database/prisma.service';
import { ActivityLogService } from '../activity-logs/activity-logs.service';
import { MailService } from '../mail/mail.service';
import { sanitizeUser } from '../users/users.service';
import { CreateRendezVousDto } from './dto/create-rendez-vous.dto';
import { UpdateRendezVousDto } from './dto/update-rendez-vous.dto';

export function formatHeure(d: any): string {
  if (typeof d === 'string') {
    const parts = d.split(':');
    if (parts.length === 2) return `${d}:00`;
    return d;
  }
  if (d instanceof Date) {
    const hours = d.getUTCHours().toString().padStart(2, '0');
    const minutes = d.getUTCMinutes().toString().padStart(2, '0');
    const seconds = d.getUTCSeconds().toString().padStart(2, '0');
    return `${hours}:${minutes}:${seconds}`;
  }
  return String(d);
}

export function parseHeure(h: string): Date {
  const parts = h.trim().split(':');
  const hh = parts[0].padStart(2, '0');
  const mm = (parts[1] || '00').padStart(2, '0');
  const ss = (parts[2] || '00').padStart(2, '0');
  return new Date(`1970-01-01T${hh}:${mm}:${ss}.000Z`);
}

export function formatRendezVous(rdv: any) {
  if (!rdv) return null;
  const { clients, services, users, contacts, heure, ...rest } = rdv;
  return {
    ...rest,
    heure: formatHeure(heure),
    client: clients ?? undefined,
    service: services ?? undefined,
    commercial: users ? sanitizeUser(users) : undefined,
    contact: contacts ?? undefined,
  };
}

@Injectable()
export class RendezVousService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly activityLogService: ActivityLogService,
    private readonly mailService: MailService,
  ) {}

  async findAll(user: any) {
    const where: any = {};
    if (user.role === 'commercial') {
      where.commercial_id = BigInt(user.id);
    }

    const rdvs = await this.prisma.rendez_vous.findMany({
      where,
      include: {
        clients: true,
        services: true,
        users: true,
        contacts: true,
      },
      orderBy: [{ date_rdv: 'asc' }, { heure: 'asc' }],
    });

    return rdvs.map(formatRendezVous);
  }

  async findOne(id: number, user: any) {
    const rdv = await this.prisma.rendez_vous.findUnique({
      where: { id: BigInt(id) },
      include: {
        clients: true,
        services: true,
        users: true,
        contacts: true,
      },
    });

    if (!rdv) {
      throw new NotFoundException('Rendez-vous non trouvé.');
    }

    if (user.role === 'commercial' && Number(rdv.commercial_id) !== Number(user.id)) {
      throw new ForbiddenException('Accès interdit.');
    }

    return formatRendezVous(rdv);
  }

  async create(dto: CreateRendezVousDto, user: any) {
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
      commercialId = BigInt(dto.commercial_id);
    } else {
      commercialId = BigInt(user.id);
    }

    const now = new Date();
    const created = await this.prisma.rendez_vous.create({
      data: {
        client_id: BigInt(dto.client_id),
        commercial_id: commercialId,
        service_id: BigInt(dto.service_id),
        contact_id: dto.contact_id ? BigInt(dto.contact_id) : null,
        date_rdv: new Date(dto.date_rdv),
        heure: parseHeure(dto.heure),
        etat: 'Planifié',
        resultat: null,
        remarque: dto.remarque ?? null,
        created_at: now,
        updated_at: now,
      },
    });

    const formattedDate = created.date_rdv.toISOString().split('T')[0];
    const heureString = formatHeure(created.heure);

    // 1. Parallel Activity Logging + fetch commercial & service
    const [, commercial, service] = await Promise.all([
      this.activityLogService.log({
        userId: user.id ?? Number(created.commercial_id),
        action: 'create_appointment',
        tableName: 'rendez_vous',
        recordId: created.id,
        details: {
          client_id: Number(created.client_id),
          service_id: Number(created.service_id),
          date_rdv: formattedDate,
          heure: heureString,
          etat: created.etat,
        },
      }),
      this.prisma.users.findUnique({
        where: { id: commercialId },
      }),
      this.prisma.services.findUnique({
        where: { id: BigInt(dto.service_id) },
      }),
    ]);

    if (commercial) {
      const titre = 'Rendez-vous commercial imminent';
      const clientName = `${client.nom} ${client.prenom}`;
      const serviceName = service ? service.name : '';
      const dateParts = formattedDate.split('-');
      const dateStr = `${dateParts[2]}/${dateParts[1]}/${dateParts[0]}`;

      const notificationMessage = `Bonjour ${commercial.name},\n\nUn rendez-vous d'affaires imminent requiert votre attention :\n\nClient : ${clientName} (${client.entreprise || 'Particulier'})\nService : ${serviceName}\nDate : ${dateStr}\nHeure : ${heureString}\nRemarque : ${created.remarque || 'Aucune'}`;

      await this.prisma.notifications.create({
        data: {
          user_id: commercial.id,
          titre,
          message: notificationMessage,
          lu: false,
          created_at: now,
          updated_at: now,
        },
      });

      // Fire-and-forget SMTP email so slow mail servers don't delay API response
      void this.mailService
        .sendRdvNotificationEmail(commercial, {
          clientName,
          entreprise: client.entreprise,
          serviceName,
          dateStr,
          heureStr: heureString,
          remarque: created.remarque,
        })
        .catch(() => undefined);
    }

    return {
      ...created,
      heure: heureString,
    };
  }

  async update(id: number, dto: UpdateRendezVousDto, user: any) {
    const rdv = await this.prisma.rendez_vous.findUnique({
      where: { id: BigInt(id) },
    });

    if (!rdv) {
      throw new NotFoundException('Rendez-vous non trouvé.');
    }

    if (user.role === 'commercial' && Number(rdv.commercial_id) !== Number(user.id)) {
      throw new ForbiddenException('Accès interdit.');
    }

    if (dto.etat === 'Réalisé' && (!dto.resultat || dto.resultat.trim() === '')) {
      throw new UnprocessableEntityException({
        message: 'The resultat field is required when etat is Réalisé.',
        errors: {
          resultat: ['The resultat field is required when etat is Réalisé.'],
        },
      });
    }

    const updatedResultat = dto.etat === 'Réalisé' ? (dto.resultat ?? null) : null;

    const oldValues: any = {
      service_id: Number(rdv.service_id),
      date_rdv: rdv.date_rdv.toISOString().split('T')[0],
      heure: formatHeure(rdv.heure),
      etat: rdv.etat,
      resultat: rdv.resultat,
      remarque: rdv.remarque,
    };

    const newValues: any = {
      service_id: dto.service_id,
      date_rdv: dto.date_rdv,
      heure: dto.heure,
      etat: dto.etat,
      resultat: updatedResultat,
      remarque: dto.remarque ?? null,
    };

    const updated = await this.prisma.rendez_vous.update({
      where: { id: BigInt(id) },
      data: {
        service_id: BigInt(dto.service_id),
        date_rdv: new Date(dto.date_rdv),
        heure: parseHeure(dto.heure),
        etat: dto.etat,
        resultat: updatedResultat,
        remarque: dto.remarque ?? null,
        updated_at: new Date(),
      },
    });

    await this.activityLogService.log({
      userId: user.id ?? Number(rdv.commercial_id),
      action: 'update_appointment',
      tableName: 'rendez_vous',
      recordId: updated.id,
      details: {
        old: oldValues,
        new: newValues,
      },
    });

    return {
      ...updated,
      heure: formatHeure(updated.heure),
    };
  }
}
