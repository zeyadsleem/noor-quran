# Case Study — نور | Noor (Online Quran Teaching Platform)

## The problem

Online Quran academies sell one thing — a recurring live class with the right
teacher — but most run bookings through WhatsApp threads and spreadsheets:
double-booked teachers, lost trial requests, students who don't know how many
sessions they have left, and no visible progress to keep them renewing.

## The product

Noor is an Arabic-first (RTL, English toggle) booking and learning platform for
four tracks: memorization (حفظ), recitation & tajweed (تلاوة وتجويد), Noorani
Qaida for kids/beginners (قاعدة نورانية), and Arabic for non-natives
(عربي لغير الناطقين).

- **Calendly-style booking in one page**: track → free trial or monthly package → date/time slots rendered in the student's
  own timezone → details → confirmation with a booking reference (`NUR-XXXX`).
  A sticky confirm bar keeps it one-thumb friendly on phones.
- **1-on-1 and group pricing**: monthly packages of 4/8/12/20 live 45-minute
  sessions with the one teacher, Sheikh Mohamed El-Koumi (graduate of the Faculty
  of Education in Tafahna Al-Ashraf, Al-Azhar University); 1-on-1 at 110–150
  EGP/session (600/1,100/1,500/2,200 EGP monthly), small groups (≤6, live "seats
  left") at roughly half (300/550/750/1,100 EGP). Egyptian pounds only. Free 30-minute trial
  as the conversion entry point.
- **No double-booking, by construction**: slot/overlap/group-capacity rules are
  pure, unit-tested functions shared by availability and booking; a taken slot
  returns `409 slot_taken`, a full group `409 group_full`.
- **Student dashboard**: upcoming/past lessons with join links, package balance
  (reserved at booking, refunded on cancellation), reschedule/cancel, and a
  memorization progress tracker (surahs, ayahs done, status) students update
  themselves.
- **Teacher/admin panel**: today's lessons, all classes with
  complete/no-show actions and per-lesson meeting-link editing, students list,
  weekly availability editor, subscriptions with usage bars, and a reminders
  outbox (simulated, webhook-ready).
- **Teacher directory** filtered by track and language, with ratings, bios and
  availability summaries.

## Engineering highlights

- SvelteKit 3 / Svelte 5 + Hono typed API with Zod validation, Better Auth,
  Drizzle over Cloudflare D1 (libSQL file locally — one schema, two runtimes),
  TanStack Query/Table/Form, shadcn-svelte owned components, Tailwind v4.
- Infrastructure as code with Alchemy v2 on Cloudflare's free tier; the app
  bootstrap migrates and seeds a fresh database on first request, so a deploy
  is one command with zero manual DB steps. Seed inserts are row-by-row and
  resumable to respect D1's bound-variable limits.
- Timezone-correct scheduling: teacher wall-clock availability in Africa/Cairo
  converted with `Intl`, displayed in each student's timezone.
- Mobile-critical UI: fluid `clamp()` headings, ≥44px tap targets, bottom-nav
  dashboards, stacked cards instead of tables; every main page audited at
  320/360/390/414px with bounding-box checks for overflow and clipped text.
- Verified end to end: `svelte-check` 0 errors, 12/12 unit tests, production
  build, and live smoke tests (trial booking 201 + reference, same slot 409,
  demo student/teacher logins, dashboards 200, package balance decrementing).

## Outcome for the business

A self-serve funnel (free trial → package) replaces manual scheduling;
students see balance and progress, which supports renewals; teachers manage
their own availability and class links; and the whole thing runs on
Cloudflare's free tier, so hosting cost stays near zero until real scale.
