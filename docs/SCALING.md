# Podcas — Scaling Strategy

## Phase 1 — MVP (0–10K users)
Single server setup. All services co-located.
- 1 NestJS instance
- 1 PostgreSQL (RDS t3.medium or Supabase)
- 1 Redis (ElastiCache t3.micro)
- S3 or DigitalOcean Spaces for media
- Vercel for Next.js frontend
- Expo EAS for mobile builds

**Cost:** ~$50–100/month

---

## Phase 2 — Growth (10K–500K users)

### API Layer
- **Horizontal scaling:** Multiple NestJS instances behind a load balancer (AWS ALB)
- **Session-less:** JWT means any instance can serve any request
- **WebSocket stickiness:** Sticky sessions on ALB for Socket.IO, OR migrate to Redis adapter
  ```ts
  // Add to NotificationsModule
  import { createAdapter } from '@socket.io/redis-adapter';
  io.adapter(createAdapter(pubClient, subClient));
  ```

### Database
- **Read replicas:** Move feed queries (heavy reads) to read replicas
  ```ts
  // TypeORM replication config
  replication: {
    master: { url: process.env.DATABASE_URL },
    slaves: [{ url: process.env.DATABASE_READ_URL }],
  }
  ```
- **Indexes:** Already built in (see schema). Add composite indexes as query patterns emerge.
- **Connection pooling:** PgBouncer in front of PostgreSQL

### Cache Strategy
| Data                  | TTL     | Cache Key Pattern           |
|-----------------------|---------|-----------------------------|
| Topic feed            | 30s     | `feed:topic:{slug}:{offset}`|
| Home feed             | 30s     | `feed:home:{userId}:{offset}`|
| Trending posts        | 2min    | `feed:trending:{offset}`    |
| Topic detail          | 5min    | `topic:{slug}`              |
| User profile          | 2min    | `user:{username}`           |
| Trending hashtags     | 5min    | `hashtags:trending`         |

### Denormalized Counts
`likes_count`, `comments_count`, `followers_count`, `posts_count` are stored directly on entities.
This means **O(1) reads** for counts instead of COUNT(*) queries.
Updates use atomic `INCREMENT` to avoid race conditions.

---

## Phase 3 — Scale (500K+ users)

### Feed Architecture — Push vs Pull

**Current (Pull model):** Query DB on each feed request.
Good up to ~100K users.

**At scale — Fan-out on write (Push model):**
When a user posts, pre-compute feeds for all their followers.
```
User publishes post
       ↓
Background job (Bull queue)
       ↓
For each follower → append post_id to their Redis feed list
       ↓
Feed read → O(1) from Redis list
```

This requires:
- Bull/BullMQ job queue for fan-out
- Redis sorted sets for feed storage: `ZRANGEBYSCORE feed:{userId} -inf +inf`
- Celebrity problem mitigation: Users with >10K followers use pull for their posts

### Microservices Extraction Order
Extract services in this order based on load:
1. **Notification service** (high write volume, WebSocket connections)
2. **Feed service** (most complex, benefits from dedicated scaling)
3. **Media service** (stateless, easy to isolate)
4. **Search service** (Elasticsearch for full-text topic/user/post search)

### CDN Strategy
- All audio files served via CloudFront (S3 origin)
- Cache-Control headers on audio: `max-age=31536000, immutable`
- Next.js ISR for public topic pages: `revalidate: 60`
- API responses for public feeds cached at CDN edge: 30s TTL

### Database Partitioning
```sql
-- Partition posts by created_at (range partitioning)
-- Keeps recent data hot, archives old data
CREATE TABLE posts_2024_q1 PARTITION OF posts
  FOR VALUES FROM ('2024-01-01') TO ('2024-04-01');

-- Partition notifications similarly
```

### Search
Replace ILIKE queries with Elasticsearch:
- Index: users, topics, hashtags, post content
- Use NestJS `@nestjs/elasticsearch`
- Update index on entity save via TypeORM subscribers

---

## Infrastructure Diagram (Phase 2)

```
                    ┌──────────────────┐
                    │   CloudFront CDN  │
                    │ (Static + Audio)  │
                    └────────┬─────────┘
                             │
              ┌──────────────┼──────────────┐
              │              │              │
     ┌────────▼──────┐  ┌────▼────┐  ┌────▼────┐
     │ Next.js (Vercel│  │ ALB     │  │ Mobile  │
     │  /Cloudflare) │  │(HTTPS)  │  │ Apps    │
     └───────────────┘  └────┬────┘  └─────────┘
                             │
              ┌──────────────┴──────────────┐
              │                             │
     ┌────────▼────────┐          ┌─────────▼────────┐
     │ NestJS API #1   │          │ NestJS API #2    │
     │ (REST + WS)     │          │ (REST + WS)      │
     └────────┬────────┘          └─────────┬────────┘
              │                             │
         ┌────┴─────────────────────────────┘
         │
   ┌─────┴──────────────────────────────────────┐
   │                  Shared Infrastructure      │
   │                                             │
   │  ┌───────────┐  ┌──────────┐  ┌──────────┐ │
   │  │ PostgreSQL│  │  Redis   │  │ Bull MQ  │ │
   │  │ Primary   │  │ Cache +  │  │ (jobs)   │ │
   │  │    +      │  │ Pub/Sub  │  └──────────┘ │
   │  │ Read      │  └──────────┘               │
   │  │ Replica   │                             │
   │  └───────────┘  ┌──────────┐               │
   │                 │   S3     │               │
   │                 │ (media)  │               │
   │                 └──────────┘               │
   └─────────────────────────────────────────────┘
```

---

## Security Checklist
- [x] JWT with short expiry (15m access + 7d refresh)
- [x] bcrypt with cost factor 12 for password hashing
- [x] Rate limiting (ThrottlerModule): 10 req/s, 200 req/min
- [x] Input validation with class-validator (whitelist: true)
- [x] CORS restricted to known origins
- [x] SQL injection prevention via TypeORM parameterized queries
- [x] Audio upload: direct-to-S3 (no files through API)
- [x] File type validation on content-type
- [ ] Helmet.js (add to main.ts: `app.use(helmet())`)
- [ ] CSRF protection for web
- [ ] Audit log for sensitive actions
- [ ] Media virus scanning (ClamAV on S3 trigger)

---

## Monitoring Stack
- **Metrics:** Prometheus + Grafana
- **Tracing:** OpenTelemetry → Jaeger
- **Logs:** Winston → CloudWatch / Datadog
- **Uptime:** Better Uptime or Checkly
- **Error tracking:** Sentry (`@sentry/nestjs`, `@sentry/nextjs`)
