# Workshop Desk

An Angular web app for running a small car repair workshop: register vehicles, open service orders, track the work on a drag-and-drop workshop board, record parts, and follow monthly revenue. Sign-in is "Login with Google".

Frontend project for the **Internet Programming** course (UACS), built on my own Car Service Workshop REST API.

- **Live app:** https://workshop-desk-web.netlify.app
- **Backend API:** https://workshop-desk-api.onrender.com ([Swagger](https://workshop-desk-api.onrender.com/swagger-ui.html)) · repository: [CarServiceWorkShopAPI](https://github.com/DimitarKlifovUACS/CarServiceWorkShopAPI)

> The backend runs on a free plan that sleeps after ~15 minutes without traffic. The first request after that can take up to ~2 minutes; the app shows "Waking up the server…" meanwhile.

## Features

| Page | What it does |
|---|---|
| **Login** (`/login`) | "Login with Google" through Auth0 (OpenID Connect). Every other page requires a signed-in user. |
| **Dashboard** (`/dashboard`) | Four key figures (vehicles, open orders, work in progress, revenue this month), revenue of the last 6 months, newest open orders. |
| **Vehicles** (`/vehicles`) | Searchable, paged list; add a vehicle (validated form, duplicate plates rejected) and delete with confirmation. |
| **Vehicle** (`/vehicles/:id`) | Vehicle details and its service order history; open a new order. |
| **Service order** (`/orders/:id`) | Work items and parts with totals. **Completion rule:** an order can only be completed when every work item is done; the page explains what is still blocking it, and a completed order is locked. |
| **Order summary** (`/orders/:id/print`) | A clean white page for the customer (vehicle, owner, work, parts, total) to print or save as PDF. |
| **Workshop board** (`/board`) | All work of open orders in three columns (To do, In progress, Done). Drag cards between columns, or use their arrow buttons (keyboard alternative). Moves are **optimistic**: the card moves at once and rolls back with an explanation if the server refuses. |
| **Revenue** (`/reports/revenue`) | Revenue of the last 12 months as an area chart, with the same numbers as a table. |

The button in the top bar switches between the dark (default) and light theme; the choice is remembered in the browser.

Every data page has loading, empty and error states (with "Try again").

## Screenshots

**Dashboard**
![Dashboard with stat tiles, revenue chart and open orders](docs/screenshots/dashboard.png)

**Workshop board** — drag cards between columns
![Workshop board with To do, In progress and Done columns](docs/screenshots/board.png)

**Service order** — the completion rule explains what is still blocking the order
![Service order with work items, parts and totals](docs/screenshots/order.png)

**Vehicles**
![Vehicle list with search and pagination](docs/screenshots/vehicles.png)

**Revenue** — chart plus the same numbers as a table
![Revenue by month chart with a table](docs/screenshots/revenue.png)

| Login | Loading state (server waking up) | Phone |
|---|---|---|
| ![Login page with "Login with Google"](docs/screenshots/login.png) | ![Loading state saying "Waking up the server…"](docs/screenshots/loading.png) | ![Dashboard on a phone](docs/screenshots/mobile.png) |

## Tech stack and why

