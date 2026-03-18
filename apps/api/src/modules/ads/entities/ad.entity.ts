import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn } from 'typeorm';

export enum AdPlacement {
  FEED = 'feed',
  SIDEBAR = 'sidebar',
}

@Entity('ads')
export class Ad {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ length: 200 })
  title: string;

  @Column({ type: 'text', nullable: true })
  body: string;

  @Column({ name: 'image_url', nullable: true })
  imageUrl: string;

  @Column({ name: 'target_url' })
  targetUrl: string;

  /** Short audio clip for pre-roll ads on AudioPlayer (≤15s recommended) */
  @Column({ name: 'audio_url', nullable: true })
  audioUrl: string;

  @Column({ name: 'call_to_action', length: 50, default: 'Daha Fazla' })
  callToAction: string;

  @Column({ length: 100 })
  advertiser: string;

  @Column({ type: 'enum', enum: AdPlacement, default: AdPlacement.FEED })
  placement: AdPlacement;

  @Column({ name: 'is_active', default: true })
  isActive: boolean;

  @Column({ name: 'impressions_count', default: 0 })
  impressionsCount: number;

  @Column({ name: 'clicks_count', default: 0 })
  clicksCount: number;

  @Column({ name: 'starts_at', type: 'timestamptz', nullable: true })
  startsAt: Date;

  @Column({ name: 'ends_at', type: 'timestamptz', nullable: true })
  endsAt: Date;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;
}
