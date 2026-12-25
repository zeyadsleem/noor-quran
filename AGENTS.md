# AGENTS.md — نور | Noor

Architecture (enforced by `pnpm run check:arch` in CI):

- `src/lib/domain/` — pure domain, imports nothing outside itself:
  booking/slots/format logic + `catalog.ts`, the single source of truth for
  the one teacher (الشيخ محمد الكومي), tracks and EGP package prices
  (individual 300/550/750/1100, group 150/275/375/550). Seed, services,
  pages and WebMCP all read prices/teacher from here.
- `src/lib/server/services/` — business + DB work; depends on domain + db.
- `src/lib/server/db/` — Drizzle schema + client only.
- `src/lib/rpc/contract.ts` — shared oRPC contract (Zod in/out + defined
  errors); `src/lib/rpc/client.ts` is the only browser API transport
  (no ad-hoc fetch to /api/*). `src/lib/server/rpc.ts` implements the
  contract (auth + teacher/admin RBAC server-side) over services.
- `src/lib/server/api.ts` — top layer: Hono shell mounting oRPC at
  `/api/rpc/*` plus legacy REST routes that validate with the contract
  schemas and call the same procedures; never touches the schema directly.
- SEO: `src/lib/seo.ts` (canonical origin, meta builder, JSON-LD from the
  domain catalog — placeholder contacts never published) rendered via
  svelte-meta-tags in `src/lib/features/layout/Seo.svelte`;
  `/sitemap.xml` is super-sitemap (public routes only), `static/robots.txt`
  disallows private areas (also noindexed). TanStack Virtual powers the
  teacher all-classes list; LayerChart the student weekly report.
- `src/lib/ui/` — UI SDK (`@ui-sdk/svelte` + `@ui-sdk/core`, exact
  0.1.0-beta.26) wrappers + `tokens.css` (single token source, light and
  fully customized dark; text pairs measured >= 4.5 contrast in CI).
  bits-ui is removed — do not re-add it. `@import '@ui-sdk/core/layer.css'`
  stays first in `src/app.css`; `web.css` is intentionally not imported.
- `src/lib/features/` — feature components (layout, lessons, packages,
  teachers); depend on ui + domain, never on routes/server.
- `src/routes/` — pages; compose features, load via services.

Hard rules: never mention ijaza/إجازة or certificates/شهادات anywhere;
one teacher only; prices in Egyptian pounds only; local Fontsource fonts
(no Google Fonts); RTL-first with logical CSS properties (flip directional
icons only); instant preload navigation (`data-sveltekit-preload-*` in
`src/app.html`); CSP enforced in `src/hooks.server.ts`; WebMCP tools stay
read/navigation-only (fail closed).

Deploy: Alchemy local state, `CI=true ALCHEMY_DEPLOY=1 alchemy deploy
--stage prod --yes` with the vault deploy token; live
https://noor.zeyadsleem1.workers.dev. Verify live after deploy, then push
GitHub and confirm CI green.

Concurrency (2026-12-25 extended audit): public mutations are
rate-limited atomically in D1 (`services/rate-limit.ts`: booking
12/10min per IP, 10/h per email, trials 2/day per email; contact
5/10min IP, 3/h email) and every RPC request times out client-side
(15s AbortSignal) and server-side (20s). Booking/contact idempotency
keys are required and fingerprint-bound (changed payload = 409
`idempotency_conflict`). Progress, availability, meeting link, lesson
status, cancel and reschedule are CAS-guarded by a required
`expectedVersion` checked inside the SQL statement (stale = 409
`stale_version`; exact replays succeed with no second effect).
Bootstrap runs once per `BOOTSTRAP_VERSION` across isolates via the
`bootstrap_state` claim + in-isolate circuit breaker — bump that
version whenever DDL/seed/convergence changes or it will not re-run
on the live DB.
