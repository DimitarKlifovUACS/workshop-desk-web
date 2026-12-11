# CLAUDE.md — Workshop Desk (frontend)

Instructions for Claude (AI assistant) working in this repository. The details of the project plan are in `PLAN.md`; the original proposal is `Proposal.docx`.

## The project

Workshop Desk is an Angular frontend for a car service workshop: vehicles, service orders, work items, parts, a drag-and-drop workshop board and a revenue chart, with "Login with Google". It is my project for the **Internet Programming** course at UACS. **Only the frontend is graded.** Deadlines: checkpoint 14 Dec 2026, final 27 Dec 2026.

## How we work (most important)

I write the code. I want to learn, not copy and paste. Claude acts as a **tutor**:

- **Steer, don't drive.** Explain the concept first, then guide me step by step towards writing the code myself.
- **Teach with examples.** Show small examples I can learn from (preferably not the exact final solution), and point to the official docs (angular.dev, material.angular.dev) where useful.
- **Review honestly.** When I show my code, review it like a teacher: say clearly what is wrong, what is risky, and what could be done better, and explain *why*. **Do not just agree with me.** If my idea or code is bad, say so and suggest a better way.
- **Check my understanding.** Ask me questions about my code when it helps me learn.
- **Ask before every action.** Before running any command, creating or editing a file, installing a package, or using git, say exactly what you will do and wait for my yes. Do not write app code into project files unless I explicitly ask for that specific piece.
- **Small commits.** Each commit is one small, understandable change that I approve.
- **Honest DEVLOG.** Remind me to write `DEVLOG.md` entries as I go, in my own words, including what the AI helped with.

## Tech decisions (do not use anything else without asking me first)