| Area | Choice | Why |
|---|---|---|
| Framework | **Angular 22**, standalone components, signals, zoneless, TypeScript strict mode | Course recommendation; built-in router, forms, HTTP and testing |
| UI | **Angular Material + CDK**, custom dark and light theme | Accessible components; CDK drag-and-drop for the board |
| State | **Signal-based store services** | One source of truth per feature without the boilerplate of NgRx (see below) |
| Login | **Auth0** via `angular-auth-oidc-client` (Authorization Code + PKCE, refresh tokens) | Standard OpenID Connect; no secret in the browser |
| Charts | **Chart.js** via `ng2-charts` | Simple, widely used, responsive |
| Tests | **Vitest** (Angular's default unit-test builder) | Fast unit and component tests |
| Hosting | **Netlify** (frontend), Render + Neon PostgreSQL (backend) | Free plans, deploy from GitHub |

### State management

Each feature has a small store: an injectable service that keeps its state in Angular **signals** and exposes methods. Components only read signals and call methods.

- **Shared stores** (`providedIn: 'root'`) for state that should survive navigation: `VehiclesStore` keeps the search and page when you come back to the list; `RevenueStore`; `ThemeStore` remembers the dark or light theme.
- **Per-page stores** (in the page's `providers`) for state that belongs to one visit: `VehicleDetailStore`, `OrderDetailStore`, `OrderSummaryStore`, `BoardStore`, `DashboardStore`. Each visit starts fresh, so data of a previous vehicle or order never flashes up.
- Business rules live in the stores as `computed` signals (e.g. `OrderDetailStore.canComplete`, `isLocked`), so they are tested once and the pages only display them.

### Reusable components (`src/app/shared`, `src/app/features`)

`PageState` (loading / empty / error), `ConfirmDialog`, `VehicleForm`, `StatusBadge`, `MoneyTotal`, `WorkItemCard` (order page and board), `RevenueChart` (revenue page and dashboard).

## Project structure

```
src/app/
  core/        API service, error handling, models, login (auth config, guards)
  layout/      shell: sidebar, top bar, responsive drawer
  shared/      reusable components
  features/    stores and feature components (vehicles, orders, board, revenue, dashboard)
  pages/       one folder per route
src/environments/   API URL and public Auth0 settings (development: local API, production: Render)
```

## Run locally

Requirements: Node 24, npm, and the backend running locally (see the [backend README](https://github.com/DimitarKlifovUACS/CarServiceWorkShopAPI)): `docker compose up -d`, then `./mvnw spring-boot:run` (API on http://localhost:8080).

```bash
npm install
npm start
```

Open http://localhost:4200 and sign in with Google. `npm start` uses `src/environments/environment.development.ts`, which points to the local API; to use the deployed API instead, change `apiUrl` there.

## Tests

```bash
npm test
```

Unit tests cover the stores (including the completion rule and the board's optimistic move and rollback), error handling, the API service, guards and the components and pages.

## Deployment

Netlify builds the app from this repository on every push to `main` (settings in `netlify.toml`: `npm run build`, publish `dist/workshop-desk/browser`, and a rule that sends every path to `index.html` so routes like `/orders/6` work on refresh). The Netlify URL is allowed in the backend's CORS setting and in the Auth0 application's callback, logout and web-origin URLs.

## Accessibility

Keyboard-visible focus outline, labelled buttons and form fields, status always shown as text (not colour alone), screen-reader text for the chart plus a table of the same numbers, arrow buttons as the keyboard alternative to dragging, reduced motion respected, text contrast checked with axe in both themes (at least 4.5:1).

## How the plan changed

The project follows the accepted proposal (`Proposal.docx`) and `PLAN.md`, with these changes:

| Planned | What happened | Why |
|---|---|---|
| Drag-and-drop board as a nice-to-have, no Google login | Board became a **must-have** (with optimistic update and rollback), and login became real **OIDC "Login with Google"** | The professor's feedback on the proposal |
| `/vehicles` as the first page after login | A new **dashboard** (`/dashboard`) is the home page; vehicles are one click away | A dashboard gives an overview of the workshop at a glance, matching the chosen design |
| Revenue as a bar chart | **Area chart** with a gradient (same numbers also as a table) | Fits the dark dashboard design; the table keeps it accessible |
| Backend on H2 with an API key | **PostgreSQL** (Neon) and **Auth0 access tokens** checked by Spring Security | H2 loses its data on every restart; a shared API key in a public frontend is not secret |
| Timeline: core pages by the checkpoint (14 Dec), board, chart, states and polish by the final (27 Dec) | All must-have features were built and deployed **before the checkpoint** | The backend was finished early (26 Nov), so the frontend could start sooner; the time until the final goes to testing on real devices, fixes, nice-to-haves and preparing to explain the code |
| Way of working: I write all frontend code myself, Claude acts as a tutor | Claude generated the project, and I set up Angular Material and the colour palette; from 11 Dec, **Claude wrote most of the components, pages and tests** in small commits and explained each one, and I reviewed and tested them | To finish the must-haves in time and have the rest of the period for testing and understanding the code. `CLAUDE.md` is left as it was written, as a record of the original rules |

From the proposal's nice-to-haves, the **printable order summary** and the **light/dark theme toggle** are done. Still open: roles (e.g. only a manager can delete and see revenue).

## Use of AI

I used **Claude Code** (Anthropic's AI coding assistant) throughout this project. The instruction file it works from is [`CLAUDE.md`](CLAUDE.md), and [`DEVLOG.md`](DEVLOG.md) records day by day what I did and what the AI did.

- **Proposal and plan:** Claude helped me write the proposal and `PLAN.md`; I decided the features, the design and the tech choices.
- **Backend:** Claude made the backend changes this frontend needed (PostgreSQL, deployment, error format, new endpoints, Auth0), step by step with my approval.
- **Frontend:** Claude generated the Angular project. I installed Angular Material, switched on the dark mode and generated the colour palette myself, with Claude explaining each step; Claude then connected the palette and added the design variables. To finish the must-haves in time, I then asked Claude to write most of the components, pages and tests in small commits, explaining each part. I reviewed them, tested every page in the browser (desktop, phone, iPad), and found bugs that we then fixed together (for example error messages appearing after adding an item, text getting selected while dragging, and the iPad login failing because of a wrong device clock).
- **Design:** I chose the visual direction (inspired by a dark dashboard style); Claude turned my rules into the theme.

- **My part:** every decision about what the app does and how it looks: the features, the design rules, the tech choices, and accepting or rejecting each change. I am working through the code so I can explain every part of it.
