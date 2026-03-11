import { apiClient } from './endpoints';
import type { Post, User, Topic } from '../types';

const v1 = '';

// ─── Auth ─────────────────────────────────────────────────────────────────────
export const authApi = {
  register: (data: { username: string; email: string; password: string }) =>
    apiClient.post(`${v1}/auth/register`, data).then((r) => r.data),
  login: (data: { emailOrUsername: string; password: string }) =>
    apiClient.post(`${v1}/auth/login`, data).then((r) => r.data),
  me: () => apiClient.get<User>(`${v1}/auth/me`).then((r) => r.data),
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
};

// ─── Topics ───────────────────────────────────────────────────────────────────
export const topicsApi = {
  list: (params?: { search?: string; limit?: number; offset?: number }) =>
    apiClient.get<Topic[]>(`${v1}/topics`, { params }).then((r) => r.data),
  trending: (limit?: number) =>
    apiClient.get<Topic[]>(`${v1}/topics/trending`, { params: { limit } }).then((r) => r.data),
  getBySlug: (slug: string) =>
    apiClient.get<Topic>(`${v1}/topics/${slug}`).then((r) => r.data),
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
    type: string;
    hashtags?: string[];
  }) => apiClient.post<Post>(`${v1}/posts`, data).then((r) => r.data),

  getById: (id: string) =>
    apiClient.get<Post>(`${v1}/posts/${id}`).then((r) => r.data),

  getByUser: (userId: string, params?: { limit?: number; offset?: number }) =>
    apiClient.get<Post[]>(`${v1}/posts/user/${userId}`, { params }).then((r) => r.data),

  delete: (id: string) =>
    apiClient.delete(`${v1}/posts/${id}`).then((r) => r.data),

  repost: (postId: string) =>
    apiClient.post<Post>(`${v1}/posts/${postId}/repost`).then((r) => r.data),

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
    apiClient.get(`${v1}/posts/${postId}/comments`, { params }).then((r) => r.data),
  create: (postId: string, data: { content?: string; parentId?: string; audioUrl?: string; audioDuration?: number }) =>
    apiClient.post(`${v1}/posts/${postId}/comments`, data).then((r) => r.data),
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
};

// ─── Notifications ────────────────────────────────────────────────────────────
export const notificationsApi = {
  list: (params?: { limit?: number; offset?: number }) =>
    apiClient.get(`${v1}/notifications`, { params }).then((r) => r.data),
  unseenCount: () =>
    apiClient.get<{ count: number }>(`${v1}/notifications/unseen-count`).then((r) => r.data),
  markSeen: () =>
    apiClient.patch(`${v1}/notifications/mark-seen`).then((r) => r.data),
};
