// Shared types — mirror of web/src/types/index.ts
// In a real monorepo these would come from packages/shared

export interface User {
  id: string;
  username: string;
  email: string;
  bio?: string;
  avatarUrl?: string;
  followersCount: number;
  followingCount: number;
  isVerified: boolean;
  createdAt: string;
}

export interface Topic {
  id: string;
  name: string;
  slug: string;
  description?: string;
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
  type: PostType;
  likesCount: number;
  commentsCount: number;
  repostsCount: number;
  viewsCount: number;
  repostOfId?: string;
  repostOf?: Post;
  user?: User;
  topic?: Topic;
  hashtags?: Hashtag[];
  createdAt: string;
  updatedAt: string;
}
