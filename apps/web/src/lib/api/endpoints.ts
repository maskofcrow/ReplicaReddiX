import { apiClient } from './client';
import type {
  User, Topic, Post, Comment, Notification, AuthTokens, Conversation, Message,
} from '../../types';

const v1 = '/v1';

// ─── Auth ─────────────────────────────────────────────────────────────────────
export const authApi = {
  register: (data: { username: string; email: string; password: string }) =>
    apiClient.post<AuthTokens>(`${v1}/auth/register`, data).then((r) => r.data),

  login: (data: { emailOrUsername: string; password: string }) =>
    apiClient.post<AuthTokens>(`${v1}/auth/login`, data).then((r) => r.data),

  me: () =>
    apiClient.get<User>(`${v1}/auth/me`).then((r) => r.data),
};

// ─── Users ────────────────────────────────────────────────────────────────────
export const usersApi = {
  getProfile: (username: string) =>
    apiClient.get<User>(`${v1}/users/${username}`).then((r) => r.data),

  followStatus: (username: string) =>
    apiClient.get<{ isFollowing: boolean }>(`${v1}/users/${username}/follow-status`).then((r) => r.data),

  follow: (targetId: string) =>
    apiClient.post(`${v1}/users/follow/${targetId}`).then((r) => r.data),

  unfollow: (targetId: string) =>
    apiClient.delete(`${v1}/users/follow/${targetId}`).then((r) => r.data),

  updateProfile: (data: { bio?: string; avatarUrl?: string }) =>
    apiClient.patch<User>(`${v1}/users/profile`, data).then((r) => r.data),

  getFollowers: (username: string) =>
    apiClient.get<User[]>(`${v1}/users/${username}/followers`).then((r) => r.data),

  getFollowing: (username: string) =>
    apiClient.get<User[]>(`${v1}/users/${username}/following`).then((r) => r.data),
};

// ─── Topics ───────────────────────────────────────────────────────────────────
export const topicsApi = {
  list: (params?: { search?: string; limit?: number; offset?: number }) =>
    apiClient.get<Topic[]>(`${v1}/topics`, { params }).then((r) => r.data),

  trending: (limit?: number) =>
    apiClient.get<Topic[]>(`${v1}/topics/trending`, { params: { limit } }).then((r) => r.data),

  getBySlug: (slug: string) =>
    apiClient.get<Topic>(`${v1}/topics/${slug}`).then((r) => r.data),

  create: (data: { name: string; description?: string; category?: string; subreddit?: string }) =>
    apiClient.post<Topic>(`${v1}/topics`, data).then((r) => r.data),

  follow: (topicId: string) =>
    apiClient.post(`${v1}/topics/${topicId}/follow`).then((r) => r.data),

  unfollow: (topicId: string) =>
    apiClient.delete(`${v1}/topics/${topicId}/follow`).then((r) => r.data),
};

// ─── Posts ────────────────────────────────────────────────────────────────────
export const postsApi = {
  create: (data: {
    topicId: string;
    title?: string;
    content?: string;
    audioUrl?: string;
    audioDuration?: number;
    imageUrls?: string[];
    type: string;
    hashtags?: string[];
    redditPostId?: string;
  }) => apiClient.post<Post>(`${v1}/posts`, data).then((r) => r.data),

  getById: (id: string) =>
    apiClient.get<Post>(`${v1}/posts/${id}`).then((r) => r.data),

  getByRedditPostId: (redditPostId: string) =>
    apiClient.get<Post>(`${v1}/posts/reddit/${encodeURIComponent(redditPostId)}`).then((r) => r.data),

  delete: (id: string) =>
    apiClient.delete(`${v1}/posts/${id}`).then((r) => r.data),

  getByUser: (userId: string, params?: { limit?: number; offset?: number }) =>
    apiClient.get<Post[]>(`${v1}/posts/user/${userId}`, { params }).then((r) => r.data),

  getRepostsByUser: (userId: string, params?: { limit?: number; offset?: number }) =>
    apiClient.get<Post[]>(`${v1}/posts/user/${userId}/reposts`, { params }).then((r) => r.data),

  getRepliesByUser: (userId: string, params?: { limit?: number; offset?: number }) =>
    apiClient.get<any[]>(`${v1}/posts/user/${userId}/replies`, { params }).then((r) => r.data),

  getLikedByUser: (userId: string, params?: { limit?: number; offset?: number }) =>
    apiClient.get<Post[]>(`${v1}/posts/user/${userId}/liked`, { params }).then((r) => r.data),

  repost: (postId: string) =>
    apiClient.post<Post>(`${v1}/posts/${postId}/repost`).then((r) => r.data),

  quoteRepost: (postId: string, data: { content: string; topicId?: string; imageUrls?: string[] }) =>
    apiClient.post<Post>(`${v1}/posts/${postId}/quote-repost`, data).then((r) => r.data),

  undoRepost: (postId: string) =>
    apiClient.delete(`${v1}/posts/${postId}/repost`).then((r) => r.data),

  repostStatus: (postId: string) =>
    apiClient.get<{ reposted: boolean }>(`${v1}/posts/${postId}/repost-status`).then((r) => r.data),

  view: (postId: string) =>
    apiClient.post(`${v1}/posts/${postId}/view`).then((r) => r.data),
};

