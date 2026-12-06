import {
  Injectable,
  NotFoundException,
  ForbiddenException,
} from '@nestjs/common';
import { PrismaService } from '../../database/prisma.service';
import { ActivityLogService } from '../activity-logs/activity-logs.service';
import { sanitizeUser } from '../users/users.service';
import { CreateContactDto } from './dto/create-contact.dto';

export function formatContact(contact: any) {
  if (!contact) return null;
  const { clients, services, users, ...rest } = contact;
  return {
    ...rest,
    client: clients ?? undefined,
    service: services ?? undefined,
    commercial: users ? sanitizeUser(users) : undefined,
  };
}

@Injectable()
export class ContactsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly activityLogService: ActivityLogService,
  ) {}

  async findAll(user: any) {
    const where: any = {};
    if (user.role === 'commercial') {
      where.commercial_id = BigInt(user.id);
    }

    const contactsList = await this.prisma.contacts.findMany({
      where,
      include: {
        clients: true,
        services: true,
        users: true,
      },
      orderBy: { created_at: 'desc' },
    });

    return contactsList.map(formatContact);
  }

  async findOne(id: number, user: any) {
    const contact = await this.prisma.contacts.findUnique({
      where: { id: BigInt(id) },
      include: {
        clients: true,
        services: true,
        users: true,
        rappels: true,
      },
    });

    if (!contact) {
      throw new NotFoundException('Contact non trouvé.');
    }

    if (user.role === 'commercial' && Number(contact.commercial_id) !== Number(user.id)) {
      throw new ForbiddenException('Accès interdit.');
    }

    return formatContact(contact);
  }

  async create(dto: CreateContactDto, user: any) {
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

    const commercialId =
      user.role === 'commercial' ? BigInt(user.id) : client.commercial_id;

    const now = new Date();
    const contact = await this.prisma.contacts.create({
      data: {
        client_id: BigInt(dto.client_id),
        commercial_id: commercialId,
        service_id: BigInt(dto.service_id),
        date_contact: new Date(dto.date_contact),
        type_contact: dto.type_contact,
        duree: dto.duree,
        remarque: dto.remarque ?? null,
        avis: dto.avis,
        created_at: now,
        updated_at: now,
      },
    });

    // Inline Activity Logging (parallelized with optional rappel creation)
    const logPromise = this.activityLogService.log({
      userId: user.id ?? Number(contact.commercial_id),
      action: 'create_contact',
      tableName: 'contacts',
      recordId: contact.id,
      details: {
        client_id: Number(contact.client_id),
        service_id: Number(contact.service_id),
        type_contact: contact.type_contact,
        avis: contact.avis,
      },
    });

    if (dto.date_rappel && dto.date_rappel.trim() !== '') {
      const [, createdRappel] = await Promise.all([
        logPromise,
        this.prisma.rappels.create({
          data: {
            contact_id: contact.id,
            client_id: contact.client_id,
            service_id: contact.service_id,
            date_rappel: new Date(dto.date_rappel),
            etat: 'En attente',
            raison: null,
            created_at: now,
            updated_at: now,
          },
        }),
      ]);

      return {
        ...contact,
        rappels: [createdRappel],
      };
    }

    await logPromise;
    return contact;
  }
}
