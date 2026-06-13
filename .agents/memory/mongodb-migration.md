---
name: MongoDB Migration
description: Backend was fully migrated from PostgreSQL/Drizzle ORM to MongoDB/Mongoose. IDs changed from integer to string (ObjectId).
---

## Rule
All entity IDs (User, Anime, Episode, Session, Favorite, WatchProgress, SolveLink) are MongoDB ObjectId strings. Never use `parseInt` on route params that are entity IDs.

**Why:** User's old Neon PostgreSQL DB was frozen/disabled. MongoDB Atlas (MONGODB_URI secret) is the production database going forward, under the user's control.

## How to apply
- Mongoose models live in `artifacts/api-server/src/models/`
- MongoDB connection + owner seeding is in `artifacts/api-server/src/lib/mongoose.ts`
- `connectMongo()` is called in `artifacts/api-server/src/index.ts` before `app.listen()`
- JWT `TokenPayload.userId` is a string (ObjectId hex)
- OpenAPI spec: all entity IDs use `type: string` (not integer)
- Frontend: route params like `params.animeId` are used directly as strings — do NOT parseInt
- Owner account (FirstPremium / SHIVAMKIT) is auto-seeded on first startup if no owner exists
- After any OpenAPI spec change: run `pnpm --filter @workspace/api-spec run codegen`
