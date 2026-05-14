# AI WORLD WEB FOR PREMIUM USERS

A full-stack premium anime streaming platform with owner admin panel, device-locked premium accounts, and a dark neon purple anime aesthetic.

## Run & Operate

- `pnpm --filter @workspace/api-server run dev` — run the API server (port 8080)
- `pnpm --filter @workspace/anime-premium run dev` — run the frontend (Vite, port varies)
- `pnpm run typecheck` — full typecheck across all packages
- `pnpm run build` — typecheck + build all packages
- `pnpm --filter @workspace/api-spec run codegen` — regenerate API hooks and Zod schemas from the OpenAPI spec
- `pnpm --filter @workspace/db run push` — push DB schema changes (dev only)
- Required env: `DATABASE_URL` — Postgres connection string

## Stack

- pnpm workspaces, Node.js 24, TypeScript 5.9
- Frontend: React + Vite, Tailwind CSS, shadcn/ui, Wouter router, TanStack Query
- API: Express 5
- DB: PostgreSQL + Drizzle ORM
- Auth: JWT (jsonwebtoken) + bcryptjs, device fingerprint locking
- Validation: Zod (`zod/v4`), `drizzle-zod`
- API codegen: Orval (from OpenAPI spec)
- Build: esbuild (CJS bundle)

## Where things live

- `artifacts/anime-premium/src/pages/` — all frontend pages
- `artifacts/anime-premium/src/components/` — shared components (Navbar, AnimeCard, ParticleBackground)
- `artifacts/anime-premium/src/lib/auth.tsx` — AuthContext with device fingerprint generation
- `artifacts/api-server/src/routes/` — all backend route handlers
- `artifacts/api-server/src/lib/auth.ts` — JWT helpers, bcrypt, stream token generation
- `lib/db/src/schema/` — Drizzle ORM schema (users, anime, episodes, sessions, favorites, watch_progress, solve_links)
- `lib/api-client-react/src/generated/api.ts` — generated React Query hooks (do not edit)
- `lib/api-spec/openapi.yaml` — OpenAPI spec (source of truth for API contract)

## Architecture decisions

- JWT stored in `localStorage` with device fingerprint locking — only one device can be logged into an account at a time
- `/api/anime/featured` and `/api/anime/recent` are public (no auth) so home page hero shows for visitors
- Stream token endpoint validates premium status and generates a short-lived JWT for video access
- Solve Links page is geo-gated (403 for Indian IP addresses based on `X-Forwarded-For` header)
- Owner account (role: "owner") bypasses all premium checks and has access to the admin panel

## Product

- **Home**: Featured anime hero carousel, "Recently Added" grid, premium CTA for visitors
- **Browse**: Searchable/filterable anime grid with genre tags, pagination, favorite toggle
- **Anime Detail**: Cover art, episodes list, favorite button, watch button
- **Watch**: Stream token validation, episode navigation, auto progress saving every 30s, link protection (right-click disabled, devtools keys blocked)
- **Premium page**: ₹10/15 days or ₹19/month, UPI payment with QR, Telegram contact button
- **Solve Link**: Geo-gated page (non-India only) with shortener link posts
- **Admin Panel**: Stats dashboard, user management (create/disable/extend/reset device), anime + episode management, solve link management

## Credentials (seeded)

- Owner: `FirstPremium` / `SHIVAMKIT`
- Demo user: `demouser` / `demo123` (30-day premium)

## User preferences

- Dark purple neon theme, always dark mode
- No MongoDB — using PostgreSQL + Drizzle ORM
- Telegram contact: +5863242828

## Gotchas

- `pnpm --filter @workspace/db run push` must be run after any schema changes
- After OpenAPI spec changes, run `pnpm --filter @workspace/api-spec run codegen` to regenerate hooks
- Build command (`pnpm --filter @workspace/anime-premium run build`) needs `PORT` and `BASE_PATH` env vars; use `typecheck` instead for verification
- JWT_SECRET falls back to a hardcoded string in dev; set `JWT_SECRET` env var in production

## Pointers

- See the `pnpm-workspace` skill for workspace structure, TypeScript setup, and package details
