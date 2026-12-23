# نور | Noor — Online Quran Teaching Platform

Arabic-first (RTL) platform for live online Quran classes with an English (LTR) toggle:
**حفظ** (memorization), **تلاوة وتجويد** (recitation & tajweed), **قاعدة نورانية**
(Noorani Qaida for kids/beginners) and **عربي لغير الناطقين** (Arabic for non-natives).

One teacher: **الشيخ محمد الكومي** (Sheikh Mohamed El-Koumi), graduate of the
Faculty of Education in Tafahna Al-Ashraf, Al-Azhar University, who follows every
student personally.

**Live:** https://noor.zeyadsleem1.workers.dev

Calendly-style booking (track → free trial or monthly
package → timezone-aware slots → details → confirmation with booking reference),
1-on-1 and small-group classes (capacity + seats left), double-booking prevention,
student dashboard with package balance and memorization progress, and a
teacher/admin panel with schedule management, lesson status, meeting links and a
simulated reminders outbox.

## Stack

| Layer       | Choice                                                                                                                                                                                                                                                                                                                                                                   |
| ----------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Framework   | SvelteKit 3 / Svelte 5 (runes)                                                                                                                                                                                                                                                                                                                                           |
| Styling     | Tailwind CSS v4, UI SDK (@ui-sdk/svelte) wrappers in src/lib/ui, features in src/lib/features, Lucide icons                                                                                                                                                                                                                                                              |
| Fonts       | Self-hosted via Fontsource (no Google Fonts): Cairo Variable headings, Tajawal Arabic body, Inter Variable Latin, Amiri ayah quotes; swap + metric-matched fallbacks + preloaded Arabic subsets, CLS 0 measured                                                                                                                                                          |
| API         | oRPC contract-first (`src/lib/rpc/contract.ts`, typed client in `src/lib/rpc/client.ts`) implemented in `src/lib/server/rpc.ts` and mounted under Hono at `/api/rpc/*`; legacy REST routes under `/api/*` are a thin Hono adapter calling the same procedures with the same Zod schemas                                                                                  |
| Auth        | Better Auth (email + password)                                                                                                                                                                                                                                                                                                                                           |
| Data        | Drizzle ORM + Cloudflare D1 (libSQL file locally, same schema)                                                                                                                                                                                                                                                                                                           |
| Client data | TanStack Query / Table / Form / Virtual (teacher all-classes list)                                                                                                                                                                                                                                                                                                       |
| Charts      | LayerChart `BarChart` (student weekly report on `/dashboard/progress`)                                                                                                                                                                                                                                                                                                   |
| SEO         | svelte-meta-tags (title/description/canonical/robots/OG/Twitter per page via `src/lib/features/layout/Seo.svelte` + `src/lib/seo.ts`), JSON-LD graph from the domain catalog (organization, Sheikh Mohamed, EGP course offers, FAQ; placeholder contacts never published), `super-sitemap` at `/sitemap.xml`, `static/robots.txt` (private areas disallowed + noindexed) |
| Infra       | Alchemy v2 (`alchemy.run.ts`, local state) on Cloudflare free tier                                                                                                                                                                                                                                                                                                       |
| Tests       | Vitest (slot generation, overlap/group capacity, package balance)                                                                                                                                                                                                                                                                                                        |

Design: deep emerald/teal + warm sand/gold, subtle geometric pattern, dark mode,
mobile-first with bottom-nav dashboards and stacked cards (audited at
320/360/390/414px — no horizontal overflow or clipped text).

## Quick start

```bash
bun install        # or pnpm install (pnpm 10.34.10)
cp .env.example .env
bun run dev        # http://localhost:5173
```

The database self-provisions on first request: the bundled Drizzle migration is
applied and demo data is seeded (1 teacher — Sheikh Mohamed El-Koumi, 8 packages, students, past/upcoming
lessons, progress, reminders) unless `SEED_DEMO=false`.

### Demo accounts (seeded, documented on purpose)

| Role            | Email              | Password   |
| --------------- | ------------------ | ---------- |
| Student         | `demo@noor.app`    | `demo1234` |
| Teacher / admin | `teacher@noor.app` | `demo1234` |

## Scripts

