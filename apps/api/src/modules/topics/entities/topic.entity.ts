import {
  Entity, PrimaryGeneratedColumn, Column, CreateDateColumn,
  UpdateDateColumn, ManyToOne, OneToMany, ManyToMany, JoinColumn, Index,
} from 'typeorm';
import { User } from '../../users/entities/user.entity';
import { Post } from '../../posts/entities/post.entity';

@Entity('topics')
export class Topic {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Index({ unique: true })
  @Column({ length: 100 })
  name: string;

  @Index({ unique: true })
  @Column({ length: 120 })
  slug: string;

  @Column({ nullable: true, length: 100 })
  category: string;

  /** Reddit subreddit name (without r/) — used by SocialPulse for direct subreddit feed */
  @Column({ nullable: true, length: 100 })
  subreddit: string;

  @Column({ nullable: true, length: 500 })
  description: string;

  @Column({ name: 'cover_url', nullable: true })
  coverUrl: string;

  @Column({ name: 'followers_count', default: 0 })
  followersCount: number;

  @Column({ name: 'posts_count', default: 0 })
  postsCount: number;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt: Date;

  // ── Relations ────────────────────────────────────────────────────────
  @ManyToOne(() => User, (user) => user.createdTopics, { onDelete: 'SET NULL' })
  @JoinColumn({ name: 'creator_id' })
  creator: User;

  @Column({ name: 'creator_id', nullable: true })
  creatorId: string;

  @OneToMany(() => Post, (post) => post.topic)
  posts: Post[];

  @ManyToMany(() => User, (user) => user.followedTopics)
  followers: User[];
}
