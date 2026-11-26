# Workshop Desk — Project Plan

Frontend project for the Internet Programming course (UACS).
Deadlines: proposal 27 Nov 2026 (accepted) · checkpoint 14 Dec 2026 · final 27 Dec 2026.

## Repositories

| Part | Repository |
|---|---|
| Backend (Spring Boot) | https://github.com/DimitarKlifovUACS/CarServiceWorkShopAPI |
| Frontend (Angular) | Separate repository, created before frontend work starts |

Two separate repositories: the graded frontend has its own clean history, and each part deploys independently.

## Architecture

```
            ┌──────────────── Netlify ─────────────────┐
 Browser ──►│ Angular app (static HTML/JS/CSS files)   │
    │       └──────────────────────────────────────────┘
    │  1. "Login with Google"
    ├──────────► Auth0 ──► Google sign-in
    │  ◄──────── tokens (ID + access token)
    │
    │  2. API calls with "Authorization: Bearer <token>"
    └──────────► Render: Spring Boot API (Docker) ───► Neon: PostgreSQL
                     │
                     └─ checks the token using Auth0's public keys
```

## Hosting and why

| Part | Host | Why | Downside / mitigation |
|---|---|---|---|
| Frontend | **Netlify** | Free static hosting with HTTPS, auto-deploy on `git push`, SPA redirect rule so routes like `/orders/5` survive a refresh. | — (Vercel / Cloudflare Pages are equal alternatives) |
| Backend | **Render** | Free, runs Java via Docker, auto-deploy from GitHub, HTTPS URL. Most other free Java hosts are gone or need a credit card. | Sleeps after ~15 min idle → first request can take ~1 min. Frontend shows a "waking up the server…" loading state; optional uptime ping during the demo. |
| Database | **Neon** (PostgreSQL) | Free managed PostgreSQL that does not expire. | Small storage limit, far more than needed. |
| Login | **Auth0** | "Login with Google" via standard OIDC (Authorization Code + PKCE), proper access tokens for the API, refresh tokens. | One more dashboard to configure. Fallback: Google Identity Services directly. |

Not Render's own PostgreSQL: its free database is deleted after 30 days, which would be right around the final deadline.

## Why PostgreSQL

- The data is relational: vehicles → orders → work items / parts; the revenue report joins and sums across tables.
- The code barely changes: JPA/Hibernate is already used, so moving from H2 is mostly configuration.
- Data persists. H2 in-memory loses everything on every restart/redeploy (and Render restarts after sleeping).
- Industry standard with the most free hosting options.

Alternatives considered: MySQL (works, fewer free hosts), MongoDB (would mean rewriting the data layer, poor fit for relational data). H2 stays only for automated tests.

## Local development

| What | Where |
|---|---|
| Database | PostgreSQL in Docker (`docker compose up -d`), on port **5433** (5432 is taken by a locally installed PostgreSQL) |
| Backend | http://localhost:8080 (Swagger at `/swagger-ui.html`) |
| Frontend | http://localhost:4200 |
| Login | Same Auth0 tenant, with `localhost:4200` as an allowed callback |

### Environment variables (never committed)

| Variable | Example |
|---|---|
| `DB_URL`, `DB_USER`, `DB_PASSWORD` | Local Docker database or Neon |
| `ALLOWED_ORIGINS` | `http://localhost:4200` or the Netlify URL |
| `AUTH0_ISSUER`, `AUTH0_AUDIENCE` | Default to the values below; only set if they change |

## Backend — done (26 Nov 2026)

All 10 steps are finished, pushed and deployed. 40 tests pass. Details are in the backend README.

- **Live API:** https://workshop-desk-api.onrender.com (Swagger: `/swagger-ui.html`). Free tier: the first request after ~15 idle minutes takes up to ~2 minutes.
- **Database:** Neon PostgreSQL (EU Central). Render health check: `/v3/api-docs`.

