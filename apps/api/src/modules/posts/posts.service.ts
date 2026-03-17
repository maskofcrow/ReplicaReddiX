import {
  Injectable, NotFoundException, ForbiddenException, ConflictException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, DataSource, IsNull, Not } from 'typeorm';
import { Post } from './entities/post.entity';
import { Hashtag } from '../hashtags/entities/hashtag.entity';
import { Topic } from '../topics/entities/topic.entity';
import { Like } from '../likes/like.entity';
import { Comment } from '../comments/entities/comment.entity';
import { CreatePostDto } from './dto/create-post.dto';

@Injectable()
export class PostsService {
  constructor(
    @InjectRepository(Post) private readonly postRepo: Repository<Post>,
    @InjectRepository(Topic) private readonly topicRepo: Repository<Topic>,
    @InjectRepository(Like) private readonly likeRepo: Repository<Like>,
    @InjectRepository(Comment) private readonly commentRepo: Repository<Comment>,
    private readonly dataSource: DataSource,
  ) {}

  async findByRedditPostId(redditPostId: string) {
    const post = await this.postRepo.findOne({
      where: { redditPostId, isPublished: true },
      relations: ['user', 'topic', 'hashtags'],
    });
    if (!post) throw new NotFoundException('No discussion found for this Reddit post');
    return post;
  }

  async create(dto: CreatePostDto, userId: string) {
    // If redditPostId given and a post already exists → return it (idempotent)
    if (dto.redditPostId) {
      const existing = await this.postRepo.findOne({
        where: { redditPostId: dto.redditPostId },
        relations: ['user', 'topic', 'hashtags'],
      });
      if (existing) return existing;
    }

    return this.dataSource.transaction(async (manager) => {
      // Auto-extract hashtags from Reddit title when none provided
      const effectiveHashtags = dto.hashtags?.length
        ? dto.hashtags
        : (dto.redditPostId && dto.title ? this.extractRedditHashtags(dto.title) : []);

      // Resolve or create hashtags
      const hashtags: Hashtag[] = [];
      if (effectiveHashtags.length) {
        for (const tag of effectiveHashtags) {
          const normalized = tag.toLowerCase().replace(/[^a-z0-9]/g, '');
          let hashtag = await manager.findOne(Hashtag, { where: { name: normalized } });
          if (!hashtag) {
            hashtag = manager.create(Hashtag, { name: normalized });
            await manager.save(hashtag);
          }
          await manager.increment(Hashtag, { id: hashtag.id }, 'postsCount', 1);
          hashtags.push(hashtag);
        }
      }

      const post = manager.create(Post, {
        userId,
        topicId: dto.topicId ?? null,
        title: dto.title,
        content: dto.content,
        audioUrl: dto.audioUrl,
        audioDuration: dto.audioDuration,
        imageUrls: dto.imageUrls ?? null,
        type: dto.type,
        hashtags,
        redditPostId: dto.redditPostId ?? null,
      });

      const saved = await manager.save(post);

      // Update topic post count
      if (dto.topicId) await manager.increment(Topic, { id: dto.topicId }, 'postsCount', 1);

      return saved;
    });
  }

  async findById(id: string) {
    const post = await this.postRepo.findOne({
      where: { id, isPublished: true },
      relations: [
        'user', 'topic', 'hashtags',
        'repostOf', 'repostOf.user', 'repostOf.topic', 'repostOf.hashtags',
        'repostOf.repostOf', 'repostOf.repostOf.user', 'repostOf.repostOf.topic',
      ],
    });
    if (!post) throw new NotFoundException('Post not found');
    return post;
  }

  async findByUser(userId: string, limit = 20, offset = 0) {
    return this.postRepo.find({
      where: { userId, isPublished: true, repostOfId: IsNull(), redditPostId: IsNull() },
      relations: ['user', 'topic', 'hashtags'],
      order: { createdAt: 'DESC' },
      take: limit,
      skip: offset,
    });
  }

  async findRepostsByUser(userId: string, limit = 20, offset = 0) {
    return this.postRepo.find({
      where: { userId, isPublished: true, repostOfId: Not(IsNull()) },
      relations: ['repostOf', 'repostOf.user', 'repostOf.topic', 'repostOf.hashtags'],
      order: { createdAt: 'DESC' },
      take: limit,
      skip: offset,
    });
  }

