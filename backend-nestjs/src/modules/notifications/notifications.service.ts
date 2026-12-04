import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../database/prisma.service';

@Injectable()
export class NotificationsService {
  constructor(private readonly prisma: PrismaService) {}

  async findAll(userId: number) {
    return this.prisma.notifications.findMany({
      where: { user_id: BigInt(userId) },
      orderBy: { created_at: 'desc' },
    });
  }

  async markAsRead(id: number, userId: number) {
    const notification = await this.prisma.notifications.findFirst({
      where: {
        id: BigInt(id),
        user_id: BigInt(userId),
      },
    });

    if (!notification) {
      throw new NotFoundException('Notification non trouvée.');
    }

    const updated = await this.prisma.notifications.update({
      where: { id: BigInt(id) },
      data: {
        lu: true,
        updated_at: new Date(),
      },
    });

    return {
      message: 'Notification marquée comme lue.',
      notification: updated,
    };
  }

  async markAllAsRead(userId: number) {
    await this.prisma.notifications.updateMany({
      where: {
        user_id: BigInt(userId),
        lu: false,
      },
      data: {
        lu: true,
        updated_at: new Date(),
      },
    });

    return {
      message: 'Toutes les notifications ont été marquées comme lues.',
    };
  }
}
