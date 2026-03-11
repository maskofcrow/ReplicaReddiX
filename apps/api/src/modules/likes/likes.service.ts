import { Injectable, ConflictException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Like } from './like.entity';
import { Post } from '../posts/entities/post.entity';

@Injectable()
export class LikesService {
  constructor(
    @InjectRepository(Like) private readonly likeRepo: Repository<Like>,
    @InjectRepository(Post) private readonly postRepo: Repository<Post>,
  ) {}

  async like(userId: string, postId: string) {
    const existing = await this.likeRepo.findOne({ where: { userId, postId } });
    if (existing) throw new ConflictException('Already liked');

    const like = this.likeRepo.create({ userId, postId });
    await this.likeRepo.save(like);
    await this.postRepo.increment({ id: postId }, 'likesCount', 1);
    return { liked: true };
  }

  async unlike(userId: string, postId: string) {
    const like = await this.likeRepo.findOne({ where: { userId, postId } });
    if (!like) return { liked: false };

    await this.likeRepo.remove(like);
    await this.postRepo.decrement({ id: postId }, 'likesCount', 1);
    return { liked: false };
  }

  async isLiked(userId: string, postId: string) {
    const like = await this.likeRepo.findOne({ where: { userId, postId } });
    return { liked: !!like };
  }
}
