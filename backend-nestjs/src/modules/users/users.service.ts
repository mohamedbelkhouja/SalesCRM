import {
  Injectable,
  NotFoundException,
  UnprocessableEntityException,
} from '@nestjs/common';
import * as crypto from 'crypto';
import { PrismaService } from '../../database/prisma.service';
import { hashPassword } from '../../common/utils/password.util';
import { MailService } from '../mail/mail.service';
import { ActivityLogService } from '../activity-logs/activity-logs.service';
import { CreateUserDto } from './dto/create-user.dto';
import { UpdateUserDto } from './dto/update-user.dto';
import { sanitizeUser } from '../../common/utils/sanitize-user.util';
export { sanitizeUser } from '../../common/utils/sanitize-user.util';

@Injectable()
export class UsersService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly mailService: MailService,
    private readonly activityLogService: ActivityLogService,
  ) {}

  async findAllCommercials() {
    const commercials = await this.prisma.users.findMany({
      where: { role: 'commercial' },
      orderBy: { name: 'asc' },
    });

    return commercials.map(sanitizeUser);
  }

  async findOne(id: number) {
    const user = await this.prisma.users.findUnique({
      where: { id: BigInt(id) },
    });

    if (!user || user.role !== 'commercial') {
      throw new NotFoundException('Commercial non trouvé.');
    }

    return sanitizeUser(user);
  }

  async create(dto: CreateUserDto, adminUser: any) {
    // Unique email check
    const existing = await this.prisma.users.findUnique({
      where: { email: dto.email },
    });

    if (existing) {
      throw new UnprocessableEntityException({
        message: 'Cette adresse email est déjà utilisée.',
        errors: {
          email: ['Cette adresse email est déjà utilisée.'],
        },
      });
    }

    // Generate temporary 12-char random alphanumeric password
    const chars = 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789!@#$%&*';
    let temporaryPassword = '';
    const bytes = crypto.randomBytes(12);
    for (let i = 0; i < 12; i++) {
      temporaryPassword += chars[bytes[i] % chars.length];
    }

    const hashedPassword = await hashPassword(temporaryPassword);
    const now = new Date();

    const created = await this.prisma.users.create({
      data: {
        name: dto.name,
        email: dto.email,
        password: hashedPassword,
        role: 'commercial',
        active: true,
        must_change_password: true,
        created_at: now,
        updated_at: now,
      },
    });

    const [, emailSent] = await Promise.all([
      this.activityLogService.log({
        userId: adminUser.id,
        action: 'Création du compte commercial',
        tableName: 'users',
        recordId: created.id,
        details: {
          admin: {
            id: adminUser.id,
            name: adminUser.name,
            email: adminUser.email,
          },
          commercial: {
            id: Number(created.id),
            name: created.name,
            email: created.email,
          },
        },
      }),
      this.mailService.sendCommercialWelcomeEmail(created, temporaryPassword),
    ]);

    const message = emailSent
      ? 'Le compte commercial a été créé avec succès. Les identifiants de connexion ont été envoyés par email.'
      : "Le compte commercial a été créé avec succès, mais l'email n'a pas pu être envoyé. Veuillez contacter le commercial manuellement.";

    return {
      message,
      email_sent: emailSent,
      user: {
        id: Number(created.id),
        name: created.name,
        email: created.email,
        role: created.role,
        active: created.active,
        must_change_password: created.must_change_password,
      },
    };
  }

  async update(id: number, dto: UpdateUserDto, adminUser: any) {
    const user = await this.prisma.users.findUnique({
      where: { id: BigInt(id) },
    });

    if (!user || user.role !== 'commercial') {
      throw new NotFoundException('Commercial non trouvé.');
    }

    // Check unique email excluding current id
    const existing = await this.prisma.users.findFirst({
      where: {
        email: dto.email,
        NOT: { id: BigInt(id) },
      },
    });

    if (existing) {
      throw new UnprocessableEntityException({
        message: 'Cette adresse email est déjà utilisée.',
        errors: {
          email: ['Cette adresse email est déjà utilisée.'],
        },
      });
    }

    const updateData: any = {
      name: dto.name,
      email: dto.email,
      updated_at: new Date(),
    };

    if (dto.password && dto.password.trim() !== '') {
      updateData.password = await hashPassword(dto.password);
    }

    const updated = await this.prisma.users.update({
      where: { id: BigInt(id) },
      data: updateData,
    });

    // Audit Log
    await this.activityLogService.log({
      userId: adminUser.id,
      action: 'update_commercial',
      tableName: 'users',
      recordId: updated.id,
      details: { email: updated.email, name: updated.name },
    });

    return sanitizeUser(updated);
  }

  async toggleActive(id: number, adminUser: any) {
    const user = await this.prisma.users.findUnique({
      where: { id: BigInt(id) },
    });

    if (!user || user.role !== 'commercial') {
      throw new NotFoundException('Commercial non trouvé.');
    }

    const newActive = !user.active;

    const updated = await this.prisma.users.update({
      where: { id: BigInt(id) },
      data: {
        active: newActive,
        updated_at: new Date(),
      },
    });

    // Audit Log
    await this.activityLogService.log({
      userId: adminUser.id,
      action: newActive ? 'reactivate_account' : 'deactivate_account',
      tableName: 'users',
      recordId: updated.id,
      details: { email: updated.email, active: newActive },
    });

    return {
      message: newActive
        ? 'Compte réactivé avec succès.'
        : 'Compte désactivé avec succès.',
      user: sanitizeUser(updated),
    };
  }
}