```bash
bun run dev            # dev server
bun run check          # svelte-check (0 errors)
bun run test           # vitest unit tests
bun run build          # production build (adapter-cloudflare)
bun run db:generate    # drizzle-kit generate migrations
bun run db:migrate:local
bun run screenshots    # screenshots + mobile layout audit (dev server must run)
```

## Routes

- `/` landing (hero, how it works, tracks, the sheikh, pricing, FAQ, demo testimonials)
- `/teachers` Sheikh Mohamed El-Koumi profile (the one teacher) · `/pricing` packages
- `/book` booking flow (`?trial=1`, `?track=`, `?teacher=`, `?package=`, `?mode=`)
- `/contact` WhatsApp/email/phone + form · `/login` · `/signup`
- `/dashboard`, `/dashboard/lessons`, `/dashboard/progress` (student)
- `/teacher`, `/teacher/lessons`, `/teacher/students`, `/teacher/schedule`,
  `/teacher/packages` (teacher/admin, incl. reminders outbox)
- API: typed oRPC at `/api/rpc/*` (contract in `src/lib/rpc/contract.ts`; the browser
  client uses it for every call — no ad-hoc fetch). Legacy REST mirrors it:
  `GET /api/health|teachers|packages|availability` (teachers returns the single sheikh),
  `POST /api/bookings` (201 + reference, 409 `slot_taken`/`group_full`), `POST /api/contact`,
  `GET /api/me`, `POST /api/me/progress`, `PATCH /api/lessons/:id/cancel|reschedule`,
  `GET /api/admin/overview`, `PATCH /api/admin/lessons/:id`,
  `GET|PUT /api/admin/availability`. Admin procedures enforce teacher/admin RBAC server-side.
- SEO: `/sitemap.xml` (super-sitemap, public routes only) and `/robots.txt`.

## Pricing model

Monthly packages of 4/8/12/20 live 45-minute sessions, priced in Egyptian
pounds only. 1-on-1: 300/550/750/1,100 EGP; group (≤6 students):
150/275/375/550 EGP. A free 30-minute trial class is the
main entry point. A session is reserved from the package balance at booking and
returned on cancellation before class; completion/no-show keeps it consumed.

## Configuration

- **Contact details** (WhatsApp/email/phone placeholders): one editable place —
  `src/lib/domain/catalog.ts` (`SITE`, teacher, EGP prices — single source), used by the contact page, footer and buttons.
- **Env**: see `.env.example` (`BETTER_AUTH_SECRET`, `BETTER_AUTH_URL`,
  `SEED_DEMO`, `DATABASE_URL`, optional reminder provider keys).
- **Reminders** are written to an outbox table with `simulated` status and are
  webhook-ready (`REMINDER_WEBHOOK_URL` / WhatsApp / email keys plug in later).

## Deploy (Cloudflare free tier via Alchemy)

```bash
# .env: BETTER_AUTH_SECRET, BETTER_AUTH_URL=https://<your-worker>.workers.dev,
#       CLOUDFLARE_ACCOUNT_ID, SEED_DEMO=true
ALCHEMY_DEPLOY=1 CI=true CLOUDFLARE_API_TOKEN=<workers+d1 token> bunx alchemy deploy --stage prod
```

Notes: `alchemy.run.ts` uses `Alchemy.localState()` and declares no D1
`migrations` option — the app bootstrap migrates + seeds on first request.
`vite.config.ts` skips adapter-cloudflare and externalizes `cloudflare:workers`
when `ALCHEMY_DEPLOY=1`. A manual path (`bun run build && cf deploy` with
`cloudflare.config.ts`) is kept as a fallback.

## WebMCP (for browser AI agents)

The site registers safe [WebMCP](https://github.com/webmachinelearning/webmcp)
tools from `src/lib/webmcp.ts` (typed with `webmcp-types`, feature-detected
via `document.modelContext` with a `navigator.modelContext` fallback, so
unsupported browsers are unaffected): `list_tracks`, `get_pricing` (EGP),
`teacher_info`, `navigate_to_booking` (opens the booking form with presets —
never submits), `contact_info`, and `faq`. All other tools are read-only.

## Screenshots

See `docs/screenshots/` (desktop, mobile 390 and 320). Regenerate with
`BASE_URL=http://localhost:5173 bun run screenshots` while the dev server runs;
the script also audits every main page at 320/360/390/414px for horizontal
overflow and clipped text (bounding-box checks).