  async findRepliesByUser(userId: string, limit = 20, offset = 0) {
    return this.commentRepo.find({
      where: { userId },
      relations: ['post', 'post.user', 'post.topic'],
      order: { createdAt: 'DESC' },
      take: limit,
      skip: offset,
    });
  }

  async findLikedByUser(userId: string, limit = 20, offset = 0) {
    const likes = await this.likeRepo.find({
      where: { userId },
      relations: ['post', 'post.user', 'post.topic', 'post.hashtags'],
      order: { createdAt: 'DESC' },
      take: limit,
      skip: offset,
    });
    return likes.map((l) => l.post).filter(Boolean);
  }

  async findByTopic(topicId: string, limit = 20, offset = 0) {
    return this.postRepo.find({
      where: { topicId, isPublished: true },
      relations: ['user', 'hashtags'],
      order: { createdAt: 'DESC' },
      take: limit,
      skip: offset,
    });
  }

  async delete(id: string, userId: string) {
    const post = await this.findById(id);
    if (post.userId !== userId) throw new ForbiddenException('Not your post');
    await this.postRepo.remove(post);
  }

  async repost(originalPostId: string, userId: string) {
    const original = await this.findById(originalPostId);
    if (original.repostOfId) throw new ConflictException('Cannot repost a repost');

    // Idempotent: prevent double-repost by same user
    const existing = await this.postRepo.findOne({
      where: { userId, repostOfId: originalPostId },
    });
    if (existing) return existing;

    const post = this.postRepo.create({
      userId,
      topicId: original.topicId,
      type: original.type,
      repostOfId: originalPostId,
      isPublished: true,
    });
    const saved = await this.postRepo.save(post);
    await this.postRepo.increment({ id: originalPostId }, 'repostsCount', 1);
    if (original.topicId) await this.topicRepo.increment({ id: original.topicId }, 'postsCount', 1);
    return saved;
  }


  async quoteRepost(originalPostId: string, userId: string, content: string, topicId?: string, imageUrls?: string[]) {
    const original = await this.findById(originalPostId);

    const resolvedTopicId = topicId ?? original.topicId;
    const post = this.postRepo.create({
      userId,
      topicId: resolvedTopicId,
      content,
      type: original.type,
      imageUrls: imageUrls?.length ? imageUrls : null,
      repostOfId: originalPostId,
      isPublished: true,
    });
    const saved = await this.postRepo.save(post);
    await this.postRepo.increment({ id: originalPostId }, 'repostsCount', 1);
    if (resolvedTopicId) await this.topicRepo.increment({ id: resolvedTopicId }, 'postsCount', 1);
    return saved;
  }

  private extractRedditHashtags(title: string): string[] {
    const stop = new Set(['the','a','an','and','or','but','for','of','in','on','at','to','is','are','was','were','with','this','that','from','not','will','its','how','why','when','what','who','new','after','over','than','more','out','get','has','have','been','into','about','says','just','would','could','should','their','there','they','been','some','than']);
    return [...new Set(
      title.split(/[\s\-_,.:;!?()\[\]{}'"]+/)
        .map(w => w.toLowerCase().replace(/[^a-z0-9]/g, ''))
        .filter(w => w.length > 3 && !stop.has(w)),
    )].slice(0, 5);
  }

  async undoRepost(originalPostId: string, userId: string) {
    const repost = await this.postRepo.findOne({
      where: { userId, repostOfId: originalPostId },
    });
    if (!repost) return;
    await this.postRepo.remove(repost);
    await this.postRepo.decrement({ id: originalPostId }, 'repostsCount', 1);
    const original = await this.postRepo.findOne({ where: { id: originalPostId } });
    if (original?.topicId) await this.topicRepo.decrement({ id: original.topicId }, 'postsCount', 1);
  }

  async incrementViews(id: string) {
    await this.postRepo.increment({ id, isPublished: true }, 'viewsCount', 1);
  }

  async isReposted(originalPostId: string, userId: string): Promise<boolean> {
    const count = await this.postRepo.count({ where: { userId, repostOfId: originalPostId } });
    return count > 0;
  }
}
