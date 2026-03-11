import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Notification, NotificationType } from './notification.entity';
import { NotificationsGateway } from './notifications.gateway';

@Injectable()
export class NotificationsService {
  constructor(
    @InjectRepository(Notification)
    private readonly notifRepo: Repository<Notification>,
    private readonly gateway: NotificationsGateway,
  ) {}

  async create(data: {
    userId: string;
    actorId: string;
    type: NotificationType;
    entityId?: string;
    entityType?: string;
  }) {
    const notif = this.notifRepo.create(data);
    const saved = await this.notifRepo.save(notif);

    // Push real-time via WebSocket
    this.gateway.sendNotification(data.userId, saved);

    return saved;
  }

  async getUserNotifications(userId: string, limit = 20, offset = 0) {
    return this.notifRepo.find({
      where: { userId },
      relations: ['actor'],
      order: { createdAt: 'DESC' },
      take: limit,
      skip: offset,
    });
  }

  async markAllSeen(userId: string) {
    await this.notifRepo.update({ userId, seen: false }, { seen: true });
  }

  async getUnseenCount(userId: string) {
    const count = await this.notifRepo.count({ where: { userId, seen: false } });
    return { count };
  }
}
