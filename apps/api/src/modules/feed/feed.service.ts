import { Injectable, Inject } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { CACHE_MANAGER } from '@nestjs/cache-manager';
import { Cache } from 'cache-manager';
import { Post } from '../posts/entities/post.entity';
import { User } from '../users/entities/user.entity';

@Injectable()
export class FeedService {
  constructor(
    @InjectRepository(Post) private readonly postRepo: Repository<Post>,
    @InjectRepository(User) private readonly userRepo: Repository<User>,
    @Inject(CACHE_MANAGER) private readonly cache: Cache,
  ) {}

  /**
   * Home feed: posts from followed topics + followed users + trending
   * Paginated cursor-based for performance.
   */
  async getHomeFeed(userId: string | null, limit = 20, offset = 0) {
    const cacheKey = `feed:home:${userId ?? 'guest'}:${offset}`;
    const cached = await this.cache.get(cacheKey);
    if (cached) return cached;

    let followedTopicIds: string[] = [];
    let followedUserIds: string[] = [];

    if (userId) {
      const user = await this.userRepo.findOne({
        where: { id: userId },
        relations: ['followedTopics', 'following'],
      });
      followedTopicIds = user?.followedTopics?.map((t) => t.id) ?? [];
      followedUserIds = user?.following?.map((u) => u.id) ?? [];
    }

    if (!followedTopicIds.length && !followedUserIds.length) {
      // Cold-start: return all recent posts (not just last 48h)
      const trending = await this.getAllRecentFeed(limit, offset);
      await this.cache.set(cacheKey, trending, 30000);
      return trending;
    }

    const qb = this.postRepo
      .createQueryBuilder('post')
      .leftJoinAndSelect('post.user', 'user')
      .leftJoinAndSelect('post.topic', 'topic')
      .leftJoinAndSelect('post.hashtags', 'hashtags')
      .leftJoinAndSelect('post.repostOf', 'repostOf')
      .leftJoinAndSelect('repostOf.user', 'repostOfUser')
      .leftJoinAndSelect('repostOf.topic', 'repostOfTopic')
      .leftJoinAndSelect('repostOf.hashtags', 'repostOfHashtags')
      .leftJoinAndSelect('repostOf.repostOf', 'repostOfNested')
      .leftJoinAndSelect('repostOfNested.user', 'repostOfNestedUser')
      .leftJoinAndSelect('repostOfNested.topic', 'repostOfNestedTopic')
      .where('post.isPublished = true')
      .orderBy('post.createdAt', 'DESC')
      .take(limit)
      .skip(offset);

    if (followedTopicIds.length && followedUserIds.length) {
      qb.andWhere(
        '(post.topicId IN (:...topicIds) OR post.userId IN (:...userIds))',
        { topicIds: followedTopicIds, userIds: followedUserIds },
      );
    } else if (followedTopicIds.length) {
      qb.andWhere('post.topicId IN (:...topicIds)', { topicIds: followedTopicIds });
    } else {
      qb.andWhere('post.userId IN (:...userIds)', { userIds: followedUserIds });
    }

    const posts = await qb.getMany();
    await this.cache.set(cacheKey, posts, 30000); // cache 30 seconds
    return posts;
  }

  async getTopicFeed(slug: string, limit = 20, offset = 0) {
    const cacheKey = `feed:topic:${slug}:${offset}`;
    const cached = await this.cache.get(cacheKey);
    if (cached) return cached;

    const posts = await this.postRepo
      .createQueryBuilder('post')
      .leftJoinAndSelect('post.user', 'user')
      .leftJoinAndSelect('post.hashtags', 'hashtags')
      .leftJoinAndSelect('post.repostOf', 'repostOf')
      .leftJoinAndSelect('repostOf.user', 'repostOfUser')
      .innerJoin('post.topic', 'topic', 'topic.slug = :slug', { slug })
      .addSelect('topic')
      .where('post.isPublished = true')
      .orderBy('post.createdAt', 'DESC')
      .take(limit)
      .skip(offset)
      .getMany();

    await this.cache.set(cacheKey, posts, 30000);
    return posts;
  }

  async getTagFeed(tag: string, limit = 20, offset = 0) {
    return this.postRepo
      .createQueryBuilder('post')
      .innerJoin('post.hashtags', 'hashtag', 'hashtag.name = :tag', {
        tag: tag.toLowerCase(),
      })
      .leftJoinAndSelect('post.user', 'user')
      .leftJoinAndSelect('post.topic', 'topic')
      .leftJoinAndSelect('post.repostOf', 'repostOf')
      .leftJoinAndSelect('repostOf.user', 'repostOfUser')
      .where('post.isPublished = true')
      .orderBy('post.createdAt', 'DESC')
      .take(limit)
      .skip(offset)
      .getMany();
  }

  async getTrendingFeed(limit = 20, offset = 0) {
    // Trending: most liked in last 7 days, fallback to all-time
    const since = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
    const posts = await this.postRepo
      .createQueryBuilder('post')
      .leftJoinAndSelect('post.user', 'user')
      .leftJoinAndSelect('post.topic', 'topic')
      .leftJoinAndSelect('post.repostOf', 'repostOf')
      .leftJoinAndSelect('repostOf.user', 'repostOfUser')
      .where('post.isPublished = true AND post.createdAt > :since', { since })
      .orderBy('post.likesCount', 'DESC')
      .addOrderBy('post.commentsCount', 'DESC')
      .take(limit)
      .skip(offset)
      .getMany();

    if (posts.length > 0) return posts;

    // Fallback: all-time if no recent posts
    return this.getAllRecentFeed(limit, offset);
  }

  /** All posts ordered by newest — used for cold-start & trending fallback */
  private async getAllRecentFeed(limit = 20, offset = 0) {
    return this.postRepo
      .createQueryBuilder('post')
      .leftJoinAndSelect('post.user', 'user')
      .leftJoinAndSelect('post.topic', 'topic')
      .leftJoinAndSelect('post.hashtags', 'hashtags')
      .leftJoinAndSelect('post.repostOf', 'repostOf')
      .leftJoinAndSelect('repostOf.user', 'repostOfUser')
      .leftJoinAndSelect('repostOf.topic', 'repostOfTopic')
      .leftJoinAndSelect('repostOf.repostOf', 'repostOfNested')
      .leftJoinAndSelect('repostOfNested.user', 'repostOfNestedUser')
      .leftJoinAndSelect('repostOfNested.topic', 'repostOfNestedTopic')
      .where('post.isPublished = true')
      .orderBy('post.createdAt', 'DESC')
      .take(limit)
      .skip(offset)
      .getMany();
  }
}
