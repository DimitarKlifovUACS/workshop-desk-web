# DEVLOG

*AI use: Claude (AI) did the backend upgrade and generated the Angular project on 26 Nov, and from 11 Dec wrote most of the frontend code, tests and README at my request. I made the decisions, did the account setup, tested the app and reported bugs. "I" below means I did it myself.*

**19 Nov 2026** — Wrote the project proposal (Angular frontend for my Car Service API) with AI help and submitted it.

**26 Nov 2026** — Proposal approved after changes (drag-and-drop board is now must-have, real Google login). Backend upgraded: PostgreSQL, Render deploy, JSON errors, new endpoints, Auth0 login. I set up the Neon, Render and Auth0 accounts.

**26 Nov 2026** — Angular 22 project generated, TypeScript strict mode turned on, CLAUDE.md added with the rule that I write the frontend code myself.

**11 Dec 2026** — I chose a dark dashboard design (inspired by Vision UI), installed Angular Material, switched to dark mode and generated a custom palette. Design rules, a dashboard page and the design variables added.

**11 Dec 2026** — App layout (sidebar, top bar, responsive drawer), routes with placeholder pages, the API service with error handling, and the Auth0 "Login with Google" setup. Login is blocked by an Auth0 setting (app not yet allowed to use the API).

**11 Dec 2026** — I allowed the app to use the API in Auth0; Google login now works end to end. Vehicles list (search, paging) with add and delete, plus the reusable PageState, ConfirmDialog and VehicleForm components.

**11 Dec 2026** — Vehicle detail page (/vehicles/:id) and order page (/orders/:id) with work items, parts, totals, the completion rule and the locked state, plus StatusBadge, MoneyTotal and WorkItemCard. 80 tests.

**11 Dec 2026** — I found error messages showing after adding a work item; fixed. Drag-and-drop workshop board with optimistic moves and rollback. 89 tests.

**11 Dec 2026** — Chart.js with the reusable RevenueChart (with a table for accessibility), the revenue page and the dashboard with four stat tiles. 98 tests.

**11 Dec 2026** — I deployed the frontend on Netlify (https://workshop-desk-web.netlify.app) and added the URL to Auth0 and the backend CORS on Render; login works with a second Google account too. README written.

**11 Dec 2026** — I found that login on my iPad looped back to the login page with no error. The login page now shows why a sign-in failed; it said the iPad's clock was wrong (the token check is time-based).

**23 Dec 2026** — I chose the printable order summary as the nice-to-have to add. Built at /orders/:id/print (print or save as PDF). 108 tests.

**23 Dec 2026** — I asked for a light/dark theme toggle. Added in the top bar; it switches the colour variables, updates the chart and is remembered. Contrast checked with axe in both themes. 114 tests.

**23 Dec 2026** — Darker blue and green buttons in the dark theme (white text was too faint) and a cut-off label in the "Add vehicle" window fixed.

**23 Dec 2026** — My professor found a bug at the demo: moving a card twice quickly with both saves failing left it in the middle column. The board now rolls back to the last status the server confirmed and saves moves of a card one after the other. 118 tests.
