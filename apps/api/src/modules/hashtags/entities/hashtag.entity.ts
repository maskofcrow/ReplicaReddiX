import {
  Entity, PrimaryGeneratedColumn, Column, CreateDateColumn,
  ManyToMany, Index,
} from 'typeorm';
import { Post } from '../../posts/entities/post.entity';

@Entity('hashtags')
export class Hashtag {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Index({ unique: true })
  @Column({ length: 100 })
  name: string; // stored without #

  @Column({ name: 'posts_count', default: 0 })
  postsCount: number;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  // ── Relations ────────────────────────────────────────────────────────
  @ManyToMany(() => Post, (post) => post.hashtags)
  posts: Post[];
}
