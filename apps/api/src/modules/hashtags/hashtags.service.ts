import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Hashtag } from './entities/hashtag.entity';
import { Post } from '../posts/entities/post.entity';

@Injectable()
export class HashtagsService {
  constructor(
    @InjectRepository(Hashtag) private readonly hashtagRepo: Repository<Hashtag>,
    @InjectRepository(Post) private readonly postRepo: Repository<Post>,
  ) {}

  async findByName(name: string) {
    const tag = await this.hashtagRepo.findOne({ where: { name: name.toLowerCase() } });
    if (!tag) throw new NotFoundException('Hashtag not found');
    return tag;
  }

  async getPostsByTag(tag: string, limit = 20, offset = 0) {
    const normalized = tag.toLowerCase();
    return this.postRepo
      .createQueryBuilder('post')
      .innerJoin('post.hashtags', 'hashtag', 'hashtag.name = :tag', { tag: normalized })
      .leftJoinAndSelect('post.user', 'user')
      .leftJoinAndSelect('post.topic', 'topic')
      .where('post.isPublished = true')
      .orderBy('post.createdAt', 'DESC')
      .take(limit)
      .skip(offset)
      .getMany();
  }

  async getTrending(limit = 20) {
    return this.hashtagRepo.find({
      order: { postsCount: 'DESC' },
      take: limit,
    });
  }

  async search(q: string) {
    return this.hashtagRepo
      .createQueryBuilder('tag')
      .where('tag.name ILIKE :q', { q: `%${q.toLowerCase()}%` })
      .orderBy('tag.postsCount', 'DESC')
      .take(10)
      .getMany();
  }
}
