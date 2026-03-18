// ─── Core Domain Types ────────────────────────────────────────────────────────

export interface User {
  id: string;
  username: string;
  email: string;
  bio?: string;
  avatarUrl?: string;
  followersCount: number;
  followingCount: number;
  postsCount?: number;
  isVerified: boolean;
  isPremium: boolean;
  premiumUntil?: string;
  createdAt: string;
}

export interface Topic {
  id: string;
  name: string;
  slug: string;
  category?: string;
  subreddit?: string;
  description?: string;
  coverUrl?: string;
  followersCount: number;
  postsCount: number;
  creator?: User;
  createdAt: string;
}

export enum PostType {
  TEXT = 'text',
  AUDIO = 'audio',
  TEXT_AUDIO = 'text_audio',
}

export interface Hashtag {
  id: string;
  name: string;
  postsCount: number;
}

export interface Post {
  id: string;
  userId: string;
  topicId: string;
  title?: string;
  content?: string;
  audioUrl?: string;
  audioDuration?: number;
  imageUrls?: string[];
  type: PostType;
  likesCount: number;
  commentsCount: number;
  repostsCount: number;
  viewsCount: number;
  repostOfId?: string;
  repostOf?: Post;
  redditPostId?: string;
  user?: User;
  topic?: Topic;
  hashtags?: Hashtag[];
  createdAt: string;
  updatedAt: string;
}

export interface Comment {
  id: string;
  postId: string;
  userId: string;
  content?: string;
  audioUrl?: string;
  audioDuration?: number;
  parentId?: string;
  user?: User;
  createdAt: string;
}

export interface Notification {
  id: string;
  type: 'like' | 'comment' | 'follow' | 'mention' | 'new_post_in_topic' | 'repost';
  entityId?: string;
  entityType?: string;
  seen: boolean;
  actor: User;
  createdAt: string;
}

export interface Conversation {
  id: string;
  participant1Id: string;
  participant2Id: string;
  participant1: User;
  participant2: User;
  lastMessage?: string;
  lastMessageAt?: string;
  createdAt: string;
}

export interface Message {
  id: string;
  conversationId: string;
  senderId: string;
  content: string;
  sender: User;
  seenAt?: string;
  createdAt: string;
}

// ─── API Response Types ───────────────────────────────────────────────────────

export interface PaginatedResponse<T> {
  data: T[];
  total: number;
  limit: number;
  offset: number;
}

export interface AuthTokens {
  accessToken: string;
  refreshToken: string;
}
