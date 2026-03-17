import {
  Entity, PrimaryGeneratedColumn, Column, CreateDateColumn,
  UpdateDateColumn, ManyToOne, OneToMany, ManyToMany, JoinTable,
  JoinColumn, Index,
} from 'typeorm';
import { User } from '../../users/entities/user.entity';
import { Topic } from '../../topics/entities/topic.entity';
import { Comment } from '../../comments/entities/comment.entity';
import { Like } from '../../likes/like.entity';
import { Hashtag } from '../../hashtags/entities/hashtag.entity';

export enum PostType {
  TEXT = 'text',
  AUDIO = 'audio',
  TEXT_AUDIO = 'text_audio',
}

@Entity('posts')
@Index(['userId', 'createdAt'])  // for profile feed queries
@Index(['topicId', 'createdAt']) // for topic feed queries
export class Post {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ name: 'user_id' })
  userId: string;

  @Column({ name: 'topic_id', nullable: true })
  topicId: string;

  @Column({ nullable: true, length: 200 })
  title: string;

  @Column({ nullable: true, type: 'text' })
  content: string;

  @Column({ name: 'audio_url', nullable: true })
  audioUrl: string;

  @Column({ name: 'audio_duration', nullable: true, type: 'int' })
  audioDuration: number; // seconds

  @Column({ name: 'image_urls', type: 'json', nullable: true })
  imageUrls: string[];

  @Column({ type: 'enum', enum: PostType, default: PostType.TEXT })
  type: PostType;

  @Column({ name: 'likes_count', default: 0 })
  likesCount: number;

  @Column({ name: 'comments_count', default: 0 })
  commentsCount: number;

  @Column({ name: 'reposts_count', default: 0 })
  repostsCount: number;

  @Column({ name: 'views_count', default: 0 })
  viewsCount: number;

  @Column({ name: 'is_published', default: true })
  isPublished: boolean;

  /** Set when this post is a repost of another */
  @Column({ name: 'repost_of_id', nullable: true })
  repostOfId: string;

  /** Set when discussion was imported via Reddit "Tartış" button — prevents duplicates */
  @Column({ name: 'reddit_post_id', nullable: true, unique: true })
  redditPostId: string;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt: Date;

  // ── Relations ────────────────────────────────────────────────────────
  @ManyToOne(() => User, (user) => user.posts, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'user_id' })
  user: User;

  @ManyToOne(() => Topic, (topic) => topic.posts, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'topic_id' })
  topic: Topic;

  @OneToMany(() => Comment, (comment) => comment.post)
  comments: Comment[];

  @OneToMany(() => Like, (like) => like.post)
  likes: Like[];

  @ManyToMany(() => Hashtag, (hashtag) => hashtag.posts, { cascade: true })
  @JoinTable({
    name: 'post_hashtags',
    joinColumn: { name: 'post_id', referencedColumnName: 'id' },
    inverseJoinColumn: { name: 'hashtag_id', referencedColumnName: 'id' },
  })
  hashtags: Hashtag[];

  @ManyToOne(() => Post, { nullable: true, onDelete: 'SET NULL' })
  @JoinColumn({ name: 'repost_of_id' })
  repostOf: Post;
}
