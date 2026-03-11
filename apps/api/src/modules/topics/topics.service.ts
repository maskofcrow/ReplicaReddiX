import {
  Injectable, ConflictException, NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import slugify from 'slugify';
import { Topic } from './entities/topic.entity';
import { User } from '../users/entities/user.entity';
import { CreateTopicDto } from './dto/create-topic.dto';

@Injectable()
export class TopicsService {
  constructor(
    @InjectRepository(Topic) private readonly topicRepo: Repository<Topic>,
    @InjectRepository(User) private readonly userRepo: Repository<User>,
  ) {}

  async create(dto: CreateTopicDto, creatorId: string) {
    const slug = slugify(dto.name, { lower: true, strict: true });
    const existing = await this.topicRepo.findOne({ where: { slug } });
    if (existing) throw new ConflictException('Topic already exists');

    const topic = this.topicRepo.create({ ...dto, slug, creatorId });
    return this.topicRepo.save(topic);
  }

  async findAll(limit = 20, offset = 0) {
    return this.topicRepo.find({
      order: { followersCount: 'DESC' },
      take: limit,
      skip: offset,
    });
  }

  async findBySlug(slug: string) {
    const topic = await this.topicRepo.findOne({ where: { slug } });
    if (!topic) throw new NotFoundException('Topic not found');
    return topic;
  }

  async search(query: string) {
    return this.topicRepo
      .createQueryBuilder('topic')
      .where('topic.name ILIKE :q OR topic.description ILIKE :q', { q: `%${query}%` })
      .orderBy('topic.followersCount', 'DESC')
      .take(20)
      .getMany();
  }

  async follow(userId: string, topicId: string) {
    await this.userRepo
      .createQueryBuilder()
      .relation(User, 'followedTopics')
      .of(userId)
      .add(topicId);
    await this.topicRepo.increment({ id: topicId }, 'followersCount', 1);
  }

  async unfollow(userId: string, topicId: string) {
    await this.userRepo
      .createQueryBuilder()
      .relation(User, 'followedTopics')
      .of(userId)
      .remove(topicId);
    await this.topicRepo.decrement({ id: topicId }, 'followersCount', 1);
  }

  async getTrending(limit = 10) {
    // Topics with most activity in last 24h (simplified: just by followers for now)
    return this.topicRepo.find({
      order: { followersCount: 'DESC' },
      take: limit,
    });
  }
}