| Step | Result |
|---|---|
| 1. PostgreSQL + environment config | Done. Local DB in Docker on port 5433; seeder only fills an empty database; H2 only for tests |
| 2. First deployment | Done. `Dockerfile` (two-stage build, fits the 512 MB free tier), Render + Neon |
| 3. Errors as JSON | Done. Standard RFC 9457 "problem details": `{type, title, status, detail, instance}` + `fieldErrors` for validation (the proposal said `message`; the standard field is `detail`) |
| 4. Soft-delete fixes | Done. Deleted records return 404 and are not counted; a deleted vehicle's plate can be reused (PostgreSQL partial unique index in `schema.sql`) |
| 5. Lock completed orders | Done. No changes to work items/parts of a completed order; no completing twice (409) |
| 6. New read endpoints | Done. Plus **search** on the vehicle list and 400 for unknown sort/status values |
| 7. Work-item statuses for the board | Done. `@Version` (concurrent edits) was left out for now |
| 8. Auth0 setup | Done (values below). Google login tested |
| 9. Spring Security replaces the API key | Done. Verified with a real Auth0 token; tampered tokens get 401 |
| 10. Tests, final deploy, README | Done. README checked end to end; example curl flow tested |

### Auth0 (public values, used by the frontend)

| Setting | Value |
|---|---|
| Domain | `dev-8cqhzs6kt6ocflxl.us.auth0.com` (US region) |
| Issuer | `https://dev-8cqhzs6kt6ocflxl.us.auth0.com/` |
| Client ID (SPA "Workshop Desk") | `kk0F6F8cfcqFXXSUu54hff2lzcY1QkYC` |
| Audience (API identifier) | `https://workshop-desk-api` |
| Allowed callback / logout / web origins | `http://localhost:4200` (add the Netlify URL later) |
| Login | Google only (Auth0 development keys; own Google keys optional before the final deadline) |

### API the frontend will use

| Method | Path | Used for |
|---|---|---|
| GET | `/vehicles?search=&page=&size=&sort=` | Vehicle list (paged, searchable) |
| GET / POST / DELETE | `/vehicles/{id}`, `/vehicles` | Vehicle detail, create, delete |
| GET / POST | `/vehicles/{id}/orders` | Vehicle's order history, open an order |
| GET | `/orders?status=OPEN` | Order overview |
| GET / DELETE | `/orders/{id}` | Order detail (includes `vehicleId`, `licensePlate`) |
| PATCH | `/orders/{id}/complete` | Complete (409 if any work item is not DONE or the order is completed) |
| GET / POST | `/orders/{id}/work-items` | Work items of an order |
| GET | `/work-items?orderStatus=OPEN` | Workshop board cards |
| PATCH | `/work-items/{id}/status` | Board drag-and-drop: `{"status": "TODO" \| "IN_PROGRESS" \| "DONE"}` |
| DELETE | `/work-items/{id}` | Delete a work item |
| GET / POST | `/orders/{id}/parts` | Parts of an order |
| DELETE | `/parts/{id}` | Delete a part |
| GET | `/reports/revenue-by-month` | Revenue chart (sorted oldest first) |

All requests need `Authorization: Bearer <access token>`. Errors: 400 validation (`fieldErrors`), 401 not signed in, 404 not found, 409 business rule.

### Backend follow-ups (only when needed)

- When the frontend is on Netlify: add its URL to `ALLOWED_ORIGINS` on Render and to the Auth0 app's callback, logout and web-origin URLs.
- Small endpoints or fields the frontend turns out to need.
- Optional: roles (nice-to-have), `@Version`, own Google keys.

## Timeline

| When | What |
|---|---|
| Nov 26 | Backend steps 1–10 — **done** (well ahead of the original plan: Nov 26 – Dec 6) |
| Next | Create the frontend repository |
| Until Dec 14 (checkpoint) | Angular setup, Material theme, login + guard + interceptor, routing, API layer and error handling, vehicle pages, order page with completion rule, first tests, deployed to Netlify |
| Dec 15 – Dec 27 (final) | Board with drag-and-drop and rollback, revenue chart, loading/empty/error states everywhere, responsive + accessibility pass, more tests, nice-to-haves if time allows, README, DEVLOG |

## Accounts to create (by the user, when the step needs them)

- Neon — done
- Render — done
- Auth0 — done
- Netlify — frontend deployment (still to do)

Free plans; check the current terms when signing up.

## Working rules

- Small commits, each one understood before it is made.
- Explain every step before writing code; the user decides.
- Honest `DEVLOG.md` written along the way; AI usage disclosed in the README; `CLAUDE.md` committed.
