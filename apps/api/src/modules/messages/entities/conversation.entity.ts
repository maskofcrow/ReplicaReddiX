import {
  Entity, PrimaryGeneratedColumn, Column, CreateDateColumn,
  ManyToOne, JoinColumn, Unique,
} from 'typeorm';
import { User } from '../../users/entities/user.entity';

@Entity('conversations')
@Unique(['participant1Id', 'participant2Id'])
export class Conversation {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  // participant IDs are stored sorted (lower UUID first) to ensure uniqueness
  @Column({ name: 'participant1_id' })
  participant1Id: string;

  @Column({ name: 'participant2_id' })
  participant2Id: string;

  @Column({ name: 'last_message', type: 'text', nullable: true })
  lastMessage: string;

  @Column({ name: 'last_message_at', nullable: true })
  lastMessageAt: Date;

  @ManyToOne(() => User)
  @JoinColumn({ name: 'participant1_id' })
  participant1: User;

  @ManyToOne(() => User)
  @JoinColumn({ name: 'participant2_id' })
  participant2: User;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;
}
