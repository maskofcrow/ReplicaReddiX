import {
  Entity, PrimaryGeneratedColumn, Column, CreateDateColumn,
  ManyToOne, JoinColumn, Index,
} from 'typeorm';
import { User } from '../users/entities/user.entity';

export enum NotificationType {
  LIKE = 'like',
  COMMENT = 'comment',
  FOLLOW = 'follow',
  MENTION = 'mention',
  NEW_POST_IN_TOPIC = 'new_post_in_topic',
  REPOST = 'repost',
}

@Entity('notifications')
@Index(['userId', 'seen', 'createdAt'])
export class Notification {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ name: 'user_id' })
  userId: string;

  @Column({ name: 'actor_id' })
  actorId: string; // who triggered the notification

  @Column({ type: 'enum', enum: NotificationType })
  type: NotificationType;

  @Column({ name: 'entity_id', nullable: true })
  entityId: string; // post_id or topic_id

  @Column({ name: 'entity_type', nullable: true })
  entityType: string; // 'post' | 'topic' | 'user'

  @Column({ default: false })
  seen: boolean;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  // ── Relations ────────────────────────────────────────────────────────
  @ManyToOne(() => User, (user) => user.notifications, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'user_id' })
  user: User;

  @ManyToOne(() => User, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'actor_id' })
  actor: User;
}
