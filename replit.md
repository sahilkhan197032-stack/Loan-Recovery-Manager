# Ayij Microfinance — Loan EMI Recovery Management System

A full-stack microfinance platform for managing loan EMI recovery, with an admin web panel and a field recovery agent mobile app.

## Run & Operate

- `pnpm --filter @workspace/api-server run dev` — run the API server (port 5000)
- `pnpm run typecheck` — full typecheck across all packages
- `pnpm run build` — typecheck + build all packages
- `pnpm --filter @workspace/api-spec run codegen` — regenerate API hooks and Zod schemas from the OpenAPI spec
- `pnpm --filter @workspace/db run push` — push DB schema changes (dev only)
- Required env: `DATABASE_URL` — Postgres connection string, `SESSION_SECRET` — session secret

## Stack

- pnpm workspaces, Node.js 24, TypeScript 5.9
- API: Express 5, cookie-based sessions + Bearer token auth for mobile
- DB: PostgreSQL + Drizzle ORM
- Validation: Zod (`zod/v4`), `drizzle-zod`
- API codegen: Orval (from OpenAPI spec)
- Build: esbuild (CJS bundle)
- Admin Panel: React + Vite, Tailwind CSS, shadcn/ui, TanStack Query, Wouter, Recharts
- Agent App: Expo (React Native), Expo Router, TanStack Query, AsyncStorage

## Where things live

- `artifacts/admin-panel/` — Admin web panel (React + Vite), preview at `/`
- `artifacts/agent-app/` — Recovery Agent mobile app (Expo), preview at `/agent-app/`
- `artifacts/api-server/` — Express API server, prefix `/api`
- `lib/api-client-react/` — Generated API hooks + custom fetch (shared by both frontends)
- `lib/api-spec/` — OpenAPI spec (source of truth for all API contracts)
- `lib/db/` — Drizzle ORM schema + migrations

## Architecture decisions

- Contract-first API: OpenAPI spec → Orval codegen → typed hooks for both web + mobile
- Auth: SHA-256 + salt hashing. Admin uses session cookies; mobile uses Bearer token (stored in AsyncStorage)
- `setAuthTokenGetter` called at module level in `context/AuthContext.tsx` to wire Bearer token into all API calls
- `setBaseUrl` called at module level in `app/_layout.tsx` to point mobile app to `EXPO_PUBLIC_DOMAIN`
- Dark theme: deep forest green (#040d07 bg, #2dbd72 primary); Light theme: white bg, #1a7a4a primary

## Product

**Admin Panel** — Full CRUD management of customers, agents, EMIs, and collections. Dashboard with charts showing collection trends, overdue summaries, agent performance, and recent activity. Role: admin only.

**Recovery Agent App** — Mobile app for field agents. Features: agent-filtered customer list, overdue EMI alerts on home screen, customer detail with EMI schedule + repayment progress bar, one-tap payment collection form with haptic feedback, and collection history with date filters.

## Default Credentials

- Admin: `admin` / `admin123`
- Agents: `rajan`, `priya`, `mohan` — all password `agent123`

## User preferences

- Finance + Shield branding throughout (Feather `shield` icon, Ayij green #1a7a4a)
- Green & white professional theme; dark mode supported in mobile app
- Indian locale: ₹ currency symbol, `en-IN` date/number formatting
- Radius: 8px (0.5rem). Font: Inter (400/500/600/700)

## Gotchas

- `useGetMe({ query: { enabled: !!token } as any })` — casting needed due to Orval/TanStack v5 requiring `queryKey` in `UseQueryOptions`; the hook fills it in at runtime
- `useLogout().mutateAsync()` — called with no args (void mutation)
- `useListCollections` field names: `amount` (not `paidAmount`), `collectedAt` (not `paidDate`), `note` (not `collectionNote`)
- Expo screenshots require mobile viewport `[390, 844]` — standard desktop viewport shows blank

## Pointers

- See the `pnpm-workspace` skill for workspace structure, TypeScript setup, and package details
