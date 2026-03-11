import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { CACHE_MANAGER } from '@nestjs/cache-manager';
import { Inject } from '@nestjs/common';
import { Cache } from 'cache-manager';

export interface RedditPost {
  id: string;
  title: string;
  url: string;
  subreddit: string;
  author: string;
  score: number;
  numComments: number;
  selftext: string;
  thumbnail: string | null;
  createdAt: Date;
  redditUrl: string;
}

export interface RedditComment {
  id: string;
  author: string;
  body: string;
  score: number;
  createdAt: Date;
  permalink: string;
}

@Injectable()
export class RedditService {
  private readonly logger = new Logger(RedditService.name);

  constructor(
    @Inject(CACHE_MANAGER) private readonly cache: Cache,
  ) {}

  /**
   * Search Reddit for posts about a topic keyword.
   * Uses Reddit's public JSON API — no auth required.
   */
  async searchByTopic(query: string, limit = 10): Promise<RedditPost[]> {
    const cacheKey = `reddit:search:${query.toLowerCase()}`;
    const cached = await this.cache.get<RedditPost[]>(cacheKey);
    if (cached) return cached;

    try {
      const encoded = encodeURIComponent(query);
      const url = `https://www.reddit.com/search.json?q=${encoded}&sort=hot&limit=${limit}&type=link,self&t=week`;

      const res = await fetch(url, {
        headers: {
          'User-Agent': 'Podcas/1.0 (social discussion platform)',
          'Accept': 'application/json',
        },
      });

      if (!res.ok) {
        this.logger.warn(`Reddit API returned ${res.status} for query: ${query}`);
        return [];
      }

      const data = await res.json();
      const posts: RedditPost[] = data.data?.children
        ?.filter((c: any) => c.kind === 't3')
        .map((c: any) => ({
          id: c.data.id,
          title: c.data.title,
          url: c.data.url,
          subreddit: c.data.subreddit_name_prefixed,
          author: c.data.author,
          score: c.data.score,
          numComments: c.data.num_comments,
          selftext: c.data.selftext?.slice(0, 300) ?? '',
          thumbnail: c.data.thumbnail?.startsWith('http') ? c.data.thumbnail : null,
          createdAt: new Date(c.data.created_utc * 1000),
          redditUrl: `https://reddit.com${c.data.permalink}`,
        })) ?? [];

      // Cache for 10 minutes — Reddit rate limits are strict
      await this.cache.set(cacheKey, posts, 600_000);
      return posts;
    } catch (err) {
      this.logger.error('Reddit fetch failed', err);
      return [];
    }
  }

  /**
   * Fetch top-level comments for a Reddit post using its permalink path.
   * permalink example: /r/technology/comments/abc123/some_title/
   */
  async getComments(permalink: string, limit = 10): Promise<RedditComment[]> {
    const cacheKey = `reddit:comments:${permalink}`;
    const cached = await this.cache.get<RedditComment[]>(cacheKey);
    if (cached) return cached;

    try {
      const cleanPermalink = permalink.replace(/\/$/, '');
      const url = `https://www.reddit.com${cleanPermalink}.json?limit=${limit}&depth=1`;
      const res = await fetch(url, {
        headers: {
          'User-Agent': 'Podcas/1.0 (social discussion platform)',
          'Accept': 'application/json',
        },
      });

      if (!res.ok) return [];

      const data = await res.json();
      // Reddit returns [postListing, commentsListing]
      const commentChildren = data?.[1]?.data?.children ?? [];
      const comments: RedditComment[] = commentChildren
        .filter((c: any) => c.kind === 't1' && c.data?.body && c.data.body !== '[deleted]')
        .slice(0, limit)
        .map((c: any) => ({
          id: c.data.id,
          author: c.data.author,
          body: c.data.body,
          score: c.data.score,
          createdAt: new Date(c.data.created_utc * 1000),
          permalink: `https://reddit.com${c.data.permalink}`,
        }));

      await this.cache.set(cacheKey, comments, 600_000);
      return comments;
    } catch (err) {
      this.logger.error('Reddit comments fetch failed', err);
      return [];
    }
  }

  /**
   * Get hot posts from a specific subreddit.
   */
  async getSubreddit(subreddit: string, limit = 10): Promise<RedditPost[]> {
    const cacheKey = `reddit:sub:${subreddit}`;
    const cached = await this.cache.get<RedditPost[]>(cacheKey);
    if (cached) return cached;

    try {
      const url = `https://www.reddit.com/r/${subreddit}/hot.json?limit=${limit}`;
      const res = await fetch(url, {
        headers: { 'User-Agent': 'Podcas/1.0' },
      });

      if (!res.ok) return [];

      const data = await res.json();
      const posts: RedditPost[] = data.data?.children
        ?.filter((c: any) => c.kind === 't3')
        .map((c: any) => ({
          id: c.data.id,
          title: c.data.title,
          url: c.data.url,
          subreddit: c.data.subreddit_name_prefixed,
          author: c.data.author,
          score: c.data.score,
          numComments: c.data.num_comments,
          selftext: c.data.selftext?.slice(0, 300) ?? '',
          thumbnail: c.data.thumbnail?.startsWith('http') ? c.data.thumbnail : null,
          createdAt: new Date(c.data.created_utc * 1000),
          redditUrl: `https://reddit.com${c.data.permalink}`,
        })) ?? [];

      await this.cache.set(cacheKey, posts, 600_000);
      return posts;
    } catch {
      return [];
    }
  }
}
