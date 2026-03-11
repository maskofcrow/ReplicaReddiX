# Podcas — System Architecture

> A social media platform for short-form text thoughts and mini podcast discussions around topics.

---

## 1. High-Level Architecture

```
┌─────────────────────────────────────────────────────────┐
│                       CLIENTS                           │
│         Web (Next.js)        Mobile (React Native)      │
└──────────────────┬──────────────────────┬───────────────┘
                   │ HTTPS                │ HTTPS
                   ▼                      ▼
┌─────────────────────────────────────────────────────────┐
│                   CDN (CloudFront / Vercel)              │
│           Static assets, cached GET responses           │
└────────────────────────┬────────────────────────────────┘
                         │
                         ▼
┌─────────────────────────────────────────────────────────┐
│              API Gateway / Load Balancer                 │
│         (AWS ALB / Nginx)  — rate limiting, TLS          │
└────────────────────────┬────────────────────────────────┘
                         │
                ┌────────┴────────┐
                │                 │
                ▼                 ▼
        ┌──────────────┐  ┌──────────────────┐
        │  NestJS API  │  │  WebSocket Server │
        │  (REST v1)   │  │  (Socket.IO ns)   │
        │  Horizontally│  │  /notifications   │
        │  Scalable    │  └──────┬───────────┘
        └──────┬───────┘         │
               │                 │
   ┌───────────┼─────────────────┘
   │           │           │
   ▼           ▼           ▼
PostgreSQL    Redis      S3 / MinIO
(Primary DB) (Cache +   (Audio + Images)
             Pub/Sub)
```

---

## 2. Database Schema

### `users`
| Column          | Type      | Notes                        |
|-----------------|-----------|------------------------------|
| id              | uuid PK   |                              |
| username        | varchar   | UNIQUE INDEX                 |
| email           | varchar   | UNIQUE INDEX                 |
| password_hash   | varchar   |                              |
| bio             | varchar   |                              |
| avatar_url      | varchar   |                              |
| followers_count | int       | Denormalized for performance |
| following_count | int       | Denormalized                 |
| is_verified     | bool      |                              |
| created_at      | timestamp |                              |
| updated_at      | timestamp |                              |

### `topics`
| Column          | Type      | Notes               |
|-----------------|-----------|---------------------|
| id              | uuid PK   |                     |
| name            | varchar   | UNIQUE INDEX        |
| slug            | varchar   | UNIQUE INDEX        |
| description     | varchar   |                     |
| cover_url       | varchar   |                     |
| creator_id      | uuid FK   | → users             |
| followers_count | int       | Denormalized        |
| posts_count     | int       | Denormalized        |
| created_at      | timestamp |                     |

### `topic_followers`  (M2M)
| Column     | Type      |
|------------|-----------|
| user_id    | uuid FK   |
| topic_id   | uuid FK   |
| created_at | timestamp |

**INDEX:** `(user_id, topic_id)` UNIQUE

### `posts`
| Column          | Type      | Notes                         |
|-----------------|-----------|-------------------------------|
| id              | uuid PK   |                               |
| user_id         | uuid FK   | → users                       |
| topic_id        | uuid FK   | → topics                      |
| title           | varchar   |                               |
| content         | text      |                               |
| audio_url       | varchar   |                               |
| audio_duration  | int       | seconds                       |
| type            | enum      | text \| audio \| text_audio   |
| likes_count     | int       | Denormalized                  |
| comments_count  | int       | Denormalized                  |
| is_published    | bool      |                               |
| created_at      | timestamp |                               |
| updated_at      | timestamp |                               |

**INDEXES:**
- `(user_id, created_at DESC)` — profile feed
- `(topic_id, created_at DESC)` — topic feed
- `(likes_count DESC)` — trending

### `comments`
| Column     | Type      | Notes              |
|------------|-----------|--------------------|
| id         | uuid PK   |                    |
| post_id    | uuid FK   | → posts CASCADE    |
| user_id    | uuid FK   | → users            |
| content    | text      |                    |
| parent_id  | uuid      | nullable, threading|
| created_at | timestamp |                    |

**INDEX:** `(post_id, created_at ASC)`

### `likes`
| Column     | Type      | Notes              |
|------------|-----------|--------------------|
| id         | uuid PK   |                    |
| post_id    | uuid FK   |                    |
| user_id    | uuid FK   |                    |
| created_at | timestamp |                    |

**UNIQUE INDEX:** `(post_id, user_id)` — prevents duplicates

### `hashtags`
| Column      | Type      |
|-------------|-----------|
| id          | uuid PK   |
| name        | varchar   | UNIQUE, lowercase, no #  |
| posts_count | int       | Denormalized             |
| created_at  | timestamp |                          |

### `post_hashtags`  (M2M)
| Column     | Type    |
|------------|---------|
| post_id    | uuid FK |
| hashtag_id | uuid FK |

### `user_follows`  (M2M self-referencing)
| Column       | Type      |
|--------------|-----------|
| follower_id  | uuid FK   |
| following_id | uuid FK   |
| created_at   | timestamp |

**UNIQUE INDEX:** `(follower_id, following_id)`