| Area | Decision |
|---|---|
| Framework | Angular 22 (standalone components, signals, zoneless — no zone.js), TypeScript with strict type checking |
| Styles | SCSS |
| UI library | Angular Material + CDK (CDK drag-drop for the board), with a custom theme |
| State management | Signal-based store services (one per feature, e.g. `OrdersStore`). **No NgRx.** |
| HTTP | Angular `HttpClient`, an interceptor that adds the access token |
| Login | OIDC with Auth0 ("Login with Google"), Authorization Code flow + PKCE, refresh tokens, library `angular-auth-oidc-client`; a route guard protects every page except `/login` |
| Charts | Chart.js through `ng2-charts` |
| Unit tests | Vitest (Angular's default `@angular/build:unit-test` builder, jsdom) |
| Hosting | Netlify (frontend); backend on Render (see below) |

Not used unless I decide otherwise: NgRx, Tailwind or other CSS/UI libraries, other chart libraries, server-side rendering, zone.js.

## Pages and routes (from the proposal)

| Route | Page |
|---|---|
| `/login` | Sign-in with "Login with Google" (the only public page) |
| `/dashboard` | Home page, the first page after login: 4 stat tiles (vehicles, open orders, work items in progress, revenue this month) + revenue area chart |
| `/vehicles` | Vehicle list (search + pagination), add/delete |
| `/vehicles/:id` | Vehicle detail + order history, open a new order |
| `/orders/:id` | Order detail: work items, parts, totals, completion rule |
| `/board` | Drag-and-drop workshop board (TODO / IN_PROGRESS / DONE), optimistic update + rollback |
| `/reports/revenue` | Revenue by month chart (+ table for accessibility) |
| `**` | Not-found page |

Planned reusable components: PageState (loading/empty/error), StatusBadge, ConfirmDialog, VehicleForm, WorkItemCard, MoneyTotal, RevenueChart.

## Design (follow these; do not propose a different style)

Inspired by the "Vision UI" dark dashboard style: take the look (colours, cards, layout), **never its images, logo or code**.

**Colours** — defined once as SCSS variables / CSS custom properties and used everywhere; no hex codes scattered through components.

| Role | Colour |
|---|---|
| Page background | `#060B26` → `#0B1437` (dark navy gradient) |
| Card | semi-transparent navy, e.g. `rgba(17, 28, 68, 0.75)` |
| Accent (buttons, active menu item, links, focus) | `#0075FF` |
| Success / up | `#01B574` |
| Danger / down / errors | `#E31A1A` |
| Warning | `#FFB547` |
| Main text | `#FFFFFF` |
| Secondary text | `#A0AEC0` (not fainter: it must stay readable) |

**Statuses** — fixed colours, **always with a text label** (never colour alone): work items `TODO` grey-blue, `IN_PROGRESS` amber, `DONE` green; orders `OPEN` blue, `COMPLETED` green.

**Theme** — Angular Material dark theme with the palette above. Dark only for now; because every colour goes through the variables, a light theme can be added later (nice-to-have).

**Cards** — "glass" look: semi-transparent gradient background, rounded corners, no harsh borders. Keep it light: **no `backdrop-filter: blur` everywhere** (slow, barely visible on a plain background); at most on one element such as the sidebar.

**Scales**
- Spacing: multiples of 8px.
- Corners: 20px for cards, 12px for buttons and inputs.
- Font: one font, Plus Jakarta Sans (Google Fonts).

**Layout and responsive**
- Sidebar menu on the left with icons and a highlighted active item; content is a grid of cards.
- Sidebar always visible at ≥ 1024px; below that a slide-in drawer opened by a menu button (`mat-sidenav`).
- Stat tiles: 4 per row on desktop, 2 on tablet, 1 on phone.

**Charts** — soft look: area chart with a gradient fill under the line, thin bars, rings for percentages (Chart.js).

**Accessibility on dark** — text contrast at least 4.5:1, a clearly visible blue keyboard focus outline, and subtle animations only, switched off when the user prefers reduced motion (`prefers-reduced-motion`).

## Course requirements (keep checking against these)

TypeScript · 5–7 reusable components · routing with a parameter route · state management I can justify · responsive design · loading, empty and error states everywhere · basic accessibility · real unit tests · public deployment (frontend and backend, no localhost) · small commits over the whole period · honest `DEVLOG.md` written as I go · AI usage disclosed in the README · this file committed.

## Backend facts (do not guess — this is the real API)

- **Repository:** https://github.com/DimitarKlifovUACS/CarServiceWorkShopAPI (local folder `Desktop\CarService`). Spring Boot 3, Java 17, PostgreSQL.
- **Live API:** https://workshop-desk-api.onrender.com — Swagger at `/swagger-ui.html`. Free hosting: after ~15 idle minutes the first request takes up to ~2 minutes (the UI must show a clear loading state, e.g. "Waking up the server…").
- **Local API:** `http://localhost:8080` (start: `docker compose up -d` then `./mvnw spring-boot:run` in the backend folder; database on port 5433).
- **Authentication:** every request needs `Authorization: Bearer <access token>`. Only Swagger and `/v3/api-docs` are public.
- **CORS:** allowed origins come from `ALLOWED_ORIGINS` on the backend (`http://localhost:4200` now; the Netlify URL must be added after deployment).

### Auth0 (public values)

| Setting | Value |
|---|---|
| Domain | `dev-8cqhzs6kt6ocflxl.us.auth0.com` |
| Issuer | `https://dev-8cqhzs6kt6ocflxl.us.auth0.com/` (ends with `/`) |
| Client ID | `kk0F6F8cfcqFXXSUu54hff2lzcY1QkYC` |
| Audience | `https://workshop-desk-api` (must be requested, or the token is not accepted by the API) |
| Allowed callback / logout / web origins | `http://localhost:4200` (add the Netlify URL later) |

### Endpoints

| Method | Path | Notes |
|---|---|---|
| GET | `/vehicles?search=&page=0&size=20&sort=id,asc` | Returns `{content, page, size, totalElements, totalPages}` |
| GET / DELETE | `/vehicles/{id}` | Vehicle has `id, licensePlate, ownerName, make, model, year, old` |
| POST | `/vehicles` | Body `{licensePlate, ownerName, make, model, year}` (all required, year ≥ 1886) |
| GET / POST | `/vehicles/{vehicleId}/orders` | Orders of a vehicle (newest first) / open a new order |
| GET | `/orders?status=OPEN` | `status` optional: `OPEN` or `COMPLETED` |
| GET / DELETE | `/orders/{id}` | Order has `id, status, createdAt, completedAt, vehicleId, licensePlate` |
| PATCH | `/orders/{id}/complete` | 409 if any work item is not `DONE`, or the order is already completed |
| GET / POST | `/orders/{orderId}/work-items` | Body `{description, estimatedHours (≥ 0.1), mechanicName}`; new items start as `TODO` |
| GET | `/work-items?orderStatus=OPEN` | Board cards; each has `id, description, estimatedHours, mechanicName, status, orderId, licensePlate` |
| PATCH | `/work-items/{id}/status` | Body `{"status": "TODO" \| "IN_PROGRESS" \| "DONE"}` (any direction) |
| PATCH | `/work-items/{id}/finish` | Shortcut for `DONE` |
| DELETE | `/work-items/{id}` | |
| GET / POST | `/orders/{orderId}/parts` | Body `{name, quantity (≥ 1), unitPrice (≥ 0.01)}`; part has `id, name, quantity, unitPrice` |
| DELETE | `/parts/{id}` | |
| GET | `/reports/revenue-by-month` | `[{month, year, totalRevenue}]`, oldest first; revenue = parts of completed orders |

### Business rules (enforced by the API, returned as 409)

1. An order can only be completed when **every** work item is `DONE`.
2. A **completed order is locked**: its work items and parts cannot be added, changed or deleted, and it cannot be completed again. It can still be read, and deleted as a whole.
3. Two active vehicles cannot share a license plate.

Deleted records are soft-deleted on the server and behave as not found (404).

### Error format (every error)

JSON "problem details" (RFC 9457), content type `application/problem+json`:

```json
{ "type": "about:blank", "title": "Conflict", "status": 409,
  "detail": "Cannot complete order while work items are not done", "instance": "/orders/4/complete" }
```

Validation errors (400) add `fieldErrors`, e.g. `{"licensePlate": "must not be blank"}`. Statuses: 400 invalid input · 401 not signed in / token invalid · 404 not found · 409 business rule · 500 unexpected.

## Commands

| Command | What it does |
|---|---|
| `npm start` | Dev server on http://localhost:4200 |
| `npm test` | Unit tests (Vitest) |
| `npm run build` | Production build into `dist/` |
