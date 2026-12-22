# Noor architecture

```
routes (pages) ──> features ──> ui (UI SDK wrappers + tokens.css) ──> domain (pure)
server/api ──> server/services ──> server/db (Drizzle/D1)
                              └──> domain (pure)
```

- **Domain** (`src/lib/domain/`): booking/slot/package-balance logic and
  `catalog.ts` — the single source of truth for the teacher, tracks, EGP
  prices and FAQs. Imports nothing outside itself, so it is unit-tested
  directly (`tests/booking.test.ts`, `tests/catalog.test.ts`).
- **Services** (`src/lib/server/services/`): catalog, booking, student,
  admin, dashboard, profile, serialize. All DB access outside seed/bootstrap
  lives here.
- **API** (`src/lib/server/api.ts`): Hono routes — validation, auth,
  status codes only. `Cache-Control: no-store` + `X-Request-Id` on every
  response; meeting links must be https.
- **UI** (`src/lib/ui/`): wrappers over `@ui-sdk/svelte` primitives
  (button/input/textarea/label/avatar) styled from `tokens.css`; badge,
  card and skeleton are plain token-styled markup. bits-ui removed.
- **Features** (`src/lib/features/`): layout, lessons, packages, teachers.
- **Pages** (`src/routes/`): compose features; server loads call services.

Gates: `pnpm run check:arch` (layer boundaries + WCAG contrast of token
pairs in both themes + bits-ui absence), lint/fmt, svelte-check, unit
tests, build, Playwright smoke + axe. RTL: root `dir`, logical properties,
bidi isolation for LTR runs, directional icons flipped only. Navigation:
hover data preload + viewport code preload for instant transitions.
