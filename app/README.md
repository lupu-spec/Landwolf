# LandWolf application

[LandWolf AI Studio](docs/BRUTAL_STUDIO.md) is an owner-only L91 CRM workspace at `/studio`.
While signed in as the owner, open [LandWolf](https://landwolf.ai/) to
choose **Property Search** or **AI Studio**. **Switch Workspace** opens the
same chooser from the Property Search heading or Studio sidebar. Refreshing
an open workspace stays there. Property-only accounts keep their usual flow.
Use Web for a one-message web or news search. Files and Browser dock beside chat
or pop out separately. Drive browser shares a reviewed page with chat and lets
the owner approve individual actions on a connected tab.

## Local CAD

The Studio owner can choose **CAD** in chat to describe a model, view it
inline and edit it in follow-up messages. The full **Local CAD** editor is
also available from the sidebar or at `/studio/cad`.
Edit OpenSCAD, create dimensioned parts, and export STL or DXF in the browser.
The CAD tools use the bundled CADAM engine and require no model API key.
See [Local CAD](docs/LOCAL_CAD.md) for examples and limits.

## Owner-approved factory runs (v0.21.0 candidate)

CRM can send an approved Software request directly to the paired local runner and
retrieve private status/results. See [FACTORY_CONNECTION.md](docs/FACTORY_CONNECTION.md)
for approval, retries, cancellation, credentials and release requirements.

## Customer workspace (v0.20.0 candidate)

Private multi-service projects, customer updates, owner-reviewed factory briefs and
customer/project/stream cash classification extend PR #49. See
[Customer workspace and data scheme](docs/CUSTOMER_WORKSPACE.md). Not deployed.


## LupuSpec customer portal (v0.19.0 candidate)

LupuSpec, an L91 LLC business, has a separate customer concept-intake portal
at /lupuspec on the existing LandWolf origin. Its four service categories are
Studio, Software, Fabrication and Supply. Requests are recorded in the existing
L91 CRM under a distinct LupuSpec project; they do not grant LandWolf access.
The owner-only Finances board combines the existing LandWolf figures with a
separate LupuSpec manual cash ledger and capability-specific totals.
See [LupuSpec portal](docs/LUPUSPEC_PORTAL.md) for limitations and security.
**This feature branch is not deployed; no automatic production dispatch or
customer payments are enabled for LupuSpec.**


Property Search shares AI Studio’s graphite header, LandWolf wordmark, blue
controls and terrain. In Appearance, choose Dark for Studio’s navy surfaces,
Light for silver, or Auto to follow this device. The choice is saved in this
browser. See [Appearance](docs/APPEARANCE.md). Fresh email/password accounts unlock source-backed
property search, map/list browsing, public-record research, and reproducible deal analysis.
Paid production access uses live Stripe subscriptions at $29/month or $299/year.
The owner, explicit complimentary grants, and accepted eligible investor pilots
bypass payment. Pilots never auto-convert to a subscription. Live activation is
separate from deploying the code: follow [LIVE_BILLING.md](docs/LIVE_BILLING.md).

Production implements trust/usability and scaffolds decision
quality, partner consent and source expansion. See
[PREMIUM_FRAMEWORK.md](docs/PREMIUM_FRAMEWORK.md) for implemented scope, email setup,
quarantine review commands and the separate staging deployment.

## Run locally

Prerequisites: Python 3.12+, Node 24, and uv. From this directory:

```sh
uv sync --frozen --dev
npm ci
npm run build
.venv/bin/python -m landwolf.cli init-db
.venv/bin/python -m landwolf.cli sync
.venv/bin/uvicorn landwolf.main:create_app --factory --host 127.0.0.1 --port 8000
```

Open `http://127.0.0.1:8000` and create a new account. The local SQLite database is
ignored by Git. The source refreshes every six hours while the process runs.
The public health endpoint is `/api/health`. API documentation is disabled.
The application wheel includes the built browser assets.

## Seller and broker sources

The main screen also offers Zillow and Compass Texas land-search pages and
50 state-specific Craigslist sources through linked state/category/source filters.
Automatic imports are disabled pending provider agreements. Open the linked
publisher searches and apply numeric filters there. See
[scope, verification and limitations](docs/COMMERCIAL_SOURCES.md).

## Source coverage

Search accepts all 50 US states, or `US` for the nationwide view. The live adapters
read these official inventories:

| Source | Records supplied |
| --- | --- |
| Arkansas Commissioner of State Lands | Upcoming county tax-delinquent land auctions |
| Texas General Land Office | Public land-sale tracts |
| USDA RD / FSA | Federal foreclosure and REO listings across the 50 states |
| U.S. Treasury | Federal forfeited real-estate auctions across the 50 states |
| IRS | Federal tax-seizure real estate auctions across the 50 states |
| Alaska DNR | State land auctions and direct-sale inventory |
| Michigan DNR | General-public BuyNow parcels marked available |
| Minnesota DOT | Published sealed-bid and over-the-counter surplus properties |

This is **partial inventory coverage**, not every listing in every state or county.
A federal program may have no current records in a state. HUD and GSA are directory
links only. Nationwide pre-foreclosure and tax-lien certificate feeds are not
connected. The owner-only Data coverage page shows a compact source/health/last-updated list.
Select a source to expand refresh history, inventory counts, publisher links and
coverage limits. Green is ≤24 hours since the last successful import, yellow is
>24 to <36 hours, and red is ≥36 hours or no valid successful import. Gray means
directory only. [Source status guide](docs/DATA_SOURCE_VIEW.md) explains the limits.
See [SOURCES.md](docs/SOURCES.md) for the original sources and parsing rules.

Each provider replaces only its own inventory after a complete successful retrieval.
A failure preserves that provider's last snapshot and displays its status. One
provider refreshes at a time; new adapters allow 240 requests per refresh
including one bounded retry for transient failures, 30-second request timeouts,
an 8 MB response limit and a 300-second overall deadline. The original GLO adapter
keeps its stricter 180-second deadline. Inventories are bounded, URLs are explicitly
allowlisted, and redirects are rejected. Refreshes run every six hours.

Search uses database filtering, counting and pagination. Unknown price and acreage
remain null, sort last, and do not pass an applicable numeric filter. Minimum bids,
government bids, tax balances and source appraisals remain distinct. Past auction
dates and bid deadlines are excluded from current search even between refreshes.
Ambiguous published dates are withheld for review. Inactive or expired listings are
excluded from search. Times and cancellations must still be
confirmed at the original source before acting.

Map points appear only when a source supplies validated coordinates. New inventories
without parcel coordinates remain in the list and have no invented map marker.
No owner contact lists or interested-party columns are imported. Title, ownership,
liens, flood risk and current market values are not independently verified.

## Public property research

After signing in, open **Property research** and enter a complete street address
or coordinates. Census geographic lookup, FEMA digital flood mapping, USGS ground
elevation and USDA NRCS soils are connected without API keys. North Carolina OneMap
adds county parcel identifiers, GIS acreage and reported assessment values in NC.
Each card shows coverage, uncertainty, retrieval time and available source dates.
No MLS, paid provider account or usage-based API subscription is enabled.

An address result is an interpolated Census point; it may fall on a road or
neighboring parcel. It never becomes a listing map marker. Reference values do not
prefill a valuation. **Research property** uses a published point or full street-shaped source-address
field for review.
Address handoff is available across the connected feeds, not limited to IRS/USDA.
Otherwise it asks for an address
or verified point; it never geocodes a tract or county as a parcel.
Failures are independent and missing flood data stays unknown. Reports are held in
a bounded memory cache for up to six hours, not saved to accounts or the database.
See [FREE_DATA.md](docs/FREE_DATA.md) for API contracts, limitations and MLS access.

Run actual public API checks explicitly (not part of deterministic fixture CI):

```sh
.venv/bin/python -m landwolf.cli check-research
.venv/bin/python -m landwolf.cli check-research --latitude 35.7804 --longitude -78.6391
```

## Research your decision

Property details now include private decision research. Choose intended use, budget
and requirements; enter known/unresolved costs and optional proceeds or delay
assumptions. LandWolf calculates remaining cost allowance, prioritizes unanswered
questions and retains dated customer evidence. **Record research** persists these
inputs; **Calculate preview** does not. Research can be linked to an existing Hunt.
Hunts have shared research goals, two-property cost comparisons, scoped question
briefs and reasons to reconsider a paused property. Print packets use the browser.

Schema 9 adds research tables without changing billing or existing account data.
There are no new paid providers or model calls. On-open evaluation uses existing
inventory and recorded answers; no new external refresh scheduler is enabled.
See [research decisions release](docs/RESEARCH_DECISIONS_RELEASE.md).

## Deal model

Start with four figures: purchase/bid, expected sale, repairs/improvements and
closing costs. Expand **Advanced** for resale/repair ranges, fees, financing,
holding costs and investment targets. Closing Advanced preserves its values.
The research budget check likewise shows known costs and optional net exit
proceeds first, with uncertainty and stress controls under Advanced.

Resale starts at 95% / 100% / 120% of the published price or entered bid, labeled
as a hypothetical scenario, not market value. Percentages and dollar inputs are
editable; explicit resale overrides are preserved until the user reapplies the range.
Unestimated repair ranges, title/closing costs, lien reserves, holding costs/period,
buyer premiums, selling costs and financing default to zero by owner request.
Zero placeholders require a warning acknowledgment in the UI and trigger warnings
in API results; they are not verified zero costs or statistical estimates. A seeded
10,000-scenario triangular model reports net-profit percentiles, median ROI, loss
probability with a sampling interval, and a scenario score. It does not infer market
value from the seller's asking price. The current feeds lack calibrated local or
broader-area cost estimates; no ChatGPT-generated figures are presented as evidence.

The Saved property feature has been permanently removed: there are no Save
buttons, Saved tab, manual saved records, saved search filters or Saved API routes.
Schema v3 deleted both retired tables and their records as authorized by the owner.
Schema v4 retains that removal and adds trust, source history and recovery storage.
**Research property** still prefills a source address or published coordinates.
Address-only handoffs wait for **Research location**. You can also enter a location
directly in Research; it is not stored in your account. **New research** clears the
current location/report. User-entered points never overwrite source coordinates.
HTML and browser assets revalidate after deployments.
Scenario drafts are kept in bounded page-session memory (up to 50 properties), cleared
on reload/sign-out. **Research property** retains the property context and offers
**Open deal scenario**. **Find similar properties** prefills state, county, sale
category and minimum acreage (rounded down to 0.01 acre), clearing old price/source
filters. It searches equal-or-larger acreage, not a statistically matched cohort.

Maximum bid is the largest cent-rounded bid satisfying the entered sampled loss
limit, minimum median profit, and median ROI. The search reuses the same draws for
every bid. No feasible bid is represented distinctly from zero. Model version and
seed are displayed. See [MODEL.md](docs/MODEL.md) for equations and limitations.

## Security and operation

- Argon2id password hashes; revocable opaque sessions stored as hashes; HttpOnly,
  SameSite=Strict cookies; Secure cookies and HSTS on HTTPS.
- Rolling 365-day sign-in, renewed on returning to the app; no short idle timeout.
  Browser restarts and cache-only clearing retain sign-in. Deleting site cookies,
  private browsing cleanup, logout, password reset or server revocation require
  sign-in again. `LANDWOLF_SESSION_DAYS` accepts 1–400; legacy session-hours and
  idle-minutes settings are retired. Existing unexpired cookies upgrade on return.
- Server-side account ownership, session expiry/revocation, origin checks, CSRF tokens,
  same-origin APIs, body limits, shared database rate limits, and restrictive CSP.
- Secrets and personal records never belong in Git or log messages. Source HTML is
  parsed into validated fields; the browser uses text nodes and allowlisted URLs.
- Billing privileges are checked on the server; the owner is pinned by immutable account ID. One-use email verification and
  password recovery use the configured server mailer. Production Gmail delivery
  through the support mailbox is enabled and verified; staging remains disabled.
  See [setup, verification and rollback](docs/GMAIL_RECOVERY.md).
- Use one application instance/worker for the initial source scheduler. A future
  multi-instance rollout requires a distributed scheduler lease. Configure trusted
  proxy addresses deliberately; never trust arbitrary client forwarding headers.

Schema version 4 uses `lw2_` tables. `init-db` bootstraps v4 or migrates v1/v2/v3
in one transaction. It adds trust/recovery storage and permanently drops `lw2_saved_records` and
`lw2_saved_properties`, including user-entered research addresses/coordinates.
Accounts, sessions, source listings and source status remain. No archive is created.
Repeated runs are idempotent; unknown versions fail before DDL. PostgreSQL advisory
locks / SQLite immediate transactions serialize migration; a failure rolls it back.
The predeploy command runs this migration before serving the new image. Old v1/v2
images are incompatible afterward: use a v4-compatible fix-forward release.
The deleted records cannot be restored through the application. Hosting backups
follow their existing retention policy; this change does not purge whole-database
backups containing unrelated accounts/listings. A brief health transition can occur
during cutover. Production requires a separate PostgreSQL
database and a validated HTTPS origin; it does not auto-create tables during request
startup. On Render, the default is the service's platform-assigned
[`RENDER_EXTERNAL_URL`](https://render.com/docs/environment-variables), available
before startup. A missing or invalid Render URL stops startup. Set
`LANDWOLF_PUBLIC_ORIGIN` explicitly for an attached custom domain or another host;
this override takes precedence and must also pass validation. Optional
`LANDWOLF_ADDITIONAL_ORIGINS` is a JSON array of at most four explicit origins.
Every write must match both a configured origin and that request's Host; one allowed
domain cannot write to another. Cookies are host-only, Secure and SameSite=Strict.
Request headers never select the trusted origins. CI includes a disposable database
restore rehearsal; restoration of a hosted staging/production backup remains a
separate operational gate.

## Deployment and verification

[render.yaml](../render.yaml) describes the current production service and existing
PostgreSQL database. The production source branch is `main`; `staging` is isolated
verification. Docker builds use `app/Dockerfile` with `app/` as their context.
Automatic deployment and Blueprint synchronization remain off. The Blueprint path
is `render.yaml`. Existing platform URLs and database connection identifiers are
preserved for continuity; do not replace resources to rename them.

Retired applications, deployment material and inactive workflows are under
[archive/legacy](../archive/legacy/). Exact old branch tips and unmerged work remain
reachable from the [recovery archive](../archive/README.md). The October 11, 2026 maintenance did not change the then-running v0.13.0
image. Check the release ledger and each service's /api/version for its current
image.

The canonical origin is `https://landwolf.ai`; Render redirects `www.landwolf.ai`
to the apex and provisions HTTPS. The existing `landwolf-free-beta.onrender.com`
address remains available. Set the three explicit origins as shown in the Blueprint
before moving domain bindings. Apex DNS uses Render's `216.24.57.1` A record;
`www` uses a CNAME to `landwolf-free-beta.onrender.com`. Preserve mail and unrelated
DNS records. Verify authoritative/public DNS, HTTPS redirects, health, sign-in,
account continuity, removal of Saved routes/storage and the configured live billing entitlements after cutover. The Blueprint describes the
desired configuration; observed deployment/DNS results are recorded below.

The commands and no-false-verification rule are in [AGENTS.md](AGENTS.md).
See [VERIFICATION.md](docs/VERIFICATION.md) for observed results and outstanding gates.
Fixture tests are isolated from runtime inventory and live checks.

Original branding was supplied by the owner. Land photography and listing facts
come from Texas GLO and Alaska DNR. Interactive basemaps use OpenStreetMap contributors with visible
attribution and normal browser caching; no offline tile harvesting is implemented.


Data coverage is available only to the configured owner account, using the same
authorization as the administrative tools. `/api/sources` and `/api/capabilities`
reject other accounts. Customer searches and Hunts continue to return their
normal results; per-property evidence and source links remain available. Detailed
feed diagnostics are omitted from customer search responses, while generic
freshness warnings remain. No new administrative roles or billing rules are added.

## Romulus and Remus app help

The black and white twin wolf guides are available from **AI Chat with Romulus
and Remus** in the toolbar or their collapsible launcher on every screen, including
sign-in, membership and native property/account dialogs. They match questions to
reviewed, built-in app guidance on the device. This release uses prepared answers,
not a live generative model, and introduces no token charges or external AI calls.
Romulus gives steps; Remus explains practical details. Guided walkthroughs highlight
controls and navigate only on request; users submit forms and confirm actions.
Unknown or ambiguous questions offer topics or the existing support email.
Messages remain in bounded tab memory and clear on sign-out, account changes or
reload. The assistant does not read form values, user lists or private property
records. Existing authorization and billing gates continue to apply.

## Mobile contact editing and login help

**Open contact** scrolls and focuses the selected CRM contact. Use **Edit contact
profile** near the top to correct its details, then **Back to contacts** to return.
On mobile signed-out screens, one floating wolf launcher opens chat; the dock
appears after login. See [CRM operations](docs/L91_LLC_CRM.md).