// ─── Feed ─────────────────────────────────────────────────────────────────────
export const feedApi = {
  home: (params?: { limit?: number; offset?: number }) =>
    apiClient.get<Post[]>(`${v1}/feed/home`, { params }).then((r) => r.data),

  trending: (params?: { limit?: number; offset?: number }) =>
    apiClient.get<Post[]>(`${v1}/feed/trending`, { params }).then((r) => r.data),

  byTopic: (slug: string, params?: { limit?: number; offset?: number }) =>
    apiClient.get<Post[]>(`${v1}/feed/topic/${slug}`, { params }).then((r) => r.data),

  byTag: (tag: string, params?: { limit?: number; offset?: number }) =>
    apiClient.get<Post[]>(`${v1}/feed/tag/${tag}`, { params }).then((r) => r.data),
};

// ─── Comments ─────────────────────────────────────────────────────────────────
export const commentsApi = {
  list: (postId: string, params?: { limit?: number; offset?: number }) =>
    apiClient.get<Comment[]>(`${v1}/posts/${postId}/comments`, { params }).then((r) => r.data),

  create: (postId: string, data: { content?: string; parentId?: string; audioUrl?: string; audioDuration?: number }) =>
    apiClient.post<Comment>(`${v1}/posts/${postId}/comments`, data).then((r) => r.data),

  delete: (postId: string, commentId: string) =>
    apiClient.delete(`${v1}/posts/${postId}/comments/${commentId}`).then((r) => r.data),
};

// ─── Likes ────────────────────────────────────────────────────────────────────
export const likesApi = {
  like: (postId: string) =>
    apiClient.post(`${v1}/posts/${postId}/likes`).then((r) => r.data),

  unlike: (postId: string) =>
    apiClient.delete(`${v1}/posts/${postId}/likes`).then((r) => r.data),

  status: (postId: string) =>
    apiClient.get<{ liked: boolean }>(`${v1}/posts/${postId}/likes/status`).then((r) => r.data),
};

// ─── Hashtags ─────────────────────────────────────────────────────────────────
export const hashtagsApi = {
  trending: (limit?: number) =>
    apiClient.get(`${v1}/hashtags/trending`, { params: { limit } }).then((r) => r.data),

  search: (q: string) =>
    apiClient.get(`${v1}/hashtags/search`, { params: { q } }).then((r) => r.data),
};

// ─── Notifications ────────────────────────────────────────────────────────────
export const notificationsApi = {
  list: (params?: { limit?: number; offset?: number }) =>
    apiClient.get<Notification[]>(`${v1}/notifications`, { params }).then((r) => r.data),

  unseenCount: () =>
    apiClient.get<{ count: number }>(`${v1}/notifications/unseen-count`).then((r) => r.data),

  markSeen: () =>
    apiClient.patch(`${v1}/notifications/mark-seen`).then((r) => r.data),
};

// ─── Messages / DM ────────────────────────────────────────────────────────────
export const messagesApi = {
  listConversations: () =>
    apiClient.get<Conversation[]>(`${v1}/messages/conversations`).then((r) => r.data),

  getOrCreate: (userId: string) =>
    apiClient.post<Conversation>(`${v1}/messages/conversations/${userId}`).then((r) => r.data),

  getMessages: (conversationId: string, params?: { limit?: number; before?: string }) =>
    apiClient.get<Message[]>(`${v1}/messages/conversations/${conversationId}/messages`, { params }).then((r) => r.data),

  send: (conversationId: string, content: string) =>
    apiClient.post<Message>(`${v1}/messages/conversations/${conversationId}/messages`, { content }).then((r) => r.data),

  markSeen: (conversationId: string) =>
    apiClient.post(`${v1}/messages/conversations/${conversationId}/seen`).then((r) => r.data),
};

// ─── Reports ──────────────────────────────────────────────────────────────────
export const reportsApi = {
  report: (postId: string, reason?: string) =>
    apiClient.post(`${v1}/posts/${postId}/report`, { reason }).then((r) => r.data),
};

// ─── Media ────────────────────────────────────────────────────────────────────
export const mediaApi = {
  getUploadUrl: (contentType: string, folder: 'audio' | 'avatars' | 'images') =>
    apiClient
      .post<{ uploadUrl: string; fileUrl: string; key: string }>(`${v1}/media/presign`, {
        contentType,
        folder,
      })
      .then((r) => r.data),

  uploadToS3: (uploadUrl: string, file: File) =>
    fetch(uploadUrl, {
      method: 'PUT',
      body: file,
      headers: { 'Content-Type': file.type },
    }),
};

export interface AdData {
  id: string;
  title: string;
  body?: string;
  imageUrl?: string;
  targetUrl: string;
  callToAction: string;
  advertiser: string;
}

export const adsApi = {
  serve: (placement = "feed") =>
    apiClient.get<AdData | null>(`${v1}/ads/serve`, { params: { placement } }).then((r) => r.data),
  impression: (id: string) =>
    apiClient.post(`${v1}/ads/${id}/impression`).then(() => {}),
  click: (id: string) =>
    apiClient.post<{ targetUrl: string }>(`${v1}/ads/${id}/click`).then((r) => r.data),
};
