# AGENTS.md — نور | Noor

Architecture (enforced by `pnpm run check:arch` in CI):

- `src/lib/domain/` — pure domain, imports nothing outside itself:
  booking/slots/format logic + `catalog.ts`, the single source of truth for
  the one teacher (الشيخ محمد الكومي), tracks and EGP package prices
  (individual 300/550/750/1100, group 150/275/375/550). Seed, services,
  pages and WebMCP all read prices/teacher from here.
- `src/lib/server/services/` — business + DB work; depends on domain + db.
- `src/lib/server/db/` — Drizzle schema + client only.
- `src/lib/server/api.ts` — top layer: HTTP, zod validation, auth only;
  never touches the schema directly.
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
