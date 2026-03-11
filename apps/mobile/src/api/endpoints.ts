// Mobile re-exports same API shape as web — same backend
// Configured via env or constants

import axios from 'axios';

const API_URL = process.env.EXPO_PUBLIC_API_URL ?? 'http://localhost:3001/api/v1';

export const apiClient = axios.create({ baseURL: API_URL });

export { feedApi, postsApi, topicsApi, authApi, commentsApi, likesApi, notificationsApi, hashtagsApi }
  from './api-functions';
