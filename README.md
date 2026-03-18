# ReplicaReddiX

> A social platform that combines Reddit-style topic communities with short-form audio clips — like Reddit meets Twitter with a voice layer.

Users follow **topic hubs**, post **text or mini-audio takes** (recorded directly in-browser), and engage through likes, reposts, and comments. A live **SocialPulse** panel surfaces trending Reddit threads for each topic so communities always have fresh discussion material.

---

## What it does

| Feature | Description |
|---|---|
| **Topic Hubs** | Subreddit-style communities (e.g. AI, Football, World News) |
| **Audio Posts** | Record or upload short audio clips (mini podcasts) alongside text |
| **SocialPulse** | Live Reddit hot feed per topic — one-click import as discussion seed |
| **Feed** | Personalized home feed with Redis caching (30 s TTL) |
| **Real-time Notifications** | WebSocket push via Socket.IO |
| **Ads** | Google AdSense (display) + audio pre-roll ads (Spotify-style); premium users ad-free |
| **Premium** | `isPremium` flag per user — no ads, no pre-roll |
| **Auth** | JWT access (15 min) + refresh (7 days) token pair |

---

## Stack

| Layer | Technology |
|---|---|
| Backend | NestJS (Node.js) — REST + WebSocket (Socket.IO) |
| Database | PostgreSQL + TypeORM |
| Cache | Redis |
| Storage | S3-compatible object storage (MinIO for local dev) |
| Web | Next.js 14 App Router + TanStack Query + Zustand + Tailwind CSS |
| Mobile | React Native (Expo) |
| Monorepo | Turborepo + pnpm workspaces |

---

## Audio & S3 Upload Flow

Audio uploads bypass the API server entirely to avoid memory/bandwidth overhead:

1. Client requests a **pre-signed S3 URL** from `POST /api/v1/media/presign`
2. Client uploads the audio file **directly to S3/MinIO** via `PUT` on the pre-signed URL
3. Client submits the post with the resulting S3 key/URL
4. The API stores only the URL — no audio data touches the NestJS process

For local dev, MinIO runs as a drop-in S3-compatible store on `localhost:9000`.

---

## Quick Start

```bash
# 1. Clone and install
git clone https://github.com/maskofcrow/ReplicaReddiX
cd replicareddix
pnpm install

# 2. Start infrastructure (PostgreSQL, Redis, MinIO)
docker compose -f docker/docker-compose.yml up -d

# 3. Configure environment
cp .env.example apps/api/.env
cp .env.example apps/web/.env.local

# 4. Start all apps
pnpm dev
```

| Service | URL |
|---|---|
| Web | http://localhost:3000 |
| API | http://localhost:3001/api |
| Swagger | http://localhost:3001/api/docs |
| MinIO Console | http://localhost:9001 |

---

## Docs

- [Architecture](docs/ARCHITECTURE.md) — system design, DB schema, API structure
- [Scaling](docs/SCALING.md) — growth phases and infrastructure strategy
