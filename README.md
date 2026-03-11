# Podcas

> Social media platform for short-form text thoughts and mini podcast discussions around topics.

A hybrid of X (Twitter) × Instagram hashtags × podcast-style discussions.

---

## Stack

| Layer      | Technology                          |
|------------|-------------------------------------|
| Backend    | NestJS (Node.js) — REST + WebSocket |
| Database   | PostgreSQL + TypeORM                |
| Cache      | Redis                               |
| Storage    | S3-compatible (MinIO for dev)       |
| Web        | Next.js 14 (App Router)             |
| Mobile     | React Native (Expo)                 |
| Monorepo   | Turborepo + pnpm workspaces         |

## Quick Start

```bash
# 1. Clone and install
git clone https://github.com/yourorg/podcas
cd podcas
pnpm install

# 2. Start infrastructure (PostgreSQL, Redis, MinIO)
docker compose -f docker/docker-compose.yml up -d

# 3. Configure environment
cp .env.example apps/api/.env
cp .env.example apps/web/.env.local

# 4. Run database migrations
pnpm db:migrate

# 5. Start all apps in parallel
pnpm dev
```

Apps will be available at:
- **API:** http://localhost:3001/api
- **Swagger:** http://localhost:3001/api/docs
- **Web:** http://localhost:3000
- **MinIO Console:** http://localhost:9001

## Docs

- [Architecture](docs/ARCHITECTURE.md) — system design, DB schema, API structure
- [Scaling](docs/SCALING.md) — growth phases and infrastructure strategy

## Key Features

- Text + audio (mini podcast) posts
- Topic-based discussion hubs
- Hashtag system with trending
- Personalized home feed
- Real-time notifications via WebSocket
- Direct-to-S3 audio upload (pre-signed URLs)
- JWT authentication with refresh tokens
- Infinite scroll feeds with Redis caching