### `notifications`
| Column      | Type      | Notes                                |
|-------------|-----------|--------------------------------------|
| id          | uuid PK   |                                      |
| user_id     | uuid FK   | recipient                            |
| actor_id    | uuid FK   | who triggered it                     |
| type        | enum      | like\|comment\|follow\|mention       |
| entity_id   | uuid      | post_id or topic_id                  |
| entity_type | varchar   | 'post'\|'topic'\|'user'              |
| seen        | bool      | default false                        |
| created_at  | timestamp |                                      |

**INDEX:** `(user_id, seen, created_at DESC)`

---

## 3. API Structure

### Base URL: `/api/v1`

```
Auth
  POST   /auth/register          Register new user
  POST   /auth/login             Login
  GET    /auth/me                Get current user (requires token)

Users
  GET    /users/:username        Public profile
  POST   /users/follow/:id       Follow user
  DELETE /users/follow/:id       Unfollow user
  PATCH  /users/profile          Update profile

Topics
  GET    /topics                 List / search topics
  GET    /topics/trending        Trending topics
  GET    /topics/:slug           Topic detail
  POST   /topics                 Create topic (auth)
  POST   /topics/:id/follow      Follow topic (auth)
  DELETE /topics/:id/follow      Unfollow topic (auth)

Posts
  POST   /posts                  Create post (auth)
  GET    /posts/:id              Get post
  DELETE /posts/:id              Delete post (auth, owner only)
  GET    /posts/user/:userId     User's posts

Feed
  GET    /feed/home              Personalized home feed (auth)
  GET    /feed/trending          Public trending feed
  GET    /feed/topic/:slug       Topic feed (public)
  GET    /feed/tag/:tag          Hashtag feed (public)

Comments
  GET    /posts/:postId/comments        List comments
  POST   /posts/:postId/comments        Create comment (auth)
  DELETE /posts/:postId/comments/:id    Delete comment (auth)

Likes
  POST   /posts/:postId/likes           Like (auth)
  DELETE /posts/:postId/likes           Unlike (auth)
  GET    /posts/:postId/likes/status    Check like status (auth)

Hashtags
  GET    /hashtags/trending      Trending hashtags
  GET    /hashtags/search?q=     Search hashtags
  GET    /hashtags/:tag          Posts by hashtag

Notifications
  GET    /notifications          User notifications (auth)
  GET    /notifications/unseen-count
  PATCH  /notifications/mark-seen

Media
  POST   /media/presign          Get S3 pre-signed upload URL (auth)
```

### Pagination
All list endpoints support: `?limit=20&offset=0`

### Authentication
All protected routes require: `Authorization: Bearer <access_token>`

---

## 4. Folder Structure

```
podcas/
├── apps/
│   ├── api/                    # NestJS Backend
│   │   └── src/
│   │       ├── modules/
│   │       │   ├── auth/       # JWT auth, guards, strategies
│   │       │   ├── users/      # Profiles, follow system
│   │       │   ├── topics/     # Topic CRUD, follow
│   │       │   ├── posts/      # Post creation, hashtag linking
│   │       │   ├── comments/   # Threaded comments
│   │       │   ├── likes/      # Like/unlike with optimistic counts
│   │       │   ├── hashtags/   # Tag search, trending
│   │       │   ├── feed/       # Personalized + topic + tag feeds
│   │       │   ├── notifications/ # WS gateway + DB persistence
│   │       │   └── media/      # S3 pre-signed URLs
│   │       ├── common/         # Guards, decorators, filters
│   │       ├── config/         # DB, redis, S3 config
│   │       └── database/       # Migrations, seeds
│   │
│   ├── web/                    # Next.js 14 (App Router)
│   │   └── src/
│   │       ├── app/            # Pages (feed, topics, profile, post, hashtag)
│   │       ├── components/     # PostCard, AudioPlayer, TopicCard, etc.
│   │       ├── hooks/          # use-feed, use-audio-upload, use-notifications
│   │       ├── lib/api/        # Axios client + all endpoint functions
│   │       ├── store/          # Zustand auth store
│   │       └── types/          # Shared TypeScript types
│   │
│   └── mobile/                 # React Native (Expo)
│       └── src/
│           ├── screens/        # FeedScreen, TopicScreen, ProfileScreen
│           ├── components/     # PostCard, AudioPlayerMobile
│           ├── api/            # Same endpoint functions
│           └── types/          # Same types
│
├── packages/
│   └── shared/                 # Shared types (future: extract from apps)
│
├── docker/
│   └── docker-compose.yml      # Postgres + Redis + MinIO for local dev
│
└── docs/
    ├── ARCHITECTURE.md         # This file
    └── SCALING.md
```

---

## 5. WebSocket Events

```
Namespace: /notifications

Client → Server:
  mark_seen  { notificationId }

Server → Client:
  notification  { id, type, actor, entityId, entityType, createdAt }
  notification_seen  { id }
```

---

## 6. Audio Upload Flow

```
1. Client requests pre-signed URL from API
   POST /api/v1/media/presign
   { contentType: 'audio/mpeg', folder: 'audio' }
   ← { uploadUrl, fileUrl, key }

2. Client uploads DIRECTLY to S3 (no API involvement)
   PUT uploadUrl (with file bytes)

3. Client creates post with the fileUrl
   POST /api/v1/posts
   { audioUrl: fileUrl, ... }
```

This pattern means audio bytes never go through the API server.
