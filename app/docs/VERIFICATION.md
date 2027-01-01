# LandWolf verification

## v0.32.1 — Direct Studio entry and signed-in workspace choice

[PR #73](https://github.com/lupu-spec/Landwolf/pull/73) added the chooser
and both switch controls. The v0.32.0 hosted account checks passed. During
public link inspection, the anonymous crawler encountered the hidden
`/studio` link and received the required 303 to the Studio sign-in page.
Both public audits failed on that response. With redirect following disabled,
`.venv/bin/pytest -q -m 'not browser' tests/test_public_pages.py -k test_public_document -x`
reproduced it locally (exit 1).

[PR #74](https://github.com/lupu-spec/Landwolf/pull/74) changes that link in
`web/index.html` to `/?open=studio`, strengthens `tests/test_public_pages.py`
to check the first response and updates version metadata. The existing
server access checks and hosted acceptance script are unchanged. Opening
[LandWolf](https://landwolf.ai/) while signed in as the owner still presents
both workspaces. Guests and expired sessions see the appropriate sign-in form.
See [Studio instructions](BRUTAL_STUDIO.md) and the v0.32.0 entry below for
the full workspace change and regression coverage.

- Staging `676c862aaa9fd1d7acd15a3c6167906207161a85` went live at 2027-01-01 21:08:50 UTC in Render deployment `dep-dcs1b7flot8c738ln0h0`.
- Production `d6454d4d4c7b03a56d0bf131d77a8e7c89447f91` went live at 2027-01-01 21:11:46 UTC in Render deployment `dep-dcs1clu8bjmc739lev0g`.

Both commits have the tested Git tree `2b61171fe94e49bd16a2206854e73447e1bf55e1`.
No migration was required. The v0.32.0 runtime remains schema compatible.

### Candidate checks

All PR checks passed on `1ac8b2724f8daf74b357c482b7473626dc41b10b`.
[Application checks](https://github.com/lupu-spec/Landwolf/actions/runs/53194287620),
[factory checks](https://github.com/lupu-spec/Landwolf/actions/runs/53194287469)
and [legacy tests](https://github.com/lupu-spec/Landwolf/actions/runs/53194287601)
include per-step commands and results. The commands below ran in `app/` unless
specified. Passed means exit 0.

| Command | Result |
| --- | --- |
| `uv sync --frozen --dev`, `npm ci`, `uv lock --check` | Passed |
| `.venv/bin/ruff format --check landwolf tests scripts`, `npm run format:check` | Passed |
| `.venv/bin/ruff check landwolf tests scripts`, `npm run lint`, `.venv/bin/mypy landwolf`, `npm run typecheck` | Passed |
| `npm run test:unit` | Passed, 42 tests |
| `.venv/bin/pytest -q -m 'not browser' tests/test_public_pages.py tests/test_studio.py tests/test_version.py` | Passed, 58 focused tests |
| `.venv/bin/pytest -q -m 'not browser'` | Passed, 811 tests locally and in CI |
| `.venv/bin/python scripts/check_postgres.py`, `.venv/bin/python scripts/check_restore.py` | Passed in CI on disposable PostgreSQL 18 with 49 matching table digests |
| `npm run build` | Passed |
| `.venv/bin/pytest -q -m browser tests/test_landing_browser.py` | Passed, 7 tests including chooser, existing session, draft, logout and expiry |
| `.venv/bin/pytest -q -m browser tests/test_accessibility_browser.py -k 'accessible_journeys and 390'` | Passed, 4 journeys |
| `.venv/bin/pytest -q -x -m browser tests/test_header_css_browser.py`, `.venv/bin/pytest -q -m browser` | Passed in CI, 2 header comparisons and 191 browser tests |
| `.venv/bin/python -m build`, `.venv/bin/python scripts/check_package.py` | Passed |
| `docker build -f /workspace/scratch/landwolf.Dockerfile --secret id=proxy_ca,src="$CODEX_PROXY_CERT" -t landwolf-workspace:0.32.1 /workspace/scratch/0321-git` | Passed from a Git export with temporary CA mount. Render uses the committed Dockerfile |
| `docker run --rm --network=none --read-only --cap-drop=ALL landwolf-workspace:0.32.1 sha256sum landwolf/static/index.html landwolf/static/studio.html landwolf/static/assets/{app.js,studio.js,studio.css,property.css,landing.css}` | Passed. The release JS entry built independently with the Docker frontend settings matched the image |
| `.venv/bin/bandit -r landwolf`, `.venv/bin/pip-audit --local --skip-editable`, `npm audit --audit-level=moderate`, `npm run secrets` | Passed |
| `.venv/bin/python -m landwolf.cli sync` with disposable SQLite | Passed, 8 automated feeds ready |
| `PYTHONPATH=. pytest -q` from `archive/legacy/` | Passed in CI |
| `git diff --check`, `git diff --check origin/main HEAD` before merge, `git diff --cached --check`, `git status --short` from the repository root | Passed |
| `git diff --exit-code --stat origin/main origin/staging`, `git diff --exit-code --stat HEAD origin/main` at the candidate checkout after merge | Passed, same tree |
| `.venv/bin/python /workspace/scratch/check-chooser-321.py staging 676c862aaa9fd1d7acd15a3c6167906207161a85` | Passed |
| `.venv/bin/python scripts/check_public_seo.py --environment staging` | Passed on unchanged rerun, 60 browser measurements |
| `.venv/bin/python /workspace/scratch/check-chooser-321.py production d6454d4d4c7b03a56d0bf131d77a8e7c89447f91` | Passed after rollout completed |

Both sites served the expected version, commit, environment, health, payment
mode, home page and five JS and CSS files. Both chooser links returned HTTP
200 without following redirects. Signed-out requests to Studio and its CAD
editor redirected to sign-in. The protected worker rejected anonymous access.
Chromium verified guest login options at 390 and 1440 pixels. Production www
redirected to the apex. Initial Render application logs showed no warnings
or errors. The release table is updated after both deployments so that the
hosted checks on these documentation commits use the observed runtimes.

**Resolved failures.** The first staging link audit passed all link checks,
then exited 1 on a 2.36-second load of the accessibility page. The full rerun
passed without changing the two-second limit. That page took 0.34 seconds
and the slowest measurement was 0.89 seconds. The first production probe
saw the preceding version during rollout (exit 1). A fresh request verified
the new commit and all assets. Git network operations initially exited 128
in isolation and succeeded with network access.

**Not run.** No production owner session, physical phone, manual screen-reader
session or live purchase was used. Authenticated switching used the local
owner fixture. Hosted checks use ordinary disposable accounts. The CI
browsers used standard Playwright dependencies. Local Playwright ran with
the preinstalled libraries and host detection disabled.

## v0.32.0 — Keep the session and choose a workspace

[PR #73](https://github.com/lupu-spec/Landwolf/pull/73) changes the signed-in
owner experience at [LandWolf](https://landwolf.ai/). The chooser uses the
existing session response and two fixed destinations, `/?open=property` and
`/studio`. It does not load listings or ask for a password. Refreshing either
workspace keeps its destination. Guests and property-only accounts keep the
existing flow. The server still checks Studio access on every protected route.
See the [Studio guide](BRUTAL_STUDIO.md) for how to keep local work open.

The change covers `web/app.ts`, `web/landing.ts`, `web/index.html`,
`web/assets/landing.css`, `web/assets/property.css`, `web/studio.*`,
browser and accessibility tests, usage documentation and the five version
files. No schema, account, entitlement, session duration, dependency or payment
changes. The previous image remains compatible with schema 18.

### Deployment and checks

- Staging `5ae9a445e6aca16acffdf0257272f47271c57f61` went live at 2027-01-01 20:10:36 UTC in Render deployment `dep-dcs0fu0473hc73fl05k0`.
- Production `98f3bce48ba340e4c77491f48291a053d0d49a31` went live at 2027-01-01 20:15:33 UTC in Render deployment `dep-dcs0i87lk1mc73bg7ru0`.

Both runtime commits match the tested tree `82e6b275502dec39daa9ceb51f47bf6d0527e3ed`
at PR head `284817f286856df31f13a3b83f9d3b9da57d9d1b`. Render showed both databases
available with recent backup markers and successful WAL archival. The restore
rehearsal ran against the disposable CI database only.

Local commands ran in `app/` unless noted. Each Passed command exited 0.
The [application workflow](https://github.com/lupu-spec/Landwolf/actions/runs/53186698044)
records the complete commands and browser artifacts, including focused journeys.
The [factory](https://github.com/lupu-spec/Landwolf/actions/runs/53186698012)
and [legacy](https://github.com/lupu-spec/Landwolf/actions/runs/53186698026)
workflows ran against the same revision.

| Command | Result |
| --- | --- |
| `uv sync --frozen --dev`, `npm ci`, `uv lock --check` | Passed with registry access |
| `node_modules/.bin/prettier --write web/{index.html,app.ts,landing.ts,studio.html,studio.ts,studio.css,assets/landing.css,assets/property.css}`, `.venv/bin/ruff format tests/test_landing_browser.py tests/test_accessibility_browser.py` | Passed |
| `.venv/bin/ruff format --check landwolf tests scripts`, `npm run format:check` | Passed |
| `.venv/bin/ruff check landwolf tests scripts`, `npm run lint`, `.venv/bin/mypy landwolf`, `npm run typecheck` | Passed |
| `npm run test:unit`, `.venv/bin/pytest -q -m 'not browser'` | Passed, 42 frontend and 811 backend |
| `.venv/bin/python scripts/check_postgres.py`, `.venv/bin/python scripts/check_restore.py` | Passed on disposable PostgreSQL 18 in CI, matching data across 49 tables |
| `npm run build` | Passed |
| `.venv/bin/pytest -q -m browser tests/test_landing_browser.py -k owner_chooses`, `.venv/bin/pytest -q -m browser tests/test_landing_browser.py` | Passed after setup fix, 2 focused and 7 total |
| `.venv/bin/pytest -q -m browser tests/test_accessibility_browser.py -k 'accessible_journeys and 390'` | Passed after link label fix, 4 journeys covering both engines and themes |
| `.venv/bin/pytest -q -m browser tests/test_landing_browser.py tests/test_studio_browser.py tests/test_cad_browser.py tests/test_trust_browser.py` | Passed, 28 tests |
| `.venv/bin/pytest -q -x -m browser tests/test_header_css_browser.py`, `.venv/bin/pytest -q -m browser` | Passed in CI, 2 header checks and 191 browser tests |
| `.venv/bin/python -m build`, `.venv/bin/python scripts/check_package.py` | Passed |
| `docker build -f /workspace/scratch/landwolf.Dockerfile --secret id=proxy_ca,src="$CODEX_PROXY_CERT" -t landwolf-workspace:0.32.0 .` | Passed locally with a temporary CA mount for dependency downloads. Render uses the committed Dockerfile |
| `.venv/bin/bandit -r landwolf`, `.venv/bin/pip-audit --local --skip-editable`, `npm audit --audit-level=moderate`, `npm run secrets` | Passed |
| `.venv/bin/python -m landwolf.cli sync` with disposable SQLite | Passed, 8 automated feeds ready |
| `PYTHONPATH=. .venv/bin/pytest -q` from `archive/legacy/` | Passed, 53 tests |
| `git diff --check`, `git diff --check origin/main HEAD` before merge, `git diff --cached --check`, `git status --short` from root | Passed |
| `git diff --exit-code --stat origin/main origin/staging`, `git diff --exit-code --stat HEAD origin/main` at candidate checkout after merge | Passed, same Git tree |
| `.venv/bin/python /workspace/scratch/check-chooser.py staging 5ae9a445e6aca16acffdf0257272f47271c57f61` | Passed against the release build |
| `.venv/bin/python /workspace/scratch/check-chooser.py production 98f3bce48ba340e4c77491f48291a053d0d49a31` | Passed against the release build |

The same script passed with `--baseline` for staging
`b7b568901e76944252e3aa197c9496852c7e082b` and production
`e603613a142eeeead9b0cfe7cbb74eee2da73813`. After promotion, HTTPS checks confirmed
the environment, version, commit, health, billing mode, anonymous session,
Studio and CAD access controls, worker policy and production www redirect.
The public home HTML matched with the environment's trial flag applied.
The five public JS and CSS files matched the Docker build byte for byte.
Chromium at 390 and 1440 pixels verified the guest landing page, workspace
selection and Studio sign-in route. The first Render application log samples
showed no warnings or errors after deployment.

### Regression coverage and limitations

Desktop Chromium and phone-width WebKit tests used a disposable local owner.
They checked a fresh sign-in, a return to the landing page without search
requests, both switch controls, keyboard activation, refresh, draft preservation,
opening another tab, leaving Studio, the CRM link, invalid destinations and
sign-out. They confirmed an unchanged session and no login or logout calls
during switching. Additional tests covered billing return, expired sessions,
an unreachable session endpoint and non-owner access. The accessibility
suite includes the signed-in chooser in light and dark mode.

**Resolved failures.** The first landing test run exited 1 when the test filled
a draft before Studio had initialized. It now waits for Studio readiness and
verifies the draft before switching. The first phone accessibility run exited
1 because link names omitted parts of their visible text. Both links now use
their full text. The focused reruns and full CI suite passed. Package and Git
network attempts initially failed in isolation (exits 2 and 128). Retries
with registry and GitHub access succeeded.

The first staging comparison exited 1 on a 45-byte difference in `app.js`.
The Docker frontend stage omits the development `tsconfig.json`. Rebuilding
the esbuild entry point with `tsconfigRaw: {}` reproduced the exact Docker
file. `cmp` confirmed the staging download and Docker bundle match. All seven
landing tests passed again with that bundle. Its SHA-256 is
`500e5b336033b2bdd63d1a0d4b68ef23c795ee80bd2c8f0426082abb113bac93`.

Some files in the local checkout had private permissions. Initial container
checksums for copied HTML and CSS failed with exit 1. A clean Git export
with the tracked permissions built successfully using the same Docker build
command with context `/workspace/scratch/032-git` and tag
`landwolf-workspace:0.32.0-git`. A local capacity error interrupted the first
checksum run (exit 125). After clearing the temporary build cache,
`docker run --rm --network=none --read-only --cap-drop=ALL landwolf-workspace:0.32.0-git sha256sum landwolf/static/index.html landwolf/static/studio.html landwolf/static/assets/{app.js,studio.js,studio.css,property.css,landing.css}`
passed. Render used the repository Dockerfile. Release checks on the
documentation commits use the updated runtime identities in the release
table. The earlier version pushes still contained the previous table.

**Not run.** No owner credentials were used on the hosted sites. Physical
phones and manual screen-reader testing were not exercised. Local Playwright
used installed browser libraries with host detection disabled. CI used its
standard browser setup. The local and hosted fixture checks do not exercise
live billing transactions.

## v0.31.0 — Local 3D models in Studio chat

[PR #72](https://github.com/lupu-spec/Landwolf/pull/72) adds the **CAD**
composer mode, `/cad`, local prompt recognition and inline 3D replies.
[Instructions and limits](LOCAL_CAD.md) explain the ten supported shapes,
units, follow-up edits and optional browser model. The local parser lives in
`web/cad-description.ts`. The interactive reply and downloads live in
`web/studio-cad.ts` and `web/studio.*`. Studio now starts with a bundled
model list. The existing protected worker can run inside Studio.
`landwolf/studio.py`, `landwolf/main.py`, the build, package checks, tests,
docs and version files changed. No dependency, CADAM source, database or
billing changes. The v0.30.0 image remains schema compatible.

### Example and offline checks

The [phone-width screenshot](cad-chat/chat-cad-webkit-390.png) shows the
engraved DAN block in the reply. Download the exported [STL](cad-chat/DAN.stl)
or [editable SCAD](cad-chat/DAN.scad). The block is 12 inches long, 4 inches
high and 2 inches thick. The front engraving is ⅛ inch deep. Studio reports
the mesh bounds in X, Y, Z order as 304.8 × 50.8 × 101.6 mm.

The browser tests signed in as a local fixture owner. The first model fetched
only the worker from LandWolf. With the browser offline, the tests resized the
block, saved both formats, created a drilled plate, restored the first block,
changed its lettering, stacked two solids and rejected an invalid bore. After
reconnection, the connected chat request and handoff excluded CAD turns.
A separate Chromium run exported all ten shapes offline after loading the
worker. Each mesh had positive volume and exactly two triangles per edge.
The sphere fit within 0.09 mm of its nominal diameter due to tessellation.
All other dimensions checked were within 0.01 mm.

### Deployment and checks

- Staging `b7b568901e76944252e3aa197c9496852c7e082b` went live at 2027-01-01 04:22:28 UTC in Render deployment `dep-dcrijgajnfac738tefm0`.
- Production `e603613a142eeeead9b0cfe7cbb74eee2da73813` went live at 2027-01-01 04:24:28 UTC in Render deployment `dep-dcrikgks728c73cqkgi0`.

The staging and production trees match PR head `b2351efa656814547c498e98055a9002995ecfec`
at tree `e70d55c6a73d4483b0393daeb1d55cd3b3e851aa`. Both databases were available with
recent backup markers and successful WAL archival. No live restore was run.

The [application run](https://github.com/lupu-spec/Landwolf/actions/runs/53083280032)
also records each focused browser journey and both header comparisons.
[Factory](https://github.com/lupu-spec/Landwolf/actions/runs/53083280025)
and [legacy](https://github.com/lupu-spec/Landwolf/actions/runs/53083280033)
passed on this candidate. Commands ran from `app/` unless noted.
Each Passed command exited 0.

| Command | Result |
| --- | --- |
| `uv sync --frozen --dev`, `npm ci`, `uv lock --check` | Passed |
| `node_modules/.bin/prettier --write web/studio.{ts,css,html} web/cad-description.ts web/studio-cad.ts tests/cad-description.test.mjs`, `.venv/bin/ruff format landwolf/main.py landwolf/studio.py tests/test_studio.py tests/test_cad_browser.py` | Passed |
| `.venv/bin/ruff format --check landwolf tests scripts`, `npm run format:check` | Passed |
| `.venv/bin/ruff check landwolf tests scripts`, `npm run lint`, `.venv/bin/mypy landwolf`, `npm run typecheck` | Passed |
| `node tests/cad-description.test.mjs`, `npm run test:unit` | Passed, 9 CAD tests in the 42-test suite |
| `.venv/bin/pytest -q -m 'not browser' tests/test_version.py tests/test_studio.py`, `.venv/bin/pytest -q -m 'not browser'` | Passed, 33 focused and 811 full |
| `.venv/bin/python scripts/check_postgres.py`, `.venv/bin/python scripts/check_restore.py` | Passed on disposable PostgreSQL 18 in CI, matching row digests in 49 tables |
| `npm run build` | Passed including a clean install |
| `.venv/bin/pytest -q -m browser tests/test_cad_browser.py -k chat` | Passed, desktop Chromium and phone-width WebKit |
| `.venv/bin/pytest -q -m browser tests/test_cad_browser.py tests/test_studio_browser.py tests/test_studio_drive_browser.py tests/test_landing_browser.py` | Passed, 16 tests |
| `PYTHONPATH=tests .venv/bin/python -m pytest -q -s /workspace/scratch/test_cad_mesh.py` | Passed, independent local check of 10 exported shapes |
| `.venv/bin/pytest -q -x -m browser tests/test_header_css_browser.py`, `.venv/bin/pytest -q -m browser` | Passed in CI, 2 header comparisons and 188 full browser tests |
| `.venv/bin/python -m build`, `.venv/bin/python scripts/check_package.py` | Passed |
| `docker build -f /workspace/scratch/landwolf.Dockerfile --secret id=proxy_ca,src="$CODEX_PROXY_CERT" -t landwolf-local-cad:0.31.0 .` | Passed on the local Docker socket with the workspace CA temporarily mounted for package downloads. Render used the committed Dockerfile |
| `.venv/bin/bandit -r landwolf`, `.venv/bin/pip-audit --local --skip-editable`, `npm audit --audit-level=moderate`, `npm run secrets` | Passed |
| `.venv/bin/python -m landwolf.cli sync` with disposable SQLite | Passed, 8 automated feeds ready |
| `PYTHONPATH=. .venv/bin/pytest -q` from `archive/legacy/` | Passed, 53 tests |
| `git diff --check`, `git diff --check origin/main HEAD` before merge, `git diff --cached --check`, `git status --short` from root | Passed |
| `git diff --exit-code --stat origin/main origin/staging`, `git diff --exit-code --stat HEAD origin/main` from the candidate checkout after merge | Passed, identical Git trees |
| `.venv/bin/python /workspace/scratch/check-chat-cad.py staging b7b568901e76944252e3aa197c9496852c7e082b` | Passed |
| `.venv/bin/python /workspace/scratch/check-chat-cad.py production e603613a142eeeead9b0cfe7cbb74eee2da73813` | Passed |

The same script passed with `--baseline` for staging
`e16ef9b0b9e1d35ceb5553be7f8d9be9146382a2` and production
`28194774864ee9d7dde74e1094e13ae96193faeb` before promotion.
The live checks compared version, commit, environment, payment mode, health,
signed-out session and access to Studio, the CAD page and protected worker.
Both sites served Studio and CAD JavaScript, CSS and license notices identical
to the tested build. Chromium switched sign-in choices at 390 and 1440 pixels.
The production www redirect passed. Neither service reported warnings or
errors in the sampled application logs immediately after rollout.

**Resolved issues.** Sandboxed Git network commands initially failed with
exit 128. The network-enabled retries succeeded. Local Playwright used the
installed browser libraries with host detection disabled. The full CI
browser run used Playwright's standard dependency installation. Dependency
deprecation warnings did not fail tests. Version pushes initially reference
the previous deployment in the release table. The subsequent documentation
commits record the two observed runtimes for the hosted checks.

**Not run.** No owner credentials were used on either hosted site. Physical
phones, a real installed browser language model and physical fabrication
were not tested. Tests used a substitute for the browser model interface.
CAD generation and exports require no hosted model. The user still needs
a signed-in Studio session and an initial engine load from LandWolf.
Save designs before reloading the tab.

## v0.30.0 — Local CAD inside Studio

[PR #71](https://github.com/lupu-spec/Landwolf/pull/71) now opens CAD in
the owner Studio tab. Returning to chat keeps the model and the chat draft
in memory. The separate CAD URL remains available. The Studio document
cannot be framed. Only same-origin pages can frame the CAD editor, and
the engine still blocks outgoing connections. No database, account or
billing changes. The v0.29.1 image is schema compatible.

The original three PR checks passed on `bb473e7`. The release version and
in-Studio change passed a new full run. The first local Ruff check
reported one long policy line (exit 1), fixed by wrapping the string.
The sandbox stalled during API tests (exit 143). The focused version and
Studio tests passed with loopback available. The initial embedded editor
test timed out on a WebKit STL download (exit 1). The same-origin Studio
document now creates the download link. The WebKit rerun passed with
offline downloads. See [Local CAD](LOCAL_CAD.md) for usage.

### Deployment and checks

- Staging `e16ef9b0b9e1d35ceb5553be7f8d9be9146382a2` went live at 2027-01-01 01:59:50 UTC in Render deployment `dep-dcrggkt9el5s73947070`.
- Production `28194774864ee9d7dde74e1094e13ae96193faeb` went live at 2027-01-01 02:02:24 UTC in Render deployment `dep-dcrghiss728c73cidk90`.

Both runtime commits share tree `4d9659bcd43f651c2c181d4e5f20a6c009c9556e`
with PR head `0cdc8a7953614048232b043f4616dc68007c291a`. The CADAM subtree is
unchanged from the initial import. Local and hosted tests exercised the Studio
sidebar, the DAN engraving, model and chat restoration, local downloads and
owner checks using fixtures. The server and browser changes are in
`landwolf/main.py`, `landwolf/studio.py`, `web/studio.*` and `web/cad*`.
The runtime version, Python and npm project metadata and lockfiles moved to
0.30.0 together. No database migration was added.

The application checks on [the final candidate](https://github.com/lupu-spec/Landwolf/actions/runs/53067644803)
passed, including the full browser suite and independent visual checks.
[Factory](https://github.com/lupu-spec/Landwolf/actions/runs/53067644900)
and [legacy](https://github.com/lupu-spec/Landwolf/actions/runs/53067644826)
passed on that same revision. The table lists results for the release revision,
with exit 0 for each passed command. Paths are relative to `app/` unless noted.

| Command | Result |
| --- | --- |
| `uv lock --check`, `uv sync --frozen --dev`, `npm ci` | Passed |
| `.venv/bin/ruff format --check landwolf tests scripts`, `npm run format:check` | Passed |
| `.venv/bin/ruff check landwolf tests scripts`, `npm run lint` | Passed |
| `.venv/bin/mypy landwolf`, `npm run typecheck` | Passed |
| `npm run test:unit` | Passed, 33 tests |
| `.venv/bin/pytest -q -m 'not browser' tests/test_version.py tests/test_studio.py` | Passed, 32 tests |
| `.venv/bin/pytest -q -m 'not browser'` | Passed locally and in CI, 810 tests each |
| `.venv/bin/python scripts/check_postgres.py`, `.venv/bin/python scripts/check_restore.py` | Passed in CI with PostgreSQL 18 and matching row digests across 49 tables |
| `npm run build` | Passed, also after fresh install |
| `.venv/bin/pytest -q -m browser tests/test_cad_browser.py -k webkit` | Passed after download fix |
| `.venv/bin/pytest -q -m browser tests/test_cad_browser.py` | Passed on desktop Chromium and phone-width WebKit |
| `.venv/bin/pytest -q -m browser tests/test_cad_browser.py tests/test_landing_browser.py` | Passed, 6 tests after clean install |
| `.venv/bin/pytest -q -m browser tests/test_studio_browser.py tests/test_studio_drive_browser.py` | Passed, 8 tests |
| `.venv/bin/pytest -q -m browser` | Passed in CI, 186 tests. See application run for individual early journeys and header comparison |
| `.venv/bin/python -m build`, `.venv/bin/python scripts/check_package.py` | Passed |
| `docker build -f /workspace/scratch/landwolf.Dockerfile --secret id=proxy_ca,src="$CODEX_PROXY_CERT" -t landwolf-local-cad:0.30.0 .` | Passed locally with a temporary CA mount for npm and pip. Render used the committed Dockerfile |
| `.venv/bin/bandit -r landwolf`, `.venv/bin/pip-audit --local --skip-editable`, `npm audit --audit-level=moderate`, `npm run secrets` | Passed |
| `.venv/bin/python -m landwolf.cli sync` with disposable SQLite | Passed, 8 automated sources ready |
| `PYTHONPATH=. pytest -q` from `archive/legacy/` | Passed in CI, 53 tests |
| `git diff --check`, `git status --short`, `git diff --check origin/main HEAD -- . ':!app/vendor/cadam'` before merge, from root | Passed. The imported upstream whitespace described below is unchanged |
| `git diff --exit-code --stat origin/main origin/staging`, `git diff --exit-code --stat HEAD origin/main` at candidate checkout after merge | Passed, identical Git trees |
| `.venv/bin/python /workspace/scratch/check-cad-hosted.py staging e16ef9b0b9e1d35ceb5553be7f8d9be9146382a2` | Passed |
| `.venv/bin/python /workspace/scratch/check-cad-hosted.py production 28194774864ee9d7dde74e1094e13ae96193faeb` | Passed |

Before rollout the same external, read-only script passed with `--baseline`
for staging `d5456c7249ba42c7be0e978d0836cac797b88ee5` and production
`0e1a4dc65c7e5a3a2cc50a12fd0e4159b68d95ae`. Render showed both databases
available and recent archived backup markers and successful WAL uploads.
The restore rehearsal used a disposable CI database. No live restore was made.

On each live site the script checked version, commit, environment, database
health, expected payment mode, redirects, signed-out CAD and worker protection,
response policies and the bytes of Studio JS/CSS, CAD JS/CSS and notices.
It verified the Studio sign-in choice and switching workspaces at 390 and 1440
pixels in Chromium, and the production www redirect. The sampled Render app
logs from rollout through 02:02:43 UTC had no warnings or errors. No live
owner credentials, paid model calls or purchase were used.

The version-file push workflows start before the ledger identifies the new
runtime. Those runs read the prior release rows. The documentation-only
ledger updates trigger separate live checks against the observed commits.
They do not trigger Render deployments.

## Initial Local CAD integration — [PR #71](https://github.com/lupu-spec/Landwolf/pull/71)

The application change is `5fe69c6` after source import `e396233`. See
[Local CAD](LOCAL_CAD.md) for scope, limits and how to run it. This records the original pre-release checks before the owner requested
the in-Studio release and deployment documented above.

### Source and behavior

- `vendor/cadam` matches all 391 tracked files at Adam-CAD/CADAM
  `b85f10fafecd52d90a1bc34e4658b6c220a68c0b`. From the LandWolf root,
  `git rev-parse HEAD:app/vendor/cadam` and the upstream checkout's
  `git rev-parse 'origin/master^{tree}'` both returned
  `742c24a57667a71c47d1d9dc5cd4ce53a3119a8e` (exit 0). A separate archive
  comparison checked every one of these source files byte for byte in the
  built sdist and confirmed the wheel does not include the Supabase tree.
- `landwolf/studio.py` and `landwolf/main.py` enforce owner access and a
  dedicated security policy for CAD and its engine. `web/studio.*` links to
  the isolated editor in `web/cad*`. The engine compiles in a browser worker
  with local libraries, no outgoing connections and a 30-second budget.
- `scripts/build.mjs`, package manifests and lockfile, Dockerfile, notices and
  package checks cover the separate CAD bundle. No upstream server, migrations,
  credentials, telemetry, payment integration or model calls are needed by CAD.

### Passed locally

All commands in this table exited 0. Run from `app/` except where indicated.
The test environment used Node 24, Python 3.12 and workspace-local dependency
caches. Browser checks used locked Chromium and WebKit with local shared
libraries. The host package detector could not see locally installed libGLES,
so the browsers were launched with `PLAYWRIGHT_SKIP_VALIDATE_HOST_REQUIREMENTS=1`
after checking that library directly. Both browsers launched and rendered.

| Command | Evidence |
| --- | --- |
| `uv sync --frozen --dev`, `uv lock --check`, `npm ci` | Locked dependencies installed, including the same Three.js and types versions as CADAM |
| `.venv/bin/playwright install chromium webkit` | Browser downloads completed |
| `.venv/bin/ruff format --check landwolf tests scripts`, `npm run format:check` | Formatting |
| `.venv/bin/ruff check landwolf tests scripts`, `npm run lint` | Lint |
| `.venv/bin/mypy landwolf`, `npm run typecheck` | Both type checks |
| `npm run test:unit` | 13 tests, including quick parts and literal edits |
| `.venv/bin/pytest -q -m 'not browser' tests/test_studio.py` | 25 tests, including anonymous and non-owner access |
| `.venv/bin/pytest -q tests/test_account_profile.py::test_suspended_account_cannot_use_profile_or_signed_in_reset` | Previously interrupted fixture passed on rerun |
| `.venv/bin/python scripts/check_postgres.py` | Disposable PostgreSQL 18 `landwolf_ci` on loopback |
| `npm run build` | App and CAD assets built |
| `.venv/bin/pytest -q -m browser tests/test_cad_browser.py` | Both Chromium desktop and WebKit mobile passed through owner login, Studio, offline edits, SCAD/STL/DXF downloads, invalid input, local file and BOSL2 import |
| `.venv/bin/pytest -q -m browser tests/test_studio_browser.py` | All 7 existing Studio journeys |
| `.venv/bin/python -m build`, `.venv/bin/python scripts/check_package.py` | Source distribution and wheel |
| `docker build -f /workspace/scratch/landwolf.Dockerfile --secret id=proxy_ca,src="$CODEX_PROXY_CERT" -t landwolf-local-cad:check .` | Local Docker build using a temporary Dockerfile with the workspace CA mounted only for npm and pip |
| `.venv/bin/bandit -r landwolf`, `.venv/bin/pip-audit --local --skip-editable`, `npm audit --audit-level=moderate`, `npm run secrets` | No findings in the checked app. Upstream CADAM's independent package environment is not installed or executed |
| `PYTHONPATH=. .venv/bin/pytest -q` from `archive/legacy/` | 53 tests in a separate environment |
| `git diff --check`, `git status --short` from root | Clean working tree after the implementation commit |

### Failed attempts and limits

- `.venv/bin/pytest -q -m 'not browser'` stalled in the sandbox (terminated,
  exit 143). With local sockets available, 809 passed and one fixture failed
  (exit 1). The first asset build ran during that test and created the static
  directory before writing index.html. The affected test passed separately
  with the completed build. The full local run did not exit cleanly.
- Initial CAD browser checks failed (exit 1). Chromium recorded the local
  SVG object URL, and WebKit's simulated offline mode blocked reading a file
  even on a blank test page. The drawing now uses an image data URL. Offline
  edits and downloads run in both engines. Only the WebKit file-import step
  uses explicit request blocking and zero-request assertions instead of
  simulated offline mode. Both browser tests then passed.
- The sandbox initially blocked package downloads, audit calls and local
  sockets. Retried in the permitted execution context. The database guard
  also rejected an invocation without a test URL (exit 1). Explicit isolated
  database checks passed. The stock `docker build -t landwolf-local-cad:check .`
  failed on the workspace TLS proxy (exit 1). The temporary CA mount resolved it.
- `git diff --check origin/main..HEAD` reports existing whitespace in the
  upstream snapshot (exit 2). This is intentionally preserved to keep the
  source identical. Checking the integration commit separately passed.
- **Not run locally** — full `.venv/bin/pytest -q -m browser` and
  `.venv/bin/python scripts/check_restore.py`. The latter explicitly requires
  the GitHub Actions service container. The PR workflow runs these checks.
  Require successful hosted CI before merge. No live customer, listing,
  AI provider, Stripe or deployment checks were performed.

## v0.29.1 — AI Studio panes and browser control

[PR #63](https://github.com/lupu-spec/Landwolf/pull/63) adds independent Files
and Browser windows to the owner-only [AI Studio](https://landwolf.ai/studio).
The candidate `1e7949bf16cd44ce35a8f215a817cc20ae61ed8c` and both
deployments share Git tree `c1b37ff16205442e997c7b9dc9e36f32e913b031`.

- Staging `d5456c7249ba42c7be0e978d0836cac797b88ee5` went live at 2026-12-31 06:20:15 UTC in Render deployment `dep-dcqv7o7b9u1s73bc0amg`.
- Production `e14d664a6dcaa3edae326a11ccc1c3ce6eab9aae` went live at 2026-12-31 06:22:04 UTC in Render deployment `dep-dcqv8krrjlhs739kka3g`.

### Files and boundaries

- `web/studio.html`, `web/studio.css`, `web/studio.ts`, `web/studio-pane.ts`,
  `web/studio-documents.ts` and `web/studio-markdown.ts` let the owner move
  the same controls between the dock and two optional pop-outs, reuse files
  and replies and open cited sources. The preview button includes file size.
  `web/studio-terrain.ts` schedules redraws on the next animation frame.
- `web/studio-browser.ts` and `web/studio-drive.ts` handle reviewed context,
  search and action proposals. Browser data moves into a local attachment.
  Selecting **Approve and continue** can send one more model request. The tab,
  original request and current conversation must still match. Each further
  action requires another approval.
- `web/companion/` contains the manifest, popup HTML, CSS and script,
  isolated Studio bridge and worker. A toolbar action pairs a single site
  and a single production Studio tab for up to 30 minutes. The worker checks
  the site origin and control before acting. It has no cookie permission.
  Use the manual workflow for protected pages. Filters for sensitive actions
  are heuristic. Review every proposal. A click can have side effects.
- `landwolf/main.py` permits HTTPS frames on Studio. Only user-opened sites
  are framed, with a script-only sandbox and no referrer. Other routes retain
  their policies. `landwolf/studio.py`, `landwolf/studio_requests.py` and
  `landwolf/studio_search.py` enforce the owner check, CSRF and limits on
  pane search, validate reviewed sources and provide instructions for the
  model. No server browser, stored website login or remote code execution.
- `scripts/build.mjs`, `scripts/check_package.py`, `MANIFEST.in`,
  `eslint.config.js` and `package.json` build and check the helpers.
  `landwolf/version.py`, `pyproject.toml`, `uv.lock`, `package.json` and
  `package-lock.json` carry the release version. No dependency changes.
  `README.md` and [Studio instructions](BRUTAL_STUDIO.md) cover setup.
  `tests/test_studio.py`, `tests/test_studio_browser.py` and
  `tests/test_studio_drive_browser.py` cover boundaries, manual sharing,
  both windows, stale responses and one-step approvals.

### Verification

[Application checks](https://github.com/lupu-spec/Landwolf/actions/runs/52909527498)
ran the full browser suite and restore test.
[Legacy](https://github.com/lupu-spec/Landwolf/actions/runs/52909527524) and
[factory checks](https://github.com/lupu-spec/Landwolf/actions/runs/52909527481)
also passed. GitHub and local tests ran against the candidate. Passed means
exit 0. Paths start in app/ unless stated. The focused browser command used
Playwright Python v1.62.0-noble. PostgreSQL 18 ran in a disposable container.
Local validation scripts live outside the product checkout.

| Command | Result |
| --- | --- |
| `uv lock --check` | Passed |
| `uv sync --frozen --dev` | Passed |
| `npm ci` | Passed |
| `.venv/bin/ruff format --check landwolf tests scripts` | Passed |
| `npm run format:check` | Passed |
| `.venv/bin/ruff check landwolf tests scripts` | Passed |
| `npm run lint` | Passed |
| `.venv/bin/mypy landwolf` | Passed |
| `npm run typecheck` | Passed |
| `npm run test:unit` | Passed |
| `.venv/bin/pytest -q tests/test_studio.py` | Passed |
| `.venv/bin/pytest -q -m 'not browser'` | Passed |
| `.venv/bin/python scripts/check_postgres.py` | Passed |
| `npm run build` | Passed |
| `.venv/bin/pytest -q -m browser tests/test_studio_browser.py tests/test_studio_drive_browser.py tests/test_landing_browser.py` | Passed |
| `.venv/bin/python -m build` | Passed |
| `.venv/bin/python scripts/check_package.py` | Passed |
| `.venv/bin/bandit -r landwolf` | Passed |
| `.venv/bin/pip-audit --local --skip-editable` | Passed |
| `npm audit --audit-level=moderate` | Passed |
| `npm run secrets` | Passed |
| `git diff --check` | Passed |
| `git status --short` | Passed |
| `.venv/bin/python scripts/check_restore.py` in CI | Passed, exact row digests across 49 tables |
| `.venv/bin/pytest -q -m browser` in CI | Passed, 184 tests |
| `.venv/bin/pytest -q --tb=short tests/test_studio.py` | Passed, 22 cases |
| `.venv/bin/pytest -q --tb=short tests/test_studio_browser.py -k panes` | Passed, desktop Chromium and phone WebKit |
| `.venv/bin/pytest -q --tb=short tests/test_studio_drive_browser.py` | Passed |
| `PYTHONPATH=. .venv/bin/pytest -q` in archive/legacy | Passed, 53 tests |
| `.venv/bin/python -m landwolf.cli sync` with disposable SQLite | Passed, 8 automated sources ready |
| `npm ci --no-fund` and `npm run build` with Dockerfile frontend inputs | Passed |
| `unzip -t` for landwolf-browser.zip and landwolf-safari-source.zip | Passed |
| `.venv/bin/ruff format landwolf/studio*.py scripts/check_package.py tests/test_studio*.py` | Passed |
| `node_modules/.bin/prettier --write web/studio*.ts web/studio.css web/companion/* scripts/build.mjs package.json eslint.config.js` | Passed |
| `PYTHONPATH=.:tests .venv/bin/python ../../../parcel-demo.py` | Initially failed, then passed after adding literal spacing between name and size |
| `PYTHONPATH=.:tests .venv/bin/python -u ../../qa.py` | Passed after correcting the resize control and pop-out styles |
| `PYTHONPATH=. .venv/bin/python -u ../../companion.py` | Failed to obtain activeTab from an ordinary test page. Replaced by an actual toolbar test |
| `FIXTURE_HOST=1 PYTHONPATH=. .venv/bin/python -u ../../companion.py` | Passed after excluding sensitive button text |
| `FIXTURE_HOST=1 PYTHONPATH=.:tests .venv/bin/python ../../continue-test.py` | Passed with a temporary test-host permission |
| `.venv/bin/python -u /proof/native.py` in network-disabled Chromium/Xvfb | Passed with the unmodified ZIP and real toolbar permission |
| `PYTHONPATH=.:tests .venv/bin/python ../../../live-search.py` | Failed on the News feed. Web returned six usable links on each run |
| `git diff --cached --check` and `git diff --check main HEAD` | Passed |
| `git diff --exit-code --stat` comparing deployment trees | Passed |
| `.venv/bin/python ../../research/studio/labels/hosted.py staging d5456c7249ba42c7be0e978d0836cac797b88ee5` | Passed |
| `.venv/bin/python ../../research/studio/labels/hosted.py production e14d664a6dcaa3edae326a11ccc1c3ce6eab9aae` | Passed |

An earlier 12-case focused browser run failed in WebKit with an undelivered
ResizeObserver notification. The pane now measures the divider on opening
and resizing. Canvas redraws run outside the layout callback. A repeat of
`.venv/bin/pytest -q -m browser --tb=short tests/test_studio_browser.py -k "panes and webkit"`
passed four consecutive times. No browser error or comparison was excluded.

The final local run passed 807 non-browser tests, 30 frontend tests and
12 focused Studio and landing browser cases. Both dependency audits passed
with the editable application excluded from the Python audit. Starlette and
AnyIO test-client deprecation warnings remain. An optional local pytest cache write
failed after a container run. All focused tests completed. Initial lint failures for
a line length and a JavaScript alias were fixed. The pane check exercised
320, 390, 834, 910, 1200 and 1440 px layouts and both pop-outs. The first
Xvfb wrapper did not start the test as container PID 1. Starting a separate
virtual display inside the same network-disabled container worked. The
test connected a synthetic viewer, approved a click, returned the updated
view to chat, confirmed the next action waited, filled a search field and
disconnected. The page and model responses were fixtures. The test excluded
form values, hidden text, URL query and fragment from the model request.

Local query checks (`PYTHONPATH=. .venv/bin/python ../../public-web.py`,
`PYTHONPATH=. .venv/bin/python ../../phrase.py` and
`PYTHONPATH=. .venv/bin/python ../../diagnose-search.py`) exited 0.
Result quality varied. A NASA query returned relevant mission material.
The county map query returned the county homepage and unrelated matches.
Inspect citations before relying on them or share a verified page directly.

The earlier v0.29.0 checks returned six results from each search feed.
The latest candidate still returned six public Bing results. Google News
was unavailable from the local test network across retries. A diagnostic
`PYTHONPATH=. .venv/bin/python ../../net.py` (exit 0) observed the ordinary
failure response and an upstream HTTP 503 with an extended wait. The
application reported search unavailability and the tests confirmed that
a failed search does not submit a model request. A private hosted owner
search was not run. No silent provider switch was added.

The hosted HTTPS checks verified the runtime, health, key page headers,
signed-out asset and API boundaries, deployed bundle and ZIP digests,
workspace switching and account recovery. Exact-version workflow checks
are triggered again when the observed release table changes.
We did not run real owner login, paid model calls, purchases, native Edge or
Safari control, Xcode packaging and signing. No helper was installed on a
user device. No app store submission was made.

## v0.29.0 — AI Studio search and documents

[PR #62](https://github.com/lupu-spec/Landwolf/pull/62) adds an optional
query to the existing owner-only Studio run in `landwolf/studio.py` and
`landwolf/studio_requests.py`. `landwolf/studio_search.py` contacts fixed
Bing or Google News RSS endpoints with the reviewed terms. It sends no
model key, session, document or history to those services. The model receives
the question, conversation and numbered excerpts. The server does not
follow returned links. Search failure stops the turn before model submission.

`web/studio.html`, `web/studio.css`, `web/studio.ts` and `web/studio-ui.ts`
add the query control, wolf progress lines, new-chat editing and retry,
clipboard and drop support, and the Documents menu. `web/studio-reader.ts`
extracts local text. `web/studio-documents.ts`, `web/studio-markdown.ts` and
`web/studio-sheets.ts` implement the editor, in-tab drafts, allowlisted
rendering, citations, copy and downloads. `landwolf/main.py` permits local
image previews via blob URLs only in Studio’s image policy. The script,
frame, API and owner restrictions remain in place.

`scripts/build.mjs` and `scripts/check_package.py` distribute and verify
the same-origin lazy PDF reader, its worker and license. `package.json` and
`package-lock.json` pin fflate for Office archives, marked for parsing and
pdfjs-dist for selectable PDF text. `landwolf/version.py`, `pyproject.toml`
and `uv.lock` carry the new version. `README.md` and
[Studio instructions](BRUTAL_STUDIO.md) cover privacy and format limits.
`tests/test_studio.py` and `tests/test_studio_browser.py` exercise the
API and editor, including search failure, hostile markup and Office file
round trips. Test responses use a synthetic transport.

- Staging `7c69d36e4354799428d5f8f1f84fb740b915c3c8` went live at 2026-12-31 04:58:25 UTC in Render deployment `dep-dcqu1cajnfac738m6fs0`.
- Production `4cd28326ed38efda1b86f1f0fe05fdfa20ee1337` went live at 2026-12-31 05:02:41 UTC in Render deployment `dep-dcqu34o8v5cc73adjm6g`.

The application matches candidate `77b95e7490dbf7c9689a38e0163ef19d12576f48`.
The staging and production trees match each other. They differ from the
candidate only in the prior deployment records. Both have tree
`465e66790db0ceae49c89f6449b37866d344b283`.
[Application checks](https://github.com/lupu-spec/Landwolf/actions/runs/52900224311),
[legacy tests](https://github.com/lupu-spec/Landwolf/actions/runs/52900224298)
and [factory checks](https://github.com/lupu-spec/Landwolf/actions/runs/52900224318)
passed. CI verified the disposable PostgreSQL backup and restore.

Commands ran in app/ except as noted. Passed means exit 0. Local browser
tests used the Playwright Python v1.62.0-noble image. Database checks used
a separate disposable PostgreSQL 18 container. Git checks ran from the root.

| Command | Result |
| --- | --- |
| `uv lock --check` | Passed |
| `uv sync --frozen --dev` | Passed |
| `npm ci` | Passed |
| `.venv/bin/ruff format --check landwolf tests scripts` | Passed |
| `npm run format:check` | Passed |
| `.venv/bin/ruff check landwolf tests scripts` | Passed |
| `npm run lint` | Passed |
| `.venv/bin/mypy landwolf` | Passed |
| `npm run typecheck` | Passed |
| `npm run test:unit` | Passed |
| `.venv/bin/pytest -q tests/test_studio.py` | Passed |
| `.venv/bin/pytest -q -m 'not browser'` | Passed |
| `.venv/bin/python scripts/check_postgres.py` | Passed |
| `npm run build` | Passed |
| `.venv/bin/pytest -q -m browser tests/test_studio_browser.py tests/test_landing_browser.py` | Passed |
| `.venv/bin/pytest -q -m browser` | Passed |
| `.venv/bin/python -m build` | Passed |
| `.venv/bin/python scripts/check_package.py` | Passed |
| `.venv/bin/bandit -r landwolf` | Passed |
| `.venv/bin/pip-audit --local --skip-editable` | Passed |
| `npm audit --audit-level=moderate` | Passed |
| `npm run secrets` | Passed |
| `git diff --check` | Passed |
| `git status --short` | Passed |
| `.venv/bin/python scripts/check_restore.py` in GitHub Actions | Passed |
| `PYTHONPATH=. /workspace/Landwolf/archive/legacy/.venv/bin/pytest -q` in archive/legacy | Passed, 53 tests |
| `.venv/bin/python -m landwolf.cli sync` with disposable SQLite | Passed, 8 automated sources ready |
| `npm install --save-exact --ignore-scripts fflate@0.8.4 marked@18.4.5 pdfjs-dist@6.5.438` | Passed |
| `npm ci --no-fund` and `npm run build` with Dockerfile frontend inputs | Passed |
| `.venv/bin/ruff format landwolf/studio*.py scripts/check_package.py tests/test_studio*.py` | Passed |
| `node_modules/.bin/prettier --write scripts/build.mjs web/studio*.ts web/studio.css web/studio.html` | Passed |
| `.venv/bin/pytest -q --tb=short tests/test_studio.py` | Passed, 20 tests |
| `.venv/bin/pytest -q -x --tb=short tests/test_studio_browser.py -k web_and_documents` | Passed, 2 targeted browser cases |
| `.venv/bin/pytest -q --tb=short tests/test_studio_browser.py` | Passed, 5 tests |
| `PYTHONPATH=. .venv/bin/python ../../live-search.py` in the Studio worktree | Passed, six results from each feed |
| `PYTHONPATH=.:tests .venv/bin/python -u ../../check-ui.py` in the Studio worktree | Passed, nine axe checks, print, drafts and branching |
| `git diff --cached --check` and `npm run secrets` | Passed |
| `git diff --exit-code --stat` comparing release trees | Passed |
| `.venv/bin/python ../../research/studio/hosted-docs.py staging 7c69d36e4354799428d5f8f1f84fb740b915c3c8` | Passed |
| `.venv/bin/python ../../research/studio/hosted-docs.py production 4cd28326ed38efda1b86f1f0fe05fdfa20ee1337` | Passed |

Early formatting, lint and type checks caught a duplicated renderer,
long lines, an optional token list, error handling and an unused assignment.
All were corrected. A first network test failed with environment transport
settings disabled. Using the standard HTTP client environment restored the
connection without changing TLS verification. Early accessibility scans
identified the model and handoff button names, primary-button contrast and
keyboard access to a scrollable preview. Correcting those left no findings in
the nine checked states. Print output included both ends of a multi-page
report without conversation text. An initial optional pytest cache write
was denied by container ownership. The full host run used its own cache.

The initial local browser suite and a focused repeat
(`.venv/bin/pytest -q -m browser tests/test_header_css_browser.py -k chromium`)
reported a screenshot difference on the 1440 px Light header. Two pixels
on the rounded Appearance border differed by one color level, reversing
sides on the repeat. Computed styles matched. The appearance selector in
`web/assets/property.css` now uses the same borderless finish as sign-in,
keeping its focus outline and geometry. Comparison thresholds and the
immutable baseline are unchanged. The final runs used a fresh checkout.

The initial full local run passed 180 cases and failed the single
Chromium comparison described above. The final local and GitHub runs each
passed all 181 browser tests and 805 non-browser tests. The local frontend
suite passed all 30 cases. The focused Studio server run passed 20 tests.
The combined Studio and sign-in browser selection passed nine cases.
CI restored 49 tables with exact row digests. Both dependency audits passed.
The configured Python audit skips the editable app. The test client emitted
Starlette and AnyIO deprecation warnings. Render returned no error or fatal
application entries in the samples taken since the deployments.

A subsequent check with an attachment and Web enabled
(`PYTHONPATH=.:tests .venv/bin/python ../../research/studio/parcel-demo.py`)
failed on the accessible name of the preview button. The visible file size
was absent from the name. The Word export succeeded and
`unzip -t ../../research/studio/Parcel-review.docx` passed. The follow-up
[PR #63](https://github.com/lupu-spec/Landwolf/pull/63) addresses the label.

The exact-version hosted checks read the previous release table until the
record commits land. These record commits trigger fresh checks against
the observed deployments.

The search sample used the public query “NASA Artemis mission updates”.
Search results can change. No paid inference, live purchases or real owner
credentials were used. PDF ingestion reads selectable text. Office imports
do not recalculate spreadsheets, run macros or preserve every layout detail.
HTTPS checks verified both runtime IDs and version, health, payment mode,
signed-out account boundaries, redirects and deployed assets, including the
PDF modules. Chromium checked sign-in and recovery on phone and desktop.

## v0.28.0 — LandWolf Property Search

[PR #61](https://github.com/lupu-spec/Landwolf/pull/61) updates
`web/index.html`, `web/app.ts` and `web/assets/property.css`. Signed-in
pages use Studio’s terrain, wordmark, type, panels and blue controls.
Search groups Data source with the other filters. The form still submits
the same fields. Listings, maps, property details, research, saved Hunts,
coverage, feedback, membership, CRM, finances, account dialogs and chat
share the selected palette. Auto follows the device. The navigation dock
still scrolls, supports touch and moves to the bottom on phones.

`tests/test_theme_browser.py` now also checks the logo, header, Search
button, source selector and the terrain’s screen and print behavior.
`scripts/check_package.py` requires the new stylesheet in both artifacts.
`README.md` and `docs/APPEARANCE.md` describe the controls. The edits to
`landwolf/version.py`, `package.json`, `pyproject.toml` and `uv.lock` only
change the application version. `package-lock.json` also includes a patch
for the secret scanner’s development dependency. The database schema,
runtime dependencies, login, permissions, payments and model access did
not change.

- Staging `f960ac8aa28efc0f40496b01206307dda4c4b5cb` went live at 2026-12-31 03:44:08 UTC in Render deployment `dep-dcqsugn40ujc73c15pog`.
- Production `d61309b257c728de40ccf73750a2139694eb84e6` went live at 2026-12-31 03:46:39 UTC in Render deployment `dep-dcqsvk0473hc73c4ncog`.

The candidate `c88e762f0d5eb8367f2bcf9c6b4eee080a9d65f5` and both deployments
share tree `0d110d00b5b32cdbafa74757885bed1e74296215`.
[Application checks](https://github.com/lupu-spec/Landwolf/actions/runs/52891656254),
[legacy tests](https://github.com/lupu-spec/Landwolf/actions/runs/52891656241)
and [factory checks](https://github.com/lupu-spec/Landwolf/actions/runs/52891656238)
passed. CI verified a disposable PostgreSQL backup and restore and ran the
independent responsive header comparisons in Chromium and WebKit.

Commands ran in app/ except as noted. Passed means exit 0. Local browser
tests used the Playwright Python v1.62.0-noble image. Database checks used
a disposable PostgreSQL 18 container. Git checks ran from the repository root.

| Command | Result |
| --- | --- |
| `uv lock --check` | Passed |
| `uv sync --frozen --dev` | Passed |
| `npm ci` | Passed |
| `.venv/bin/ruff format --check landwolf tests scripts` | Passed |
| `npm run format:check` | Passed |
| `.venv/bin/ruff check landwolf tests scripts` | Passed |
| `npm run lint` | Passed |
| `.venv/bin/mypy landwolf` | Passed |
| `npm run typecheck` | Passed |
| `npm run test:unit` | Passed |
| `.venv/bin/pytest -q tests/test_studio.py` | Passed |
| `.venv/bin/pytest -q -m 'not browser'` | Passed |
| `.venv/bin/python scripts/check_postgres.py` | Passed |
| `npm run build` | Passed |
| `.venv/bin/pytest -q -m browser tests/test_studio_browser.py tests/test_landing_browser.py tests/test_theme_browser.py tests/test_dock_browser.py tests/test_mobile_research_browser.py` | Passed |
| `.venv/bin/pytest -q -m browser` | Passed |
| `.venv/bin/python -m build` | Passed |
| `.venv/bin/python scripts/check_package.py` | Passed |
| `.venv/bin/bandit -r landwolf` | Passed |
| `.venv/bin/pip-audit --local --skip-editable` | Passed |
| `npm audit --audit-level=moderate` | Passed |
| `npm run secrets` | Passed |
| `git diff --check` | Passed |
| `git status --short` | Passed |
| `.venv/bin/python scripts/check_restore.py` in GitHub Actions | Passed |
| `PYTHONPATH=. .venv/bin/pytest -q` in archive/legacy | Passed, 53 tests |
| `.venv/bin/python -m landwolf.cli sync` with disposable SQLite | Passed, 8 automated sources ready |
| `npm ci --no-fund` and `npm run build` with Dockerfile frontend inputs | Passed |
| `.venv/bin/python ../../research/property/hosted-property.py staging f960ac8aa28efc0f40496b01206307dda4c4b5cb` | Passed |
| `.venv/bin/python ../../research/property/hosted-property.py production d61309b257c728de40ccf73750a2139694eb84e6` | Passed |
| `.venv/bin/ruff format tests/test_theme_browser.py scripts/check_package.py` and `.venv/bin/ruff check tests/test_theme_browser.py scripts/check_package.py` | Passed |
| `node_modules/.bin/prettier --write web/assets/property.css web/index.html web/app.ts` and `npm run build` | Passed |
| `PYTHONPATH=.:tests .venv/bin/python -u ../../research/property/inspect_ui.py axe full` | Passed, 27 Chromium views |
| `.venv/bin/pytest -q -m browser tests/test_dock_browser.py tests/test_header_css_browser.py` | Failed on the initial stylesheet in Chromium, resolved in the full suite |
| `PYTHONPATH=.:tests .venv/bin/python -u ../../research/property/compare.py 390 834 1440` | Initial mismatch reproduced, then passed with the corrected stylesheet |
| `cmp web/assets/property.css landwolf/static/assets/property.css` | Passed |
| `.venv/bin/pytest -q -m browser tests/test_mobile_research_browser.py -k 390` | Passed after the keyboard layout correction, 2 targeted cases |
| `.venv/bin/pytest -q -m browser tests/test_studio_browser.py tests/test_landing_browser.py tests/test_theme_browser.py` | Passed, 15 tests |
| `.venv/bin/pytest -q -m browser tests/test_theme_browser.py tests/test_dock_browser.py` | Passed, 14 tests |
| `npm update js-yaml --package-lock-only --ignore-scripts --no-fund` and `npm ls js-yaml` | Passed, development tools now use 4.3.3 |
| `git diff --cached --check` and `npm run secrets` | Passed |
| `sha256sum web/assets/landwolf-logo.jpg` | Passed, digest matches original |
| `git diff --exit-code --stat` comparing the release trees to the tested branch | Passed |

The first visual review showed a clipped source option on narrow displays
and a hard edge on the terrain. A full row for the field on phones and a
soft edge on the contour drawing fixed those issues. Repeat local axe scans
and overflow checks found no issues in the tested views. Search was checked
at 320, 390, 834, 1280 and 1440 pixels. Both themes were checked on desktop
with a synthetic owner account, including details, chat and the admin panels.

The initial [header comparison](https://github.com/lupu-spec/Landwolf/actions/runs/52889273347)
failed on the 390 px signed-in Light screenshot. Local comparisons isolated
the difference to the page background visible at the rounded corners of
the dock in both modes. The CSS shorthand fixed only the bottom layer, so
the gradient varied with document height. Applying background attachment
to all layers keeps the gradient relative to the viewport. The focused
comparison matched computed styles, header and dock pixels on all three
widths in both modes. The original header tests and comparison thresholds
are unchanged.

The [phone research checks](https://github.com/lupu-spec/Landwolf/actions/runs/52890039801)
also found that the dock took 76 px while typing. The existing limit is
72 px. Lowering the specificity of the styling rules restored the compact
keyboard layout. The 390 px cases passed in both engines. A partial local
browser run was stopped for this fix and replaced by a fresh full run.

The first dependency audit flagged
[GHSA-2xrw-5p2q-h55j](https://github.com/advisories/GHSA-2xrw-5p2q-h55j)
in the secret scanner’s js-yaml 4.3.2. Only this development dependency
was updated to 4.3.3. An early secret scan started while npm was still
installing and could not find secretlint. After installation the repeated
secret scans and dependency audits passed.

The final local and hosted runs each passed 30 frontend unit tests,
798 non-browser cases and 179 browser cases. The separate 27-case local
browser selection also passed. CI verified matching row digests across 49
tables after restoration. An intermediate CI header job hit the time limit.
The final run passed both engines in 611.54 seconds without changes to the
limit or comparison rules. Render reported no error or fatal application
entries in the samples since deployment on either service.

The hosted release checks triggered by the code pushes read the previous
deployment IDs. The record commits trigger fresh checks against the new IDs.
The editable application itself is excluded by the configured pip-audit
command. Its installed dependencies were checked.

Read-only HTTPS checks on each site verified its version, commit, health,
billing mode, anonymous session, CRM and Studio denials, security headers and
asset digests. Chromium at 390 and 1440 pixels verified the supplied logo,
both sign-in choices, recovery, the Studio redirect and the property stylesheet.
No production owner credentials, paid model calls or live purchases were used.

## v0.27.0 — LandWolf workspace sign-in

[PR #60](https://github.com/lupu-spec/Landwolf/pull/60) updates the landing
page in `web/index.html`, `web/assets/landing.css`, `web/theme-preference.ts`,
`web/styles.css`, `web/graphite.css`, `web/app.ts` and `web/landing.ts`.
The original LandWolf wordmark and Studio terrain appear with the existing
compass and model-library icons. The signed-out header uses the Studio layout.
The shared authenticated controls and app theme settings remain intact.
`web/help-guide.ts`, `docs/APPEARANCE.md` and `docs/BRUTAL_STUDIO.md` explain
the two choices and the appearance. `scripts/check_package.py` verifies the
new CSS in the wheel and new sources in the archive. Release metadata changes
in `landwolf/version.py`,
`pyproject.toml`, `uv.lock`, `package.json` and `package-lock.json` change
only the app version.

`tests/test_browser.py` retains the responsive word-spacing regression for the
new heading text. `tests/test_landing_browser.py` covers the default destination,
registration, keyboard navigation, switching from a direct Studio link, unknown
destinations, failed login and retry, owner login, standard customer denial and
return to Property Search, and sign-out. The Studio route and APIs still enforce
the configured owner ID. Login verification used synthetic accounts only.

- Staging `6b5260b1c4c97041f2dfab132aa8a4f4b5d319d5` went live at 2026-12-30 11:32:04 UTC in Render deployment `dep-dcqemlpksfps738uqlg0`.
- Production `47f915bbd958065cf83c837d4bb73842c5e30469` went live at 2026-12-30 11:33:53 UTC in Render deployment `dep-dcqenqijnfac73f9netg`.

Both deployments have the same Git tree as candidate
`2740de4e016c870eef3dbe3ef6d0e8f6a9e91253`.
[Application CI](https://github.com/lupu-spec/Landwolf/actions/runs/52734976979)
passed 30 frontend checks, 798 non-browser cases, 179 browser journeys,
PostgreSQL integration, a 49-table dump and restore and independent header
comparisons. The two browser engine comparisons also ran in a separate job.
[Legacy](https://github.com/lupu-spec/Landwolf/actions/runs/52734977114) and
[factory](https://github.com/lupu-spec/Landwolf/actions/runs/52734976990) also passed.

Commands below ran from app/ unless noted. Passed means exit 0. Local browser
checks used the Playwright Python v1.62.0-noble image. The database was a
disposable PostgreSQL 18 container. Git checks ran from the repository root.

| Command | Result |
| --- | --- |
| `uv lock --check` | Passed |
| `uv sync --frozen --dev` | Passed |
| `npm ci` | Passed |
| `.venv/bin/ruff format --check landwolf tests scripts` | Passed |
| `npm run format:check` | Passed |
| `.venv/bin/ruff check landwolf tests scripts` | Passed |
| `npm run lint` | Passed |
| `.venv/bin/mypy landwolf` | Passed |
| `npm run typecheck` | Passed |
| `npm run test:unit` | Passed |
| `.venv/bin/pytest -q tests/test_studio.py` | Passed |
| `.venv/bin/pytest -q -m 'not browser'` | Passed |
| `.venv/bin/python scripts/check_postgres.py` | Passed |
| `npm run build` | Passed |
| `.venv/bin/pytest -q -m browser tests/test_studio_browser.py tests/test_landing_browser.py` | Passed |
| `.venv/bin/pytest -q -m browser` | Passed |
| `.venv/bin/python -m build` | Passed |
| `.venv/bin/python scripts/check_package.py` | Passed |
| `.venv/bin/bandit -r landwolf` | Passed |
| `.venv/bin/pip-audit --local --skip-editable` | Passed |
| `npm audit --audit-level=moderate` | Passed |
| `npm run secrets` | Passed |
| `git diff --check` | Passed |
| `git status --short` | Passed |
| `.venv/bin/python scripts/check_restore.py` in GitHub Actions | Passed |
| `PYTHONPATH=. .venv/bin/pytest -q` in archive/legacy | Passed, 53 tests |
| `.venv/bin/python -m landwolf.cli sync` with disposable SQLite | Passed, 8 automated sources ready |
| `npm ci --no-fund` and `npm run build` with the Dockerfile frontend inputs | Passed |
| `.venv/bin/python ../../research/landing/hosted-landing.py staging 6b5260b1c4c97041f2dfab132aa8a4f4b5d319d5` | Passed |
| `.venv/bin/python ../../research/landing/hosted-landing.py production 47f915bbd958065cf83c837d4bb73842c5e30469` | Passed |
| `npm run build` and `.venv/bin/pytest -q tests/test_landing_browser.py tests/test_studio_browser.py` | Passed after correcting a new assertion, 7 tests |
| `.venv/bin/python ../../research/landing/screens.py` | Passed after restarting the local app with the rebuilt HTML |
| `.venv/bin/ruff format tests/test_landing_browser.py tests/test_browser.py` and `node_modules/.bin/prettier --write` on the changed web files | Passed |
| `git diff --cached --check` and `npm run secrets` before publication | Passed |
| `.venv/bin/python ../../research/landing/ax.py` | Passed, no axe findings in the 12 Chromium mobile states checked |
| `sha256sum web/assets/landwolf-logo.jpg` | Passed, exact supplied artwork digest |
| `git diff --exit-code --stat` comparing the release trees to the tested branch | Passed |

The first local screenshot attempt timed out against the previous in-memory
template. A restart loaded the new HTML. The first targeted browser run
reported two failures because Playwright did not classify a disabled fieldset
as a disabled control. The tests now check both the native fieldset property
and a disabled child input. A host-only diagnostic invocation
(`.venv/bin/pytest -q -x tests/test_landing_browser.py -k 'owner_login and chromium' --tb=short`)
could not overwrite the container-owned screenshot. The repeat run in the
original Playwright image passed on both engines. The local full browser
run on the initial layout was stopped when the Studio styling replaced it.
The disposable database container name was briefly still reserved during
replacement. A fresh PostgreSQL container and clean run covered the final tree.

The initial Studio-styled candidate failed the hosted header comparison.
A positioned page body made the absolute screen-reader label depend on form
height. Removing that positioning restored matching computed styles. An
opaque header and a borderless appearance control also resolved paint
differences along the edges of the control. No checks or tolerances changed.
`PYTHONPATH=.:tests .venv/bin/python ../../research/landing/compare.py 360 390 834 1440`
then matched all guest styles and the 390, 834 and 1440 px screenshots.
An intermediate diagnostic capture needed a Path object to save the PNGs.
The final CSS passed the local frontend checks, full local browser journey and
all hosted gates. Earlier local API and database checks involved no changed
backend logic. The PR gates ran independently on the final commit.

The temporary read-only HTTPS checks compared the service commit, version,
health, billing mode, signed-out session, CRM and Studio endpoint denials,
security headers and deployed asset digests against the Dockerfile frontend
build. Desktop and phone browsers checked both choices, the logo, recovery
dialog, direct Studio link and signup visibility. No owner credentials or paid
model calls were used.

## v0.26.1 — LandWolf AI Studio branding

[PR #59](https://github.com/lupu-spec/Landwolf/pull/59) updates
`web/studio.html`, `web/studio.css`, `web/studio.ts`, `web/crm.ts`, the user
guides, version metadata and `tests/test_studio_browser.py`. The original
`landwolf-logo.webp` is unchanged. The 390 px WebKit and 1440 px Chromium
journeys check the logo asset, aspect ratio, new title and accessible name,
absence of the previous provider label, owner login and the CRM return link.
The streaming and handoff test uses fixtures. No paid inference was run.

- Staging `7b6ad957a93964f965b4d65ac0ffc562bb32e28d` went live at 2026-12-30 04:32:17 UTC in Render deployment `dep-dcq8hu88v5cc738chseg`.
- Production `e911f23eb099dd438a98ed1d2fee1e421a1f248f` went live at 2026-12-30 04:33:47 UTC in Render deployment `dep-dcq8irrl550s73ausgg0`.

Both deployments have the same Git tree as candidate
`21510d65cd1a4c8e773dd5ca2607c6d51696982a`.
[Application CI](https://github.com/lupu-spec/Landwolf/actions/runs/52674399304)
passed the full checks including PostgreSQL integration, 49-table dump and
restore, browser journeys and independent header comparisons.
[Legacy](https://github.com/lupu-spec/Landwolf/actions/runs/52674399268) and
[factory](https://github.com/lupu-spec/Landwolf/actions/runs/52674399369) also passed.

Commands below ran from app/ unless noted. Passed means exit 0. Local browser
checks used the Playwright Python v1.62.0-noble image. The database was a
disposable PostgreSQL 18 container. Git checks ran from the repository root.

| Command | Result |
| --- | --- |
| `uv lock --check` | Passed |
| `uv sync --frozen --dev` | Passed |
| `npm ci` | Passed |
| `.venv/bin/ruff format --check landwolf tests scripts` | Passed |
| `npm run format:check` | Passed |
| `.venv/bin/ruff check landwolf tests scripts` | Passed |
| `npm run lint` | Passed |
| `.venv/bin/mypy landwolf` | Passed |
| `npm run typecheck` | Passed |
| `npm run test:unit` | Passed |
| `.venv/bin/pytest -q tests/test_studio.py` | Passed |
| `.venv/bin/pytest -q -m 'not browser'` | Passed |
| `.venv/bin/python scripts/check_postgres.py` | Passed |
| `npm run build` | Passed |
| `.venv/bin/pytest -q -m browser tests/test_studio_browser.py` | Passed |
| `.venv/bin/pytest -q -m browser` | Passed |
| `.venv/bin/python -m build` | Passed |
| `.venv/bin/python scripts/check_package.py` | Passed |
| `.venv/bin/bandit -r landwolf` | Passed |
| `.venv/bin/pip-audit --local --skip-editable` | Passed |
| `npm audit --audit-level=moderate` | Passed |
| `npm run secrets` | Passed |
| `git diff --check` | Passed |
| `git status --short` | Passed |
| `.venv/bin/python scripts/check_restore.py` in GitHub Actions | Passed |
| `PYTHONPATH=. .venv/bin/pytest -q` in archive/legacy | Passed, 53 tests |
| `.venv/bin/python -m landwolf.cli sync` with disposable SQLite | Passed, 8 automated sources ready |
| `npm ci --no-fund` and `npm run build` with the Dockerfile frontend inputs | Passed |
| `.venv/bin/python ../../research/branding/hosted-studio.py staging 7b6ad957a93964f965b4d65ac0ffc562bb32e28d` | Passed |
| `.venv/bin/python ../../research/branding/hosted-studio.py production e911f23eb099dd438a98ed1d2fee1e421a1f248f` | Passed |

The first production probe exited 1 while the old v0.26.0 instance still answered.
The unchanged check passed once traffic reached v0.26.1.
The temporary HTTPS checks compared version, health, session, billing mode,
studio and CRM access denials, security headers and SHA-256 digests of the
studio assets, CRM bundle and logo. Hosted browser checks used the signed-out
route on desktop and phone. The authenticated welcome screen was verified with
isolated test accounts, without using the owner's production credentials.

## v0.26.0 — L91 Brutal AI Studio

[PR #58](https://github.com/lupu-spec/Landwolf/pull/58) adds a CRM owner link,
protected `/studio`, server-side XField adapter and session-only workspace for chat,
media queues and user-reviewed ChatGPT and Codex handoffs. See the
[operating guide](BRUTAL_STUDIO.md). The application schema, billing rules,
domains and external CRM connector rights are unchanged.

### Local checks

Commands ran from `app/` except where noted. Passed commands exited 0.

| Command | Result |
| --- | --- |
| `uv lock --check`, `uv sync --frozen --dev`, `npm ci` | Passed |
| `.venv/bin/ruff format --check landwolf tests scripts`, `npm run format:check` | Passed |
| `.venv/bin/ruff check landwolf tests scripts`, `npm run lint` | Passed |
| `.venv/bin/mypy landwolf`, `npm run typecheck` | Passed |
| `npm run test:unit` | Passed, 30 |
| `.venv/bin/pytest -q tests/test_studio.py` | Passed, 13 |
| `.venv/bin/pytest -q -m 'not browser'` | Passed, 798 |
| `.venv/bin/python scripts/check_postgres.py` | Passed against disposable PostgreSQL 18 |
| `.venv/bin/python scripts/check_restore.py` | Passed in GitHub Actions only, using its disposable service |
| `npm run build` | Passed |
| `.venv/bin/pytest -q -m browser tests/test_studio_browser.py` | Passed, 3 in Playwright Python v1.62.0-noble |
| `.venv/bin/pytest -q -m browser` | Failed locally, exit 1. 173 passed and two baseline Git reads failed due to container repository ownership. See rerun and hosted full run below |
| `.venv/bin/pytest -q -m browser tests/test_header_css_browser.py` | Passed, both Chromium and WebKit with Git trust scoped to the checkout in the test container |
| `.venv/bin/python -m build`, `.venv/bin/python scripts/check_package.py` | Passed |
| `.venv/bin/bandit -r landwolf`, `.venv/bin/pip-audit --local --skip-editable`, `npm audit --audit-level=moderate`, `npm run secrets` | Passed |
| `git diff --check`, `git status --short` in repository root | Passed, clean |
| `uv venv .venv --python 3.12`, `uv pip install --python .venv/bin/python -r requirements.txt`, `PYTHONPATH=. .venv/bin/pytest -q` in archive/legacy | Passed, 53 tests |
| `.venv/bin/python -m landwolf.cli sync` | Passed using a separate disposable SQLite database, eight automated sources ready |

The first local `.venv/bin/playwright install --with-deps chromium webkit` failed
with exit 1 because system package installation required root. Browser-only
installation succeeded but WebKit needed additional libraries. Using the matching
official Playwright container resolved this. The first type check found a name
collision with the property location helper. The first CRM return test exposed
fragment cleanup on startup. Both were fixed before the release candidate.

### Scope of validation

Tests used isolated owner and customer accounts. Provider tests used an HTTPX
mock transport and browser fixtures for discovery, streaming, queue paths, job
polling, cancellation, attachment and model validation, access denial, key
isolation and redacted errors. Public model pages, the API docs and the
unauthenticated 401 from XField were checked. No live XField key was available to
the test environment. Paid requests, generated media, the owner's actual model
entitlements and an authenticated production owner session were not exercised.
No CRM data was sent to a provider. Handoffs use explicit clipboard and file
transfer. Browser state is discarded when the user leaves.

### Hosted checks and deployment

[Application CI](https://github.com/lupu-spec/Landwolf/actions/runs/52660479360)
passed on candidate `310c4e140bf5fa02071a3ca879c25e8443339864`, including the
complete 175-test browser suite in a single run, separate header comparisons,
798 backend tests, packaging, security and a disposable 49-table dump and restore.
[Factory](https://github.com/lupu-spec/Landwolf/actions/runs/52660479391) and
[legacy](https://github.com/lupu-spec/Landwolf/actions/runs/52660479363) passed.
Candidate and both deployed commits share the complete Git tree
`ec024fbbb3b91b3db996051f27745693bde4f636`.

| Environment | Commit | Render deployment | Observed live UTC |
| --- | --- | --- | --- |
| Staging | `940fa22815f7a87258e7b8a8e8120a20abab578d` | `dep-dcq71t3l550s73apcve0` | 2026-12-30 02:49:19 |
| Production | `fda80baad42ae1db2c46a0a5fd2d2f5219988003` | `dep-dcq72ro473hc73a3ea8g` | 2026-12-30 02:51:30 |

A temporary read-only HTTPS and Playwright check ran from the application folder
with `.venv/bin/python ../../research/hosted-studio.py ENVIRONMENT COMMIT` using
the values above and lower-case environment names. Both passed with exit 0.
Verified /api/version, /api/health and /api/session, billing mode, owner-only
entry redirect, private response headers, anonymous 401 on all three Studio APIs
and the CRM, 390 px and 1440 px sign-in, www redirect on production and SHA-256
matches for app.js, studio.js, studio.css and the WebP logo. No application error
or fatal entries were returned in either Render deployment window.

The first staging comparison exited 1 because the local app.js had different
minified variable names. Repeating `npm ci --no-fund` and `npm run build` with
exactly the existing Dockerfile frontend inputs (which omit tsconfig.json)
reproduced the deployed app.js byte for byte. No source changes or weakened
checks were needed.

## v0.24.0 — accessibility improvements deployed and verified

- Candidate: `99aa3d68a74dd4370ce398478c1c34dd7962d938`; [PR #54](https://github.com/lupu-spec/Landwolf/pull/54).
- Staging: `f904d5e34a7a9b1a8b82e194403a8392a54e9294`, Render `dep-dbn05kjrjlhs73ckrm90`, live 2026-11-06 16:41:03 UTC.
- Production: `18b53c81a3a3a662b9dbd7eb1681dbd3b9ba1718`, Render `dep-dbn09915efls738ohvug`, live 2026-11-06 16:48:47 UTC.
- All three commits have the identical complete tree `748101bc119db865df4adfa610155342454c0662`. Runtime 0.24.0; schema 18 unchanged.

Corrects visible/accessibility-name mismatches, invalid result-toggle semantics,
unnamed groups, keyboard access to finance tables, map-credit contrast, public
canvas colors, focus hidden by floating controls, and long-account text reflow.
Adds error/help associations, result announcements, reduced-motion scrolling,
map List guidance and the public `/accessibility` statement. Existing native
dialog and focus-return behavior is regression-tested. Authentication, billing,
entitlements, customer data and infrastructure are preserved.

Final application [CI 42247666585](https://github.com/lupu-spec/Landwolf/actions/runs/42247666585)
passed 782 backend/API, 28 frontend and 172 browser cases, separate exact header
comparison, PostgreSQL integration, disposable backup/restore across 49 tables,
format/lint/types, production packaging and security. Factory 42247666690 and
legacy 42247666728 passed. Axe checked 184 isolated fixture states, plus
96 live staging and 64 live production states,
with zero WCAG-tagged violations. Incomplete results remain for human review.
Exact-runtime hosted session/customer and public-page checks exited 0 in both
environments, including mobile/desktop, themes, logout and persistence.

Local Docker WebKit retained a maximum-one-RGB-level difference in an exact dock
image comparison: the earlier full command had 171 passed/1 failed; the final
focused command had 9 passed/1 failed. Hosted exact header/full-suite gates passed
unchanged. A fresh-render diagnostic produced identical approved/current PNGs;
a longer control was inconclusive after a fixture-loading timeout. No assertions
were relaxed. The PR-triggered hosted workflow 42247666764 failed before deployment
because the expected runtime was not live; no account tests ran in that workflow.
It is not relabeled passed. Explicit post-deployment acceptance exited 0.

Manual screen-reader/physical-device testing, gradient/translucent contrast review,
third-party maps/payment/source documents and entitled production-owner journeys
remain unverified. Owner/admin flows were exercised with isolated fixtures;
hosted ordinary accounts were denied owner APIs. No legal certification or complete
WCAG conformance is claimed. See `app/docs/ACCESSIBILITY.md` for the manual checklist.
This documentation-only sign-off does not redeploy or relabel the observed runtimes.
The prior 0.23.1 release uses the same schema and is the compatible code rollback
candidate; no database reset or restore was performed.

### Command evidence

Commands are from `app/` unless noted. Final application CI ran the configured
commands in repository order. Passed means exit 0; local failures remain separate.

| Command | Result |
| --- | --- |
| `uv sync --frozen --dev`, `npm ci`, `uv lock --check` | Passed; locked axe dependency installed |
| `.venv/bin/ruff format --check landwolf tests scripts`, `npm run format:check` | Passed |
| `.venv/bin/ruff check landwolf tests scripts`, `npm run lint` | Passed |
| `.venv/bin/mypy landwolf`, `npm run typecheck` | Passed |
| `npm run test:unit` | Passed, 28 |
| `.venv/bin/pytest -q -m 'not browser'` | Passed, 782 |
| `.venv/bin/python scripts/check_postgres.py` | Passed in disposable CI PostgreSQL |
| `.venv/bin/python scripts/check_restore.py` | Passed, row digests across 49 tables |
| `npm run build` | Passed |
| `.venv/bin/pytest -q -m browser tests/test_commercial_browser.py` | Passed, 8 |
| `.venv/bin/pytest -q -m browser tests/test_public_pages_browser.py` | Passed, 6 |
| `.venv/bin/pytest -q -m browser tests/test_theme_browser.py` | Passed, 8 |
| `.venv/bin/pytest -q -m browser tests/test_source_list_browser.py` | Passed, 4 |
| `.venv/bin/pytest -q -m browser tests/test_mobile_research_browser.py tests/test_dock_browser.py tests/test_wolf_assistant_browser.py` | Passed, 18 |
| `.venv/bin/pytest -q -m browser` | Passed in final CI, 172; earlier local full run failed, 171 passed/1 failed |
| `.venv/bin/pytest -q -x -m browser tests/test_header_css_browser.py` | Passed in final hosted header job, 2 |
| Local combined `pytest -q -m browser tests/test_accessibility_browser.py tests/test_header_css_browser.py` | Failed overall, 9 passed/1 WebKit image comparison failed; all 8 accessibility cases passed |
| Supplementary `pytest -q -c pyproject.toml /manual/test_manual_accessibility.py` in the prepared browser container | Passed, 2 keyboard/reflow cases on final candidate; not a screen-reader test |
| `.venv/bin/python -m build`, `.venv/bin/python scripts/check_package.py` | Passed; final Hunt group markup verified inside wheel |
| `.venv/bin/bandit -r landwolf` | Passed, no findings |
| `.venv/bin/pip-audit --local --skip-editable` | Passed, no known vulnerabilities |
| `npm audit --audit-level=moderate`, `npm run secrets` | Passed |
| Legacy isolated `pytest -q` | Passed, 53 in legacy CI |
| Factory configured tests/type checks/audit | Passed, 36 tests in factory CI |
| `git diff --check`, `git status --short` | Passed, clean release candidate |
| Real screen-reader and physical-device checklist | Not run |

### Exact-runtime hosted commands

| Command | Result |
| --- | --- |
| `python scripts/check_hosted_staging.py --environment staging --commit f904d5e34a7a9b1a8b82e194403a8392a54e9294` | Passed |
| `python scripts/check_public_seo.py --environment staging` | Passed |
| `python /manual/check_hosted_accessibility.py --environment staging --commit f904d5e34a7a9b1a8b82e194403a8392a54e9294` | Passed, 96 states/0 violations |
| `python scripts/check_hosted_staging.py --environment production --commit 18b53c81a3a3a662b9dbd7eb1681dbd3b9ba1718` | Passed |
| `python scripts/check_public_seo.py --environment production` | Passed |
| `python /manual/check_hosted_accessibility.py --environment production --commit 18b53c81a3a3a662b9dbd7eb1681dbd3b9ba1718` | Passed, 64 states/0 violations |

Hosted scripts ran in a prepared Chromium/WebKit container using the final locked
environment. Version, environment, commit and asset hashes were checked. Staging
payments remained disabled; production live-payment mode remained enabled. No
checkout, charge, entitlement grant or destructive customer operation was performed.

## v0.23.1 — factory releases and customer delivery verified

- Candidate: `cec7e122765c63b1d7e8314e69d6415bcf8204a7`; PR #53.
- Staging: `ce93714c1ad8c93540b53ec8a24df84d0a66d3df`, Render `dep-dbm147l6e07s73aqds20`, live 2026-11-05 05:21:49 UTC.
- Production: `d6821ecbd6941823a855b6faf7b7a519967f56c2`, Render `dep-dbm1i649v7es738j6jog`, live 2026-11-05 05:51:32 UTC.
- All three commits have the same entire Git tree: `244be971facf05ab482636b20286b0533b007a05`. Runtime 0.23.1; schema 18.

An approved factory result can now BUILD PREVIEW, PUBLISH the same checked
artifact, DELIVER to its customer project, DOWNLOAD SOURCE and RESTORE the previous
version. The local runner builds/tests in Docker without network or deployment
credentials. Trusted local profiles define allowed files, checks and hosting targets;
website requests cannot supply host commands or paths. Version, result, approval,
artifact and source fingerprints are retained; leases and operation identities bound
retries and reject stale work.

Customer projects show the delivered product and private source package. Delivery
history survives newer queued attempts, and restoration withdraws the affected
download. Customer/account/dispatch identity remains unchanged; the API enforces the
same 500,000-byte source limit as the portal. Other services are not marked delivered
by Software completion. No automatic billing, account linkage or customer email was added.

Final application CI [41972908867](https://github.com/lupu-spec/Landwolf/actions/runs/41972908867)
passed 780 backend/API, 27 frontend and 164 Chromium/WebKit browser cases, header
comparison, PostgreSQL integration, backup/restore over 49 tables, builds and security.
Factory CI 41972908859 passed 36 tests; legacy CI 41972908856 passed 53. Local runner
verification passed 145 tests including real Docker, with no skips. Exact-runtime
hosted checks passed in staging and production: sessions/logout, owner restrictions,
two-customer isolation, CSRF, persistence, mobile/desktop, themes and load budgets.
The PR-triggered hosted check 41972908847 failed its pre-deployment runtime check and
ran no account tests; explicit post-deployment checks exited 0. It is not relabeled as passed.

The original calculator request retained its reviewed result and identity. Release
1.0.2 built, passed preview checks, published the saved artifact and recorded explicit
delivery through the production factory UI. Its production portal shows one release
card and one delivery update after reload. The owner downloaded source through the
portal and its SHA256 matched the factory package. Another customer was denied access
to that actual source route. Guest access remains pending until an owner verifies and
links the correct registered account; an email match never grants access.
Calculator: https://lupu-spec-calculator.pages.dev/ . No new model inference was needed.

A separate real Cloudflare rehearsal passed preview, publication, delivery, private
source/hash, reload, anonymous denial and restoration of the retained prior artifact.
A scoped API check confirmed rollback history survives a newer queue; its temporary
connection was revoked afterward. Factory API 0.5.1 is Worker
`5e54f9c0-8b72-4e16-9fd5-ffd852b75821`. Factory UI is the Cloudflare Pages deployment
`343b6f8e` on project `l91-preview-20261103`, serving https://l91.landwolf.ai/.

Review caught the latest-attempt history projection and mismatched source limit;
both have regression tests. Earlier new browser tests missed MY PROJECTS after reload
and checked before async responses finished; navigation and response synchronization
were corrected without removing assertions. The initial full run's 160 passed/4 failed
result remains retained. The first factory frontend deploy targeted a similarly named
Worker; the first corrected Pages build then lacked public Clerk configuration. The
configured Pages deployment replaced it, and a required production build guard now
checks the public Clerk/API/brand configuration and compiled assets.

Only registered static Cloudflare Pages projects are enabled initially; the calculator
is registered. Limits are 30 releases per task and 500,000-byte compressed source.
Schema 18 is additive; returning to schema-17 initialization needs a verified forward
fix or compatible recovery. No customer database reset was performed. Previous Pages
artifacts and private source/database backups are retained. This documentation-only
sign-off does not redeploy or relabel either runtime.

### Final command evidence

Commands are from `app/` unless noted. All named test runs retain their original failures; later passing evidence applies to the corrected candidate.

| Command | Result |
| --- | --- |
| `.venv/bin/ruff format --check landwolf tests scripts` and `npm run format:check` | Passed |
| `.venv/bin/ruff check landwolf tests scripts` and `npm run lint` | Passed |
| `.venv/bin/mypy landwolf` and `npm run typecheck` | Passed |
| `npm run test:unit` | Passed, 27 tests |
| `.venv/bin/pytest -q -m 'not browser'` | Passed, 780 tests |
| `.venv/bin/pytest -q tests/test_factory_delivery.py` | Passed, 14 delivery/authorization/history cases |
| `.venv/bin/pytest -q -m browser tests/test_factory_browser.py` in the prepared Docker browser | Passed, 12 Chromium/WebKit cases |
| `.venv/bin/python scripts/check_postgres.py` and `scripts/check_restore.py` | Passed in final CI 41972908867; disposable PostgreSQL only |
| `.venv/bin/pytest -q -m browser` | Passed, 164 cases in final CI 41972908867 |
| `npm run build` | Passed |
| `.venv/bin/python -m build` and `.venv/bin/python scripts/check_package.py` | Passed |
| `.venv/bin/bandit -r landwolf` | Passed, no findings |
| `.venv/bin/pip-audit --local --skip-editable` | Passed, no known dependency vulnerabilities; editable application is checked separately by static/code review |
| `npm audit --audit-level=moderate` and `npm run secrets` | Passed |
| Factory API: `npm test`, `npm run typecheck`, `npm audit --audit-level=moderate` | Passed, 36 tests and CI 41972908859 |
| Factory runner: `L91_DOCKER_ACCEPTANCE=1` test suite | Passed, 145 tests including real Docker; no skips |
| Factory web: `npm run build:production` with documented public configuration | Passed; missing public configuration rejected in a negative check |
| Real isolated release: `check-staging-history-ui.py`, then `check-staging-history-api.py` | Passed, actual runner/API/Cloudflare preview, publish, delivery, source, refresh, restore and history behind a new queued version |
| `scripts/check_hosted_staging.py --environment staging --commit ce93714c1ad8c93540b53ec8a24df84d0a66d3df` | Passed |
| `check-portal-hosted.py` against that exact staging runtime | Passed, two-customer read/write isolation, source/owner restrictions, CSRF, persistence, logout |
| `scripts/check_public_seo.py --environment staging` | Passed, public links, themes, responsive layouts and original load budgets |
| `git diff --check` and `git status --short` | Passed; source tree clean |
| `scripts/check_hosted_staging.py --environment production --commit d6821ecbd6941823a855b6faf7b7a519967f56c2` | Passed |
| `check-portal-hosted.py https://landwolf.ai d6821ecbd6941823a855b6faf7b7a519967f56c2 ...` | Passed in Chromium/WebKit, including foreign access to the actual calculator source returning 404 |
| `scripts/check_public_seo.py --environment production` | Passed |
| Actual owner browser: original request, source download, reload | Passed; one release card, one delivery message, source SHA256 matched |

## v0.22.1 — guest requests reach the factory; production acceptance complete

- Candidate: `affc4562b398372373ea0c8a824fc7b638d7d71e`; PR #52.
- Staging: `6aa355468ff7d2256f5842740f7c079e56529311`, Render `dep-dbl9kr0u01pc739i6850`, live 2026-11-04 02:38:40 UTC.
- Production: `34dc6e332d3550b7a23aef6298d71589994f3e55`, Render `dep-dbla6ldg1s2s73e407qg`, live 2026-11-04 03:16:45 UTC.
- All three commits have the same complete tree: `7b5f75f56ac40c814a54412461b42b14737e062f`. Runtime 0.22.1; schema 17.

Guest inquiries previously stopped at CRM intake without service work. Owners can
now prepare work, approve Software requests, and dispatch the stored brief. No
account access or run is granted by preparation. Explicit verified-account linking
preserves customer/work/financial identities; email text never grants access.
Owners can follow progress and inspect private results. Customers receive allowlisted
status: failed checks remain failed, and an owner’s Delivered/Closed decision replaces
Awaiting Review. Generated code still requires review and independent acceptance.

Final application CI 41761901570 passed 766 backend, 27 frontend and 160 browser
cases, header comparison, PostgreSQL/restore, builds and security. Factory CI
41761901721 passed 28 tests; legacy CI 41761901578 passed 53. Exact-runtime hosted
acceptance passed in staging and production, including customer isolation, CSRF,
message/session persistence, owner restrictions, billing mode, public pages, themes
and layout budgets. The PR-triggered hosted check ran before deployment and failed
live identity; it is not relabeled as passed. Explicit post-deployment checks exited 0.

The original guest calculator request was prepared and approved through the owner
UI, dispatched once to the real local LFM3 runner, and returned a reviewed arithmetic
patch. All 16 independent tests passed with Docker networking disabled and source
read-only. After applying the patch and normalizing whitespace, all 16 passed again.
The actual page passed Chromium/WebKit desktop/mobile checks and asset-hash/security
header checks in preview and production. Its result URL and Delivered statuses were
published and confirmed after reload. The factory task’s Approved state also persisted.
Customer identifiers and the detailed correlation record remain in private local evidence.
Calculator: https://lupu-spec-calculator.pages.dev/ . No cloud model inference was used.

The Toyota-inspired software PDCA skill is installed locally and recorded in
`app/docs/PDCA_RELEASE.md`; application instructions now require that workflow for
customer/factory changes. Failed rehearsals remain archived and restorable.
Schema 17 requires a verified forward fix or reconciled database recovery to return
to schema-16 code; no production database restore/reset was performed. Guest portal
access remains pending until the owner verifies and links a registered account.
This documentation-only sign-off does not redeploy or relabel either runtime.

### Final command evidence

| Command (from `app/`, unless stated otherwise) | Result |
| --- | --- |
| `.venv/bin/ruff format --check landwolf tests scripts` | Passed |
| `npm run format:check` | Passed |
| `.venv/bin/ruff check landwolf tests scripts` | Passed |
| `npm run lint` | Passed |
| `.venv/bin/mypy landwolf` | Passed |
| `npm run typecheck` | Passed |
| `npm run test:unit` | Passed, 27 tests |
| `.venv/bin/pytest -q -m 'not browser'` | Passed, 766 tests |
| `.venv/bin/python scripts/check_postgres.py` | Passed against disposable CI PostgreSQL |
| `.venv/bin/python scripts/check_restore.py` | Passed against that disposable CI database |
| `npm run build` | Passed |
| `.venv/bin/pytest -q -m browser tests/test_commercial_browser.py` | Passed, 8 tests |
| `.venv/bin/pytest -q -m browser tests/test_public_pages_browser.py` | Passed, 6 tests |
| `.venv/bin/pytest -q -m browser tests/test_theme_browser.py` | Passed, 8 tests |
| `.venv/bin/pytest -q -m browser tests/test_source_list_browser.py` | Passed, 4 tests |
| `.venv/bin/pytest -q -m browser tests/test_mobile_research_browser.py tests/test_dock_browser.py tests/test_wolf_assistant_browser.py` | Passed, 18 tests |
| `.venv/bin/pytest -q -m browser` | Passed, all 160 tests |
| `.venv/bin/python -m build` | Passed |
| `.venv/bin/python scripts/check_package.py` | Passed |
| `.venv/bin/bandit -r landwolf` | Passed |
| `.venv/bin/pip-audit --local --skip-editable` | Passed |
| `npm audit --audit-level=moderate` | Passed |
| `npm run secrets` | Passed |
| `git diff --check` / `git status --short` | Passed; clean candidate |
| `uv lock --check --project app` (repository root) | Passed |
| `npm ci` (CI locked environment setup) | Passed |
| Factory integration: `npm ci`, `npm run typecheck`, `npm test`, `npm audit --audit-level=moderate` | Passed; 28 tests |
| Archived legacy: `pytest -q` in its separate environment | Passed; 53 tests |

Final candidate/source CI: https://github.com/lupu-spec/Landwolf/actions/runs/41761901570 . Hosted wrappers explicitly checked each deployed commit, rather than inferring deployment from a branch push. Local commands and raw logs are retained in the task’s private `outputs/calculator-workflow` folder.

### Resolved failures and limits

Earlier attempts remain recorded. A local full-browser run was interrupted after property-page timeouts (6 failed, 7 passed), not counted as a pass. Isolated unchanged final/baseline cases passed, and two subsequent complete CI suites passed; resource contention is a hypothesis, not a proven sole cause. Local restore refused its intentional GitHub-container guard; actual CI restore passed without bypassing it. Initial model attempts failed malformed JSON, timeout or acceptance; later review strengthened overflow checks before release. The runner’s optional direct-JSON/nonthinking mode and bounded 4096-token context were verified with real local inference. A v0.22.0 staging raw-log path was accidentally reused; its old command metadata remains, while complete final v0.22.1 evidence is separate. Browser automation selector mismatches were corrected after inspecting the UI, without duplicate submissions. No account access was granted to test delivery.

## v0.21.0 — customer-to-factory connection deployed

- Staging: `591f6ab766a193db9be155379fa1da9b6f91767c`, Render `dep-dbl7ad6tlv9c73b6sc6g`, live 2026-11-03 23:59:52 UTC.
- Production: `b93e42f164cbb3779210a6c0ac937c9b3809ec5c`, Render `dep-dbl7f00m7kps739gk1i0`, live 2026-11-04 00:09:33 UTC.

Both services were observed healthy on version 0.21.0 and schema 16. The approved
customer Software brief now transfers from owner CRM to the paired local factory.
Owners can review, run, refresh and cancel without manually copying requirements.
Dispatch identity and approval are durable; a retry cannot create a second job.
Results remain private to the owner. Customer records, services and financial
streams retain their existing boundaries; no generated code is applied or released.

Factory Worker version b04997e9-c0c0-4dd1-9538-a0eb70f04f72 includes additive D1
migration 0005 and separate scoped staging/production connections. The original
outbound-only runner, Docker isolation and model configuration are retained.
A real LFM3 run produced a patch and passed all seven independent Docker tests;
original source remained unchanged. Both hosted environments passed customer
isolation, factory access rejection, persistence, CSRF, browser and public-site checks.

Candidate source is e66dc714b35c66960d91ef606073a0f268038852, tree
299003a559662e93a556cd442faf19fabe928de0. Application CI 41739045354, factory CI
41739045194 and legacy CI 41739045164 passed. The earlier hosted workflow ran
before deployment and failed its expected-version check; no account tests ran.
Post-deploy checks use the observed runtime commit explicitly.

Schema 16 is additive. A rollback to the old schema-15 application requires a
reconciled database recovery; use a tested forward fix rather than a code-only rollback.
The normal database backup/restore rehearsal passed against disposable PostgreSQL.
This documentation record does not trigger another runtime deployment.

### Command evidence

Candidate commit: e66dc714b35c66960d91ef606073a0f268038852.
Runtime version 0.21.0, schema 16. Deployment evidence is recorded separately.

## Passed locally

From app/ (Node 24, Python 3.12):

- `.venv/bin/ruff format --check landwolf tests scripts`
- `npm run format:check`
- `.venv/bin/ruff check landwolf tests scripts`
- `npm run lint`
- `.venv/bin/mypy landwolf`
- `npm run typecheck`
- `npm run test:unit` — 27 tests.
- `.venv/bin/pytest -q tests/test_factory_bridge.py tests/test_customer_portal.py` — 37 tests.
- `npm run build`
- `.venv/bin/pytest -q -m browser tests/test_factory_browser.py tests/test_customer_portal_browser.py` — 10 tests, Chromium and WebKit in Playwright Docker.
- `.venv/bin/python -m build`
- `.venv/bin/python scripts/check_package.py`
- `.venv/bin/bandit -r landwolf`
- `.venv/bin/pip-audit --local --skip-editable`
- `npm audit --audit-level=moderate`
- `npm run secrets`
- `uv lock --check`
- `git diff --check`

Factory API: locked installation, `npm run typecheck`, `npm test` (28 tests), and
`npm audit --audit-level=moderate` passed. The deployment tooling was updated to
resolve six audit findings; final audits report no known vulnerabilities.

## Passed in GitHub CI

Application run 41739045354 passed 757 backend, 27 frontend and 156 browser tests,
PostgreSQL integration and exact backup/restore across 47 tables, formatting, lint,
types, package and security gates. Header comparison passed. Factory run 41739045194
passed all 28 tests and its audit; legacy run 41739045164 passed.

## Real local-model test

A disposable portal database and synthetic owner/customer exercised the real
Cloudflare connection and local LFM3 runner. Customer dispatch was denied; owner
approval created one durable job. A repeated submission returned the same task.
The local model produced a clamp implementation; all seven independent acceptance
tests passed in Docker with networking disabled and a read-only workspace. The
returned report was VERIFIED_SANDBOX. Original source remained unchanged.

Task: e7691586-a480-4e78-8488-87b26642edb8.
Report and patch: evidence/real-run.json and evidence/real-run.patch.

## Resolved test failures and limitations

The initial backend run passed 755 tests and failed two old assertions expecting
schema 15. Those assertions were updated to schema 16 and the two tests passed.
The first browser run raced the work-panel reload; the test now waits for the
approved panel, and the complete focused browser run passed.
The real-run harness initially expected PASSED at the report's outer level; the
runner correctly returned VERIFIED_SANDBOX with inner verification PASSED. A
read-only follow-up verified the existing completed job and unchanged source;
no duplicate model job was started.

Production owner-session dispatch is not exercised through a real customer's
request. Synthetic browser accounts must not be charged or assigned real work.
No generated patch was applied, merged, or deployed automatically. One task is
linked to each Software work item; later iterations use the existing factory.

## Deployment observations

One production version request returned HTTP 502 during the rolling deployment.
After Render reported live, exact version/commit and health requests succeeded.
The first Render log query temporarily returned provider HTTP 503; a later query
succeeded and returned no application warnings/errors in the post-live window.
Staging also reported no warnings/errors in its observed deployment window.
These transient failures were not counted as passing checks.

## Passed in CI and hosted environments

Application CI ran all repository gates, including the complete backend/browser suites, PostgreSQL and backup/restore, packaging and security. Factory and legacy CI passed.

- `check_portal_factory_release.py <staging-origin> 591f6ab766a193db9be155379fa1da9b6f91767c <evidence-directory>` — exit 0.
- `.venv/bin/python scripts/check_hosted_staging.py --environment staging --commit 591f6ab766a193db9be155379fa1da9b6f91767c` — exit 0.
- `.venv/bin/python scripts/check_public_seo.py --environment staging` — exit 0.
- `check_portal_factory_release.py <production-origin> b93e42f164cbb3779210a6c0ac937c9b3809ec5c <evidence-directory>` — exit 0.
- `.venv/bin/python scripts/check_hosted_staging.py --environment production --commit b93e42f164cbb3779210a6c0ac937c9b3809ec5c` — exit 0.
- `.venv/bin/python scripts/check_public_seo.py --environment production` — exit 0.

Hosted browser commands ran in Playwright v1.62.0 Noble Docker. Existing owner-session UI was unavailable in the inspection browser; the real factory dispatch used a disposable portal owner and actual Cloudflare/local runner. Production non-owner rejection and normal customer journeys were exercised on the live site. No real customer request was executed.


## v0.20.0 — production and staging acceptance complete, November 3, 2026

Customer portal: https://landwolf.ai/lupuspec. PR #50 was merged into PR #49,
then PR #49 was merged into main. Both deployed commits have the exact verified
source tree `01d9972b6f610df81a6a2428edd13319912fd8d9`.

- Staging: `03520d37b203fbb4916d9551b7d556bdd07daac5`,
  Render `dep-dbl6946tlv9c73b3guf0`, live 2026-11-03 22:49:04 UTC.
- Production: `b4b647fe222f20f800ba9305452c2d4af2bc3b55`,
  Render `dep-dbl6f9ff3r2c73dncgvg`, live 2026-11-03 23:02:23 UTC.
- Both environments observed v0.20.0, healthy HTTPS and schema 15. Existing
  services/databases, accounts, live billing and owner restrictions were preserved.
- Passed: candidate application CI 41706453874 (header comparison passed on retry),
  legacy CI 41706453944, deployed Chromium/WebKit customer isolation, project/message
  persistence, CSRF, owner API rejection, responsive layouts and logout.
- Passed: hosted LandWolf journeys, persistent browser sessions, production paywall,
  public documents, crawl policy, themes, links and layout budgets in both environments.
- Staging's combined hosted command hit the normal authentication rate limit in its
  last WebKit persistence check. After the bucket reset, the unchanged persistence
  function passed for both engines. Local WebKit initially lacked system libraries;
  final hosted checks ran in the prepared Playwright Docker image. No gate or
  security limit was weakened. Production's full combined command exited 0.
- No application warnings/errors appeared in the observed post-deploy log windows.
  Synthetic example.com test accounts and clearly labeled no-work projects were
  retained. No customer charge, financial test entry or factory dispatch was made.
- Schema 15 cannot use a schema-14 code-only rollback; prefer a tested forward fix
  or a reconciled database restore. Complete backup/restore rehearsal passed in CI.

This documentation-only record does not trigger another runtime deployment.
The historical candidate and earlier deployment entries below remain unchanged.

## v0.20.0 — customer workspace final source acceptance

Runtime code `c250f93d776ae4368d71fb3b022cdd022cc61966` passed
[application run 41701975411](https://github.com/lupu-spec/Landwolf/actions/runs/41701975411)
and [isolated legacy run 41701975830](https://github.com/lupu-spec/Landwolf/actions/runs/41701975830).
This record changes documentation only; it does not change runtime code or claim a deployment.

**Passed (exit 0):** `pip install uv==0.12.11`; `uv sync --frozen --dev`;
`npm ci`; `.venv/bin/playwright install --with-deps chromium webkit` (hosted);
`.venv/bin/ruff format --check landwolf tests scripts`; `npm run format:check`;
`.venv/bin/ruff check landwolf tests scripts`; `npm run lint`;
`.venv/bin/mypy landwolf`; `npm run typecheck`; `npm run test:unit` (27);
`.venv/bin/pytest -q -m 'not browser'` (743);
`.venv/bin/python scripts/check_postgres.py` (disposable PostgreSQL 18);
`.venv/bin/python scripts/check_restore.py` (actual CI service, exact 46-table digests);
`npm run build`; `.venv/bin/pytest -q -m browser` (152);
`.venv/bin/pytest -q -x -m browser tests/test_header_css_browser.py` (2);
`.venv/bin/python -m build`; `.venv/bin/python scripts/check_package.py`;
`.venv/bin/bandit -r landwolf`; `.venv/bin/pip-audit --local --skip-editable`;
`npm audit --audit-level=moderate`; `npm run secrets`; `uv lock --check` (local);
`git diff --check`; `git status --short` (clean at the tested runtime).

All configured focused hosted browser commands also passed:
`.venv/bin/pytest -q -m browser tests/test_commercial_browser.py` (8);
`.venv/bin/pytest -q -m browser tests/test_public_pages_browser.py` (6);
`.venv/bin/pytest -q -m browser tests/test_theme_browser.py` (8);
`.venv/bin/pytest -q -m browser tests/test_source_list_browser.py` (4);
`.venv/bin/pytest -q -m browser tests/test_mobile_research_browser.py tests/test_dock_browser.py tests/test_wolf_assistant_browser.py` (18).
The separate legacy environment passed `pip install -r requirements.txt` and
`PYTHONPATH=. pytest -q` (53) from `archive/legacy/`.

Local final owner/customer verification passed
`.venv/bin/pytest -q -m browser tests/test_lupuspec_browser.py tests/test_customer_portal_browser.py tests/test_finance_browser.py`
(16, real Chromium/WebKit in the official Playwright v1.62.0 Noble container), plus
`.venv/bin/pytest -q -m browser tests/test_customer_portal_browser.py -k 'owner and chromium' -x` (1).
The last UI adjustment displays names plus stable customer/project references and
copyable ledger IDs; mobile overflow is checked with a recorded receipt present.
Two customer accounts prove project read/write isolation; owner publication,
optimistic status changes, approved brief preparation and classified receipts persist.

**Resolved/retained failures:** the opening checkpoint below records corrected
format/import, migration-version and accessible-label issues. A host WebKit library
failure and early constrained-container timeout were resolved using the official
browser image with a writable temporary home and 3 GiB memory. No host-validation
bypass or skipped test was used. An intermediate local full-browser attempt was
interrupted for the final UI changes and is not a pass; the complete final hosted
suite above passed. Two upstream Python deprecation warnings remain. Audits found
no known vulnerabilities; no security gate or dependency pin was weakened.

**Not run:** isolated hosted staging acceptance, production promotion/acceptance,
live source sync or research-provider verification (no adapter changes). No live
customer/payment data or runner credentials were used. Schema 15, access boundaries,
source reconciliation, single-account workspaces and manual factory-review limits
are documented in [CUSTOMER_WORKSPACE.md](CUSTOMER_WORKSPACE.md).

## v0.20.0 — customer workspace candidate (local checkpoint)

This source extends PR #49; no production or staging deployment is claimed.

**Passed (exit 0):** `.venv/bin/ruff format --check landwolf tests scripts`;
`npm run format:check`; `.venv/bin/ruff check landwolf tests scripts`;
`npm run lint`; `.venv/bin/mypy landwolf`; `npm run typecheck`;
`npm run test:unit` (27); `.venv/bin/pytest -q -m 'not browser'` (743);
`LANDWOLF_TEST_POSTGRES_URL=<disposable-local-landwolf_ci> .venv/bin/python scripts/check_postgres.py`;
`npm run build`; `.venv/bin/pytest -q -m browser tests/test_customer_portal_browser.py -k 'owner and chromium' -x` (1);
`npm run secrets`; `git diff --check`.

PostgreSQL 18 ran in an owned disposable Docker container on loopback. It exercised
account/project/service/message persistence, duplicate submissions, optimistic
work updates, cash dimensions and a second customer's denied access, alongside
all existing integration checks. No production database or customer data was used.

**Resolved failures:** new migration tests needed the WorkItem import; two existing
migration assertions needed the new expected schema 15 (all retention assertions
kept); owner select controls needed explicit accessible labels; asynchronous form
tests now await their actual successful HTTP response before checking rendering.
The v14 unclassified cash fingerprint is retained so upgrades cannot bypass its
duplicate guard. Supply sales and purchased-parts costs use distinct stream codes.

**Pending at this checkpoint:** full Chromium/WebKit browser suite, package/security
sequence, isolated legacy tests, CI backup/restore and hosted CI. Host WebKit lacks
system libraries, so local browser verification uses the official Playwright
Python v1.62.0 Noble Docker image with both real engines. Tests are not skipped or
mocked to bypass that host limitation. `check_restore.py` is CI-only and will be
reported from the real GitHub Actions service; its environment guard is retained.
See [customer workspace/data model](CUSTOMER_WORKSPACE.md) for scope and limitations.

## v0.18.1 — production acceptance completion

Production hosted run 41211814103 completed successfully after the observed
deployment: exact identity/health and live billing mode, Chromium/WebKit phone and
desktop customer/paywall/privacy/CSRF checks, persistent-profile cache-clear,
restart/logout, public documents/themes and responsive budgets. Live smoke
41211814059 passed. No post-startup runtime warning/error, source-refresh failure
or quarantine event was logged in the observed window. External database access
remains intentionally blocked; stored refresh timestamps/quarantine rows were not
queried or changed. This evidence-only update does not relabel or redeploy runtime.

## v0.18.1 — final source repair gates and observed rollout

**Passed (exit 0):** `uv sync --frozen --dev`; `npm ci`;
`.venv/bin/ruff format --check landwolf tests scripts`; `npm run format:check`;
`.venv/bin/ruff check landwolf tests scripts`; `npm run lint`;
`.venv/bin/mypy landwolf`; `npm run typecheck`; `npm run test:unit` (27);
`.venv/bin/pytest -q -m 'not browser'` (683);
`.venv/bin/pytest -q tests/test_minnesota.py tests/test_national.py` (52);
`npm run build`; `.venv/bin/python -m build`;
`.venv/bin/python scripts/check_package.py`; `.venv/bin/bandit -r landwolf`;
`.venv/bin/pip-audit --local --skip-editable`; `.venv/bin/pip-audit -r requirements.lock`;
`npm audit --audit-level=moderate`; `npm run secrets`; `uv lock --check`;
`git diff --check`; `git status --short` (clean before rollout documentation).
Both dependency audits reported no known vulnerabilities. The initial Python
format check failed on the new regression test; formatting fixed it before all
checks passed. No security or regression gate was weakened.

**Passed in final hosted application run 41208443024:** the same static/unit/API
commands; `.venv/bin/python scripts/check_postgres.py`;
`.venv/bin/python scripts/check_restore.py` against disposable CI PostgreSQL;
focused commercial/public/theme/source/mobile/dock/assistant browser suites;
`.venv/bin/pytest -q -m browser` (142); header screenshot/cascade comparison;
package and security gates. Archived run 41208442977 passed its separate
`PYTHONPATH=. pytest -q`. Local PostgreSQL/restore were **Not run** (Docker absent).
Local browser installation **Failed** (truncated CDN archives); local browser tests
were **Not run** in this patch, and were replaced by actual successful hosted runs,
not mocks, skips or a pass claim for the failed local installation.

**Live source command passed:** `LANDWOLF_DATABASE_URL=sqlite:///<disposable-db>`
with `LANDWOLF_LICENSED_LISTING_SOURCES=[]` and
`.venv/bin/python -m landwolf.cli sync`: MN 5, AR 2, TX 29, USDA 19, Treasury 19,
IRS 6, AK 2, MI 29 (111). Both `check-research` points returned partial status
because FEMA was unavailable through this runner; Census, USGS, soil and applicable
NC parcels succeeded. Staging's real hosted research request returned ready, so
the runner failure is not evidence of a provider-wide or production FEMA outage.

Staging `a82eb0b31c8adf63156b4043fbd7df13fbff49d2`, Render
`dep-dbivr9ks728c738f302g`, became live at 2026-10-31 14:40:48 UTC. Its exact
HTTPS identity/health and hosted acceptance 41211329329 passed (customer/session,
map, research, privacy/CSRF, browser and public pages). Production
`6eba75a029f0eaac91958887fb69d69c976a94a7`, Render
`dep-dbivu7p42hec73blijog`, became live at 2026-10-31 14:47:00 UTC using the exact
same tested source tree. Final production hosted acceptance remains pending at
this checkpoint. A documentation head is not the runtime commit.

## Authorized release-unblocking patch — October 31, 2026

The owner authorized layout repairs and necessary release-blocker patches before
production promotion. IRS and MnDOT source repairs remain narrowly scoped. Locked
security updates now use certifi 2026.10.23, dnspython 2.9.1, filelock 4.2.5,
msgpack 1.2.4 and fast-uri's audited patch; minimatch is pinned through an npm
override to 11.0.1. Both local dependency audits returned zero vulnerabilities.
Lint/type checks exercise the overridden build-tool dependency compatibility.

The prior hosted browser failure was a real loading race: a save could be clicked
before its Hunt goal finished loading. Research actions are now disabled until
the current goal loads, with a held-real-request regression in both browser engines
and viewport sizes. Failed goal loads remain fail-closed; Hunt reselection retries.
No authentication, entitlement, billing, database, provider allowlist or quarantine
policy changes are included. Hosted release gates and deployment remain pending.
Local Playwright installation failed because the CDN returned truncated archives;
this is not a passing local browser gate.

## Production source maintenance — October 31, 2026

The official MnDOT bid inventory changed from list items to one paragraph per sale.
The parser now accepts either reviewed layout, rejects mixed layouts, and preserves
the existing heading, sale-document URL, field, size, and duplicate checks. The
separate IRS repair still excludes only reviewed non-state jurisdictions and fails
closed on unknown codes. A disposable live refresh passed all eight automated
sources with 111 records: Minnesota 5, Arkansas 2, Texas 29, USDA 19, Treasury 19,
IRS 6, Alaska 2, and Michigan 29. Production itself remains on v0.18.0 and retains
last-good snapshots; no production database was used for verification.

**Passed locally:** frozen Python and Node installs; Python/JavaScript format, lint,
and types; 27 frontend tests; 683 non-browser tests; 52 focused Minnesota/national
tests; browser bundle; wheel/source build and package inspection; Bandit; secretlint;
live Dallas and Raleigh research checks for Census, USGS, USDA Soil, and applicable
NC parcels; `uv lock --check`; `git diff --check`; and a fresh disposable live-source
sync. FEMA remained unavailable through the application path with HTTP 503; the
candidate `gis.fema.gov` path returned `Service not found`, so no endpoint change
was made.

**Failed:** `pip-audit` reported 17 advisory rows in unchanged locked `certifi`,
`dnspython`, `filelock`, and `msgpack` versions. `npm audit --audit-level=moderate`
reported 12 moderate advisories in unchanged locked `fast-uri` and `minimatch`
dependency chains. The browser suite could not start because Chromium and WebKit
executables were absent; the locked Playwright download returned truncated archives.

**Not run locally:** disposable PostgreSQL integration and exact backup/restore,
because Docker is unavailable. Hosted CI must cover PostgreSQL, restore, browser,
package, legacy, and visual-regression gates. Do not deploy until those gates and
the mandatory dependency audits pass. No billing, entitlement, pilot, account,
production data, schema, source allowlist, credential, network, last-good snapshot,
or quarantine behavior changed.

## v0.13.1 conditional trial disclosure — live October 13, 2026

**Passed source and CI checks:** [PR #37](https://github.com/lupu-spec/Landwolf/pull/37)
introduced a focused home-page test asserting that marketing claims match
the exact Stripe Setup Checkout consent message and terms version.
All pre-existing notice-failure, missed-survey, cancellation, duplicate
charge-protection and owner/CRM exclusion tests remained intact.

Final versioned candidate `64df5f89aa01f143c397f74d218006bc32f2bf52`:
[application workflow 38380735522](https://github.com/lupu-spec/Landwolf/actions/runs/38380735522)
**Passed** 572 backend/API, 18 targeted browser, 114 full browser, format,
lint, types, disposable PostgreSQL integration and backup/restore,
production package, Bandit, pip-audit, npm audit, secretlint and diff
integrity; [legacy workflow 38380735540](https://github.com/lupu-spec/Landwolf/actions/runs/38380735540)
**Passed** 53 archived tests. The staged tree had zero file differences
from the merged production tree.

**Passed hosted staging:** `dep-db7057om7kps73bjcun0` live 10:07:35 UTC,
`/api/version` = 0.13.1/staging/exact candidate SHA; `/api/health` = OK,
payments disabled. The hosted sign-in page contained the required dates,
notice, cancellation and no-automatic-billing language; full trial terms
were reachable. Staging initially returned HTTP 503 while its free instance
woke up, then recovered and passed checks before deployment.

**Passed hosted production:** `dep-db70bhrrjlhs739go14g` live
10:21:02 UTC, `/api/version` = 0.13.1/production/
`7f240b33d868d44cf717d35458e18d50fd1cff99`;
`/api/health` = OK, payments enabled; `/api/session` confirmed
email delivery and self-service feedback-trial offer enabled.
HTTPS / and /trial-terms were inspected and matched the conditional
offer; www redirected to the canonical domain. Read-only live Stripe
checks confirmed the $29/month and $299/year prices remained active
and no new subscription appeared in its list after promotion.

**Not run:** a real customer registration, saved-card checkout and
fee-collecting conversion; physical-device keyboard or delivered-email
inbox acceptance; production database row-digest comparison (external
Render query blocked by existing empty IP allowlist). Do not weaken the
database network controls to make this check pass. The rollout modified
no production billing policy, secret, live Stripe object, existing user,
or database schema; the normal pre-deploy schema check and hosted health
succeeded. These notes are post-deploy documentation only.

## Repository organization — October 11, 2026

The current application is under `app/`, with `main` and `staging` as canonical
sources and two verified recovery archives. Render source paths and display names
were normalized without deploying changed application code. All 70 runtime,
browser and Dockerfile contents remain identical. The renamed-path candidate
passed 571 backend, 20 frontend, 114 browser and 53 legacy tests, PostgreSQL and
36-table restore checks, package/build and security/static gates. Production
hosted mobile/desktop and persistent-session checks passed. Exact live identity,
health, logo and fallback images passed in both environments after restarting
staging's existing build to recover its stalled free-instance wake-up.
Staging hosted run `38145773380` also passed live research, CSRF rejection,
mobile/desktop inventory and navigation, and persistent sign-in/logout checks.

See [the cleanup record](REPOSITORY_CLEANUP.md) for exact commands and statuses,
run IDs, retained deployments, archive recovery, resolved failures and local
verification limitations. Earlier dated evidence below remains historical;
directory names in original command transcripts reflect their execution date.

## Owner financial dashboard — v0.13.0 live, October 11, 2026

Owner-identity authorization and CSRF protect all private financial routes.
Read-only live Stripe refresh preserves the last complete snapshot on failure;
subscription collections, account receipts/refunds/fees and plan run-rate have
distinct labels. Expenses use explicit business allocations, credits and duplicate
protection; Amex CSV preview requires confirmation and discards unrelated descriptions.
There is no direct bank connection, automatic charge, or guessed vendor bill.
Three-month conservative/base/growth scenarios disclose missing costs and assumptions.
Existing accounts, billing, CRM, trial policies and research behavior are unchanged;
schema 13 adds four private tables without replacing existing data.

Local **Passed**: formatting, lint, types, 20 frontend and 571 backend tests;
browser bundle, wheel/source build and package check; Bandit, pip-audit, npm audit,
secretlint and diff checks. Targeted finance regression tests passed after validation
hardening. **Failed, resolved:** finance audit initially targeted the billing-only
audit table; finance now has its own constrained additive audit table. A new CSV
audit action mismatch was corrected. **Not run successfully locally:** six browser
cases (Chromium/WebKit executables unavailable), PostgreSQL/restore and legacy tests.
Final CSV hardening passed 35 focused tests. Final runtime code
`69872762ddd7690f44663e326e0c7238def18f38` passed hosted run `38087331017`:
571 backend, 20 frontend, 114 browser, PostgreSQL/exact 36-table restore,
build/package/security and diff checks. Legacy run `38087330980` passed 53;
static preflight passed while conditional deployment preflight jobs were skipped.
Desktop/phone screenshots use synthetic data and were visually reviewed.
After owner approval, the authenticated Render console supplied the internal
preservation checks without changing external database restrictions. PR #36 merged
as `3977a9aeced1dde09fb6d165726535b4ebc5aab1`, with the entire tree equal to
staging `3a755fd3e1c65a82e1836c67d1cabca12a49f2f3`. Staging became live at
2026-10-11 00:05:56 UTC (`dep-db5d57vlot8c73ehshd0`); production at 00:17:28
(`dep-db5dapdckfvc739qeaig`). Full staging gate replay `38097194189` passed.
Exact standard hosted staging/production session/privacy checks passed in
`38097194179`/`38097869092`. Six focused staging research journeys passed in
`38097604721`; initial sixth-sign-in failure is retained in the evidence.
All 25 nonvolatile customer-table digests matched; schema 13/four additive tables
were observed. Four public-source operational tables legitimately refreshed under
the unchanged 40-runs-per-source retention, so they are not called byte-identical.
Deployed finance report generation, live GET-only Stripe reconciliation and exact
HTTP identity/equal staged-production JS/CSS passed read-only internal checks.
**Passed:** all six focused production research journeys in `38097925640`, attempt
2 / job `114349928546`, at 2026-10-11 00:33:25 UTC: Chromium/WebKit 390/834/1440 px,
both editors, emulated keyboard/Done, validation, failure/retry preservation,
navigation, privacy and logout. **Failed, resolved:** attempt 1 timed out waiting
for a grant after automatic approval review rejected its unspecified access change.
The owner explicitly approved one disposable test account for up to one hour.
Audited grant 00:32:31 UTC was revoked at 00:34:25 UTC, and its sessions invalidated;
zero active grants/sessions/Stripe customers were confirmed. Test account/research/
audit remain retained. All 25 original customer-table digests matched afterward,
excluding new disposable-test additions. Merge replay `38097871759` and corrected
ledger HTTPS/logo smoke `38098392044` passed. Exact commands and artifact digest
are recorded in OWNER_FINANCE.md. No runtime redeployment accompanies these notes.
**Not run:** physical-device OS keyboards and interactive production owner UI
in this cloud browser (Site Unavailable after one reload; hosted CI passed).
Ledger smoke initially failed against the stale v0.12.2 rows; the documentation
update records observed v0.13.0 identities without a new runtime deployment.
See [feature instructions and
release evidence](OWNER_FINANCE.md).

## Mobile research keyboard repair — v0.12.2 live, October 10, 2026

PR #35 merged as `f6cf068809bbc18ec9c8919156967a003e280b93`, with its entire
tree identical to staging candidate `deafae9734a589718bf99912cdfab94164bdafa0`.
Production Render `dep-db59v7lckfvc739fkme0` became live at 20:28:08 UTC;
staging `dep-db59puflot8c73e70rq0` became live at 20:16:52 UTC.
Keyboard-aware navigation, Done, 16px research inputs and preserved validation/retry
values now apply to both research interfaces. Hosted acceptance found and corrected
hidden invalid fields blocking the other research mode; inactive fields are disabled
without clearing their values, with tests for both switching directions.

**Passed:** 536 backend, 18 frontend, 108 unique browser and 53 legacy tests;
format/lint/types, disposable PostgreSQL/32-table restore, build/package/security;
exact staged and production identity/health, standard hosted login/privacy/session
checks, and six focused phone/tablet/desktop research journeys per environment.
Pre-existing account, billing and CRM row counts/digests matched after deployment
and acceptance; live JS/CSS assets match between staging and production. Temporary
smoke-account research access was revoked and its sessions cleared, with audit.
**Failed, resolved:** acceptance harness session-field assumption; hidden-mode
native validation; one staged final sign-in hit the normal rate limit, then passed
on rerun without security changes. **Not run locally:** browser/PostgreSQL/restore
and separately installed legacy suite; completed hosted gates cover those gaps.
**Not run:** physical-device OS keyboards; viewport and failure injection are explicit.
See [all commands, deployment IDs, retained failures and screenshots](MOBILE_RESEARCH_KEYBOARD.md).
The v0.12.1 notes below are historical and superseded.

## Mobile research keyboard repair — v0.12.1 candidate

Keyboard-aware dock and dialog sizing, compact research actions, explicit Done,
16px mobile research inputs and deliberate focus handling. See
[cause, regressions and verification limits](MOBILE_RESEARCH_KEYBOARD.md).
Candidate `1a8cdb8f04d31de549ee4e6caefb7337f3cb641a` passed 536 backend,
18 frontend, 108 browser and 53 legacy tests, disposable PostgreSQL/32-table
restore, packaging and security in the final hosted gates. Physical OS keyboard
testing, deployed staging journeys and production promotion are **Not run**.
Draft PR #35 is separate from the source-only maintenance scope; v0.12.0 remains live.

## Production source maintenance — October 10, 2026

Seven listing snapshots ready; Arkansas COSL retry returned HTTP 500 and retained
last-good data. All applicable public research adapters were ready from production
at Dallas/Raleigh samples, including FEMA. Independent hosted canonical-domain
HTTPS/identity/health checks passed. No confirmed URL/parser repair or source
deployment. See [exact evidence and limits](SOURCE_MAINTENANCE_2026_10_10.md).


## First-login map repair — v0.10.2 live, 2026-10-10

Production triage confirmed 92 current listings, 30 source-coordinate locations,
and zero locations on the default first 12-item page. Search now supplies bounded
map locations independently of list pagination, with identical filters and access
controls. Hidden-map sizing is deferred until visible. See
[cause, changes and verification limits](MAP_FIRST_LOGIN_FIX.md).
**Passed:** 512 backend, 16 frontend, 84 browser and 53 legacy tests;
PostgreSQL integration/29-table restore, build/package and security. The six new
Chromium/WebKit phone/tablet/desktop cases reproduce an unlocated first list page.
Exact staging HTTPS/browser checks confirmed 30 live map locations independently
of pagination. Production deployed the identical tested tree as
`255fd1d9b8969e6c1c352188afca8e8d1669dd56` at 04:40:48 UTC.
Exact production HTTPS/identity/health, expected billing/mail, hosted browser
access boundaries and persistent-session checks passed in run 38024845794.
**Failed, unrelated:** disposable live source sync, Arkansas HTTP 500.
**Not run locally:** browser and PostgreSQL/restore (hosted gates passed).
Local browser installation failed on truncated archives; direct custom-domain
browser access is unavailable in this runner. See the linked record for exact
commands, observed deployments and final production verification.

## CRM categories and user statistics — v0.10.1 live, 2026-10-10

**Passed:** final full hosted gates — 510 backend, 16 frontend, 78 browser tests,
PostgreSQL integration and exact 29-table restoration, build/package/security,
legacy tests and release preflight. The final staged and production runtime trees
are identical. Production `a3998b525530a845dedd66b52c401c0cb50b7d51` became live
at 03:49:25 UTC. Exact origin version/health and anonymous CRM rejection passed.
Both environments passed exact-release hosted checks; production attempt 2
passed at 03:53:42 UTC, including four browser journeys and persistent sessions.
The read-only `crm-summary` job at 03:54:29 UTC found 5 users, 29 hidden test records,
1 owner and 1 other contact. Memberships: 0 active trials, 0 paid, 2 invited and
3 registered. Two billing records are over 24 hours old, and reporting flags that
limitation. No account, billing, entitlement, source or schema change was made.

**Failed, unrelated:** disposable live source sync returned Arkansas HTTP 500.
**Not run locally:** browser/PostgreSQL/restore, covered by passing hosted gates.
The first production browser attempt saw the old UI during rollout and was retried;
the pre-update ledger smoke failed its stale-version assertion. See the
[complete commands, release identities, counts and limits](CRM_REPORTING.md).
The v0.10.0 candidate record below is historical and superseded by v0.10.1.

## CRM user classification candidate — v0.10.0, 2026-10-10

Adds read-only automatic account categories, smoke-test exclusion from default
CRM lists/exports, user/trial/paid counts and membership filters. Owner and QA
accounts never contribute to customer statistics. Existing access, billing,
accounts and schema 11 are unchanged. Operational `crm-summary` reports aggregate
counts without modifying records or requesting Stripe data.

Local **Passed**, exit 0, after final runtime edits: `.venv/bin/ruff format --check
landwolf tests scripts`, `npm run format:check`, `.venv/bin/ruff check landwolf tests
scripts`, `npm run lint`, `.venv/bin/mypy landwolf`, `npm run typecheck`,
`npm run test:unit` (16), `.venv/bin/pytest -q -m 'not browser'` (503),
`npm run build`, `.venv/bin/python -m build`, `.venv/bin/python scripts/check_package.py`,
`.venv/bin/bandit -r landwolf`, `.venv/bin/pip-audit --local --skip-editable`,
`npm audit --audit-level=moderate`, `npm run secrets`, `uv lock --check`, and
`git diff --check`. Focused CRM/admin regressions: 32 passed; new reporting cases:
15 passed. Two pre-existing Starlette deprecation warnings remain.

Initial lint/types failures (long explanatory string, CLI name collision, inferred
tuple element types) were fixed; the final full checks above passed. **Not run
locally:** browsers (executables absent), disposable PostgreSQL/restore (no local
service/container). Hosted CI supplies those gates, including four new browser
journeys and explicit PostgreSQL reporting assertions. Deployment is pending those
gates and exact staging verification. See [feature and reporting rules](CRM_REPORTING.md).

## Gmail recovery v0.9.3 — deployed and verified, 2026-10-10

**Passed:** final candidate gates (488 backend, 16 frontend, 74 browser, 53 legacy),
PostgreSQL/29-table restoration, build/package/security and exact-release hosted
checks in staging and production. Production commit
`e7baf8719fa6092013903cf1a53dd1cebcffbd07` is live with Gmail and payments enabled.
Both actual emails arrived from the support mailbox, and both reset links were
consumed once with old password/session revocation verified. The private test
account was signed out. Render Recovery availability was observed before promotion.

The runtime changes are configuration and mail transport plus version metadata;
the hosted smoke check now enforces the expected email mode by environment.
**Failed, unrelated:** live disposable source sync returned Arkansas HTTP 500.
Local custom-domain access and initial mismatched-Origin test attempts failed;
hosted domain checks and corrected same-origin API tests passed. No source,
billing, entitlement, schema, network or existing-account setting was changed.
See [exact commands, deployment identities, evidence and limits](GMAIL_RECOVERY.md#release-and-real-delivery-verification--2026-10-10-utc).
The candidate status below is historical and superseded by this release.

## Gmail recovery candidate — 2026-10-09

PR [#27](https://github.com/lupu-spec/Landwolf/pull/27) adds an optional Gmail
transport from `support.landwolf@gmail.com` to the shared login/chat recovery
mailer. Modified runtime files: `landwolf/config.py`, `landwolf/recovery.py`;
regressions: `tests/test_gmail_recovery.py`; setup: `docs/GMAIL_RECOVERY.md` plus
README/framework links. No schema, billing, entitlement, source or dependency
changes. The published code tree `8c998df2829a0afcd582093d9f54b0af6686425d`
(commit `4c25dcb1835d2ebf70057a2e356dbb41e0114dcb`) exactly matches the local
candidate. Runtime version stays at 0.9.2 until a release is prepared.

Local commands run from `beta/`, each **Passed**, exit 0:

- `.venv/bin/ruff format landwolf/config.py landwolf/recovery.py tests/test_gmail_recovery.py`
- `.venv/bin/ruff format --check landwolf tests scripts`; `npm run format:check`
- `.venv/bin/ruff check landwolf tests scripts`; `npm run lint`
- `.venv/bin/mypy landwolf`; `npm run typecheck`
- `.venv/bin/pytest -q tests/test_gmail_recovery.py tests/test_recovery.py tests/test_account_profile.py`
  — 48 tests
- `npm run test:unit` — 16 tests
- `.venv/bin/pytest -q -m 'not browser'` — 488 tests, 74 browser cases deselected
- `npm run build`; `.venv/bin/python -m build`;
  `.venv/bin/python scripts/check_package.py`
- `.venv/bin/bandit -r landwolf`; `.venv/bin/pip-audit --local --skip-editable`;
  `npm audit --audit-level=moderate`; `npm run secrets`
- Repository root: `git diff --check`; `git status --short` — clean after commit.

Two existing Starlette deprecation warnings remain. All 16 added tests use a
synthetic SMTP transport; no real mailbox credential or reset token was exposed.
They cover TLS verification, sender/reply-to/recipient, execution off the event
loop, both reset API paths, one-use tokens/session revocation, invalid credentials,
authentication/TLS/network failures and rejected recipients.

Hosted [candidate gates](https://github.com/lupu-spec/Landwolf/actions/runs/37998341311)
**Passed** on the exact published code commit. In repository-required order, all
local commands above also passed there, plus `uv sync --frozen --dev`, `npm ci`,
`.venv/bin/playwright install --with-deps chromium webkit`,
`.venv/bin/python scripts/check_postgres.py`,
`.venv/bin/python scripts/check_restore.py` (exact 29-table restoration), and
`.venv/bin/pytest -q -m browser` (74 Chromium/WebKit tests, 373.51 seconds).
PostgreSQL checks used only the disposable `landwolf_ci` service. Separate legacy
`PYTHONPATH=. pytest -q` **Passed**, 53 tests, in
[run 37998340831](https://github.com/lupu-spec/Landwolf/actions/runs/37998340831).
Release Preflight **Passed** in run 37998340688.
Final diff/security review found no credentials, new dependencies, arbitrary SMTP
hosts, untrusted recipient overrides, database migration or privilege changes.
The follow-up verification-document commit changes no executable code.

**Not run:** live Gmail delivery, inbox-link completion and deployment. The support
Google account app password must be entered securely into Render first. Current
production `/api/session` independently reports `email_delivery_enabled=false`;
`/api/version` remains v0.9.2, commit `356b64ad4a6d6694bd764dd0ec0ff0f6ee942774`.
The service remains Starter with automatic deploy disabled. The existing free
staging service blocks SMTP ports; no upgrade or network change was performed.
No environment variables were changed. Full credential setup and safe activation
order are in [Gmail recovery](GMAIL_RECOVERY.md).

## v0.5.0 — research decisions, live — 2026-10-05

Runtime `c333667f6a66b5dae870738387d01755f9ba485c` adds private property/Hunt research, prioritized
questions, shared planning briefs, cost stress and reversal comparisons, recorded
pause/reconsideration history and printable packets. Schema 9 adds two private
research tables; existing billing, persistent sessions and owner-only coverage
remain in place. No paid provider or additional infrastructure was introduced.

**Passed:** formatting, lint, types, 395 backend tests, 9 frontend tests,
53 legacy tests, frontend/Python builds and package checks, Bandit, both dependency
audits, secretlint, lock/install verification and eight implemented live listing
adapters against an isolated database. Final hosted CI 37278173446 also passed
all 36 Chromium/WebKit tests and PostgreSQL/23-table backup/restore. **Failed locally:**
browser download/launch and the direct production JSON probe; hosted checks supply
the passing browser and production HTTPS evidence. Earlier hosted failures caught
an accessible-label defect and a print-hook test setup error; both were corrected
without weakening assertions, and the complete suite subsequently passed.

After explicit publication approval, PR #20 was merged. Staging deployment
`dep-db1l7sbncjis73f9qhpg` became live at 07:39:25 UTC and passed hosted run
37278867596. The exact commit was then promoted as production deployment
`dep-db1l9hh42hec73d7mj5g`, live at 07:42:50 UTC. Hosted run 37278849695 passed
exact identity/HTTPS/health, payment mode, four customer journeys and persistent
session/cache/logout checks. Production remains protected by live billing and
owner-only coverage authorization. No real subscriber was charged or impersonated.
See [every command, retained failure, live evidence and limit](RESEARCH_DECISIONS_RELEASE.md).

## v0.4.0-beta.4 — visible Hunt saving, 2026-09-28

The creation form explicitly labels its save action and the persistent Hunt list.
Successful creation and editing now confirm the saved destination; browser
regression assertions check the creation, saved, and edit labels at 390px and
1280px, along with the existing API save and retry journey.

**Passed locally:** `npm run format`, Ruff format check, `npm run format:check`,
Ruff lint, `npm run lint`, mypy, `npm run typecheck`, `npm run test:unit`
(7 passed), `.venv/bin/pytest -q -m 'not browser'` (286 passed), `npm run build`,
Python build/package check, Bandit, pip-audit, npm audit, secretlint,
`uv lock --check`, and `git diff --check`.

**Failed locally:** `.venv/bin/pytest -q -m browser -k test_hunt_browser_flow`
could not launch Chromium because the executable is absent. Hosted CI exercised
the browser, PostgreSQL, restore, root test and release preflight before
deployment. Live source sync was not repeated for this wording-only change.

**Passed hosted:** [beta gates](https://github.com/lupu-spec/Landwolf/actions/runs/36500138618)
completed all required steps, including browser, PostgreSQL integration, restore,
package and security. [Root test](https://github.com/lupu-spec/Landwolf/actions/runs/36500138690)
and [release preflight](https://github.com/lupu-spec/Landwolf/actions/runs/36500138656)
passed. PR #7 merged as `834f92ea276c29dd5c98fd5cc2de6b77621e3aea`.
Render deployment `dep-datft6dg1s2s7397ooq0` became live at 23:57:02 UTC.
Direct HTTPS `/api/version` returned `0.4.0-beta.4` and the exact commit;
`/api/health` returned `ok`, and the served HTML contained the save CTA and
saved-list heading. Production was not deployed. A direct production HTTPS
request from this workspace returned a network intermediary's “Site Unavailable”
page; hosted smoke supplies the independent production check.

## v0.4.0-beta.3 — Hunt result cards, 2026-09-28

Individual result cards now display the listing title, acreage, source price
meaning, location and a thumbnail. The app's existing approved-image policy and
default image handle absent, disallowed and failed URLs. Confirmed results omit
fit badges and repeated eligibility prose; records needing review retain their
specific evidence gaps. The backend continues using the same score for in-app
change checks. New API and browser regressions cover image provenance, fallback,
mobile layout and plain titles.

**Passed locally:** `npm run format`; Ruff format/check/lint; Prettier, ESLint,
mypy and TypeScript; `npm run test:unit` (7 passed);
`.venv/bin/pytest -q -m 'not browser'` (286 passed); `npm run build`;
`.venv/bin/python -m build`; `.venv/bin/python scripts/check_package.py`;
`.venv/bin/bandit -r landwolf -q`; `.venv/bin/pip-audit --local --skip-editable`;
`npm audit --audit-level=moderate`; `npm run secrets`; `uv lock --check`;
`git diff --check`. The exact Ruff/Prettier/ESLint/mypy/TypeScript invocations
are the required commands in `beta/AGENTS.md` and GitHub beta CI.

**Failed locally:** `.venv/bin/pytest -q -m browser -k
test_hunt_result_photos_and_plain_titles` could not launch because Chromium is
absent. An initial fixture run accidentally used an image URL as the SQLite URL;
the fixture was corrected and reached the browser-launch gate on rerun.
**Not run locally:** PostgreSQL integration/restore, full browser suite, legacy
root environment, and live source sync. Hosted CI supplied the release gates.

**Passed in hosted CI:** [beta run 116](https://github.com/lupu-spec/Landwolf/actions/runs/36483381497)
completed the required browser, PostgreSQL integration, restore, packaging and
security gates. The separate [root test](https://github.com/lupu-spec/Landwolf/actions/runs/36483381503)
and [release preflight](https://github.com/lupu-spec/Landwolf/actions/runs/36483381545)
passed. The 390px and 1280px Hunt screenshots were inspected: titles are plain,
the review card keeps its missing-fact reason, the default image appears where
needed, and the card layout has no horizontal overflow. The browser regression
also asserted an approved image preview, a broken link fallback, an absent link
fallback and a disallowed link fallback.

Render deployed merge commit `19623b48ffc3ff4c97223feb8109cf7885b00cdc` as
`dep-datddlfavr4c73d3pvng`, live at 2026-09-28 21:07:29 UTC. Direct HTTPS
`/api/version` reports `0.4.0-beta.3` and that commit; `/api/health` reports
`ok`. Production was not deployed. Images remain limited to approved source URLs;
Hunt inventory coverage is still partial and alerts remain in-app on demand.

## v0.4.0-beta.2 — Hunt simpler form, 2026-09-28

The Hunt form now defaults to state, acreage band and optional budget, with an
automatic name. Advanced fields preserve county, coordinate radius, custom range,
sale mode and price-per-acre editing. Quick starters, automatic results, cancel
editing and failure retry support the journey. Existing multi-state and preferred
acreage settings survive edits when the corresponding simple criteria are unchanged.
Browser coverage includes mobile/desktop, invalid acreage, conflicting geography,
server failure with retained input, retry, cancel and auction budget wording.

**Passed:** `npm run format`, `.venv/bin/ruff format --check landwolf tests scripts`,
`npm run format:check`, `.venv/bin/ruff check landwolf tests scripts`,
`npm run lint`, `.venv/bin/mypy landwolf`, `npm run typecheck`,
`npm run test:unit` (7 passed), `.venv/bin/pytest -q -m 'not browser'`
(286 passed), `npm run build`, `.venv/bin/python -m build`,
`.venv/bin/python scripts/check_package.py`, `.venv/bin/bandit -r landwolf -q`,
`.venv/bin/pip-audit --local --skip-editable`, `npm audit --audit-level=moderate`,
`npm run secrets`, `uv lock --check`, `git diff --check`.

**Failed locally:** `.venv/bin/pytest -q -m browser -k test_hunt_browser_flow`
could not launch because the Playwright Chromium executable is absent. Earlier
attempts had also hit socket/proxy restrictions; the API, package and audit reruns
above resolved those earlier gaps. **Not run locally:** PostgreSQL integration,
restore, full browser suite, legacy tests and live source sync. Hosted CI is the
release gate for those checks. This documentation also restores historical verification
text accidentally truncated by the previous deployment-ledger commit.

**Passed in hosted CI:** [beta run 112](https://github.com/lupu-spec/Landwolf/actions/runs/36412882516)
completed the full required sequence, including `.venv/bin/python scripts/check_postgres.py`,
`.venv/bin/python scripts/check_restore.py`, `.venv/bin/pytest -q -m browser`,
package validation and all security scanners. The separate root `PYTHONPATH=. pytest -q`
and release preflight jobs passed. The phone (390px) and desktop (1280px) Hunt
screenshots were inspected; no horizontal overflow or hidden main controls appeared.

Render deployed merge commit `d53dadee4f1e0b50d8513ea31e254e82479ea440` as
`dep-dat4ist9fdbs73flugo0`, live at 2026-09-28 11:04:10 UTC. The HTTPS
`/api/version` reports `0.4.0-beta.2` and that commit; recent Render error logs
were empty. Production was not deployed. Public inventory coverage remains partial,
city/ZIP geocoding is not added, and Hunt notifications remain in-app on demand.

**Passed:** [hosted HTTPS smoke](https://github.com/lupu-spec/Landwolf/actions/runs/36413634232)
at 11:06:26 UTC confirmed beta version/commit, health `ok`, updated Hunt markup and
branding asset integrity; it also confirmed production remained on v0.3.3. The
live-smoke workflow now accepts beta version suffixes and runs for staging ledger
updates. Its YAML and embedded Python syntax check passed locally. Direct local
HTTPS reads were intermittent (version succeeded; a health request timed out),
so the successful hosted checks supply the final health evidence.

**Failed, pre-existing/unrelated:** `.github/workflows/release.yml` reports a
configuration failure without running jobs (run 36413633091). Its legacy
`post_deploy_smoke` and `release_healthy` blocks are outside `jobs`; that file was
last changed in `da59d34` and was not used for this Render beta release. The active
beta, legacy test, release-preflight and live-smoke gates all passed. Live source
sync was not repeated for this UI-only release; no new source-availability claim
is made.

## v0.4.0-beta.1 Hunt candidate — 2026-09-28

The isolated beta candidate adds revisioned Hunts and schema v5. Six Hunt tests
cover score arithmetic, unknown versus failed facts, price semantics, geography
validation, account isolation, repeat checks, and migration from v4. A hosted
browser journey is added for create, review, and pause. Render deployed merge commit `57663a20bd148525bd5515ce28c027e90751791a` to the isolated beta as `dep-dasuvf0jo6nc73didk8g`; it became live at 2026-09-28 04:41:23 UTC.

Local **Passed**: `uv sync --frozen --dev`; `uv lock --check`; `npm ci`;
Ruff format/lint; mypy; Prettier, ESLint, TypeScript; four Node unit tests;
`.venv/bin/pytest -q -m 'not browser'` (286 passed; 19 browser tests deselected);
`npm run build`; Python build and package check; Bandit; pip-audit; npm audit;
secretlint; `git diff --check`. The final focused Hunt suite passed six tests.

Local **Not run**: PostgreSQL disposable integration and backup/restore (no local
CI PostgreSQL service), browser tests (Playwright archive download returned a
truncated file; system dependency installer lacked privileges), live source sync,
and legacy root tests (separate environment). Hosted run 105 passed the browser, PostgreSQL integration, disposable backup/restore, package, and security gates. The isolated beta page visibly reports v0.4.0-beta.1, and no recent Render application errors were found.

The implementation limits and deferred email/scheduler/parcel work are recorded
in [HUNT_BETA.md](HUNT.md). Production remains on v0.3.3.

## v0.3.3 source refresh reliability — 2026-09-27 (deployed)

Live public-source validation ran against a disposable SQLite catalog, never a
production database. All eight automated sources completed: MnDOT 4, Arkansas 0
(no upcoming catalog entries), Texas GLO 31, USDA 19, Treasury 20, IRS 7, Alaska
170 and Michigan 8 records. The refresh preserves the existing snapshot if a
publisher response later fails validation.

The repair accepts GLO's optional unheaded promotion cell, Treasury's valid
two-letter state abbreviations while excluding non-50-state records, and IRS's
current slug identifiers/unannounced notices without accepting unreviewed URL or
filter contracts. It also serializes catalog writes and records a bounded source
failure reason. Tests cover each new parser variation.

Local format, lint, type, targeted regression, frontend unit/build, package,
Bandit, pip-audit, npm audit and secretlint gates passed. The broad Python suite
was started but did not complete locally after its initial progress, so it is not
claimed as passed; hosted CI remains required for the full suite, PostgreSQL,
backup/restore and browser gates.

Render deployed the exact v0.3.3 commit to staging (`dep-daspmbgjo6nc73cro8g0`)
and production (`dep-daspn8p7lnhs73a8mqk0`), with schema-v4 startup completing in
both environments. The services' automatic source refresh runs after startup; no
source-refresh failure was logged during the observed deployment window.

## v0.3.2 image fallback — 2026-09-27 (deployed)

The owner-provided 1536 × 1024 LandWolf “No Photo Available” artwork is bundled
at `/assets/no-photo-available.png`. The shared card/detail photo component uses it
for absent or disallowed image URLs and for allowed URLs whose image request fails.
Actual official source images remain displayed when available. A Chromium browser
regression checks both fallback paths and detail view at 390px and 1440px.

Local `uv sync --frozen --dev` and `npm ci` completed. Ruff formatting/lint, mypy,
Prettier, ESLint, TypeScript, four Node unit tests, 275 non-browser pytest cases,
bundle build, wheel/source package check, Bandit, pip-audit, npm audit, secretlint,
and `git diff --check` passed. Local Chromium installation failed because the
browser archive download was truncated, so the local browser test did not run.
The [hosted beta gate](https://github.com/lupu-spec/Landwolf/actions/runs/36349823669)
passed its full matrix, including Chromium browser journeys, PostgreSQL integration,
backup/restore, and security checks on runtime commit
`9a738e4965277c0bc83a4dbb72cff0425e57a1d7`.

Render reported the exact revision live in beta as `dep-daso5t7pn0mc7399i94g`
and production as `dep-daso7c0473hc739772b0`. Application startup and schema-v4
readiness appeared in both logs. Independent requests from this workspace were
blocked by its network/browser policy. A separate
[hosted HTTPS smoke check](https://github.com/lupu-spec/Landwolf/actions/runs/36350363603)
passed for production, `www`, and beta version endpoints, confirming v0.3.2 and
the runtime commit, and matched the downloaded fallback PNG to the supplied file.

## Permanent Saved feature removal — 2026-09-19 (deployed)

The owner explicitly requested removal and then confirmed: “Delete it permanently
and push to production.” This supersedes the earlier request to retain saved data.
Removed Saved navigation, card/detail/research Save buttons, manual record forms,
saved search filtering, Saved API routes, serializers and ORM models. Source
address/coordinate handoff, manual Research, sessions and deal scenarios remain.
The source-location helper moved to `landwolf/locations.py`.

Schema v3 permanently drops `lw2_saved_records` and `lw2_saved_properties` in one
transaction, without copying or archiving their data. Fresh databases create neither
table. v1/v2 upgrades and repeated runs are supported; unknown schemas stop before
DDL. No CASCADE is used. Accounts, sessions, listings and source status remain.
Old images are incompatible after migration; use a schema-v3 fix-forward release.
Provider-wide backups retain their existing retention; unrelated database backups
are not purged by this feature removal.

Obsolete feature tests were replaced with absent-route/filter/payload assertions,
v1/v2 deletion and repeat-run checks, preservation and atomic rollback checks.
Browser tests now check absent Save controls/requests at desktop/mobile sizes,
direct address/coordinate Research, source-address prefill with review, reset,
reload, search failure/retry and the existing scenario/map/authentication flows.

Local results (commands from beta unless noted):

| Command | Result |
| --- | --- |
| `.venv/bin/ruff format landwolf tests scripts`; `npm run format` | Passed |
| `.venv/bin/ruff format --check landwolf tests scripts`; `npm run format:check` | Passed |
| `.venv/bin/ruff check landwolf tests scripts`; `npm run lint` | Passed |
| `npm run typecheck`; `.venv/bin/mypy --no-incremental --cache-dir=/dev/null landwolf` | Passed |
| `.venv/bin/mypy landwolf` | Failed, existing local internal cache error, exit 2; hosted canonical gate required |
| `npm run test:unit` | Passed, 4 tests |
| `.venv/bin/pytest -q tests/test_saved_removal.py tests/test_domains.py tests/test_search.py` | Passed, 76 tests |
| `.venv/bin/pytest -q -m 'not browser'` | Passed, 233 tests; 6 browser cases deselected |
| `.venv/bin/python scripts/check_postgres.py` | Failed locally, disposable database unavailable, exit 1; hosted gate required |
| `npm run build`; `.venv/bin/python -m build`; `.venv/bin/python scripts/check_package.py` | Passed; retired implementation excluded from wheel |
| `.venv/bin/pytest -q -m browser` | Failed locally, 6 launch failures because Chromium executable is absent, exit 1; hosted gate required |
| `.venv/bin/bandit -r landwolf`; `.venv/bin/pip-audit --local --skip-editable`; `npm audit --audit-level=moderate`; `npm run secrets` | Passed, no findings |
| `git diff --check`; `git status --short` (root) | Passed, expected changes only |
| `.venv/bin/pytest -q` (root) | Failed, legacy environment absent, exit 127 |

An initial test collection failure (shared migration-fixture import) and formatting
findings were corrected before the successful local suite. No verification gate
was weakened. Security review found no new dependencies or secrets, no SQL built
from untrusted input, and no changes to auth/CSRF/host/origin protections. Database
deletion is limited to the two explicitly retired tables.

**Hosted gates passed** on runtime commit
`5f65178540e24f10f49530dbd6ad14d6a9809264`:
[push run 35472690390](https://github.com/lupu-spec/Landwolf/actions/runs/35472690390),
job `105976434729`; PR run `35472692824` / job `105976441808` also passed.
All rebuilt-app canonical commands passed, including `.venv/bin/mypy landwolf`,
`.venv/bin/python scripts/check_postgres.py` against disposable PostgreSQL 18,
and `.venv/bin/pytest -q -m browser` (6 journeys). **243 tests passed:** 233 Python,
4 frontend and 6 Chromium. PostgreSQL migration checks confirmed both retired
tables absent, with pre-existing accounts/sessions/listings unchanged. Packaging,
format/lint/types, security, secret scanning and diff checks passed.

CI screenshot artifact `10593300843` was downloaded and hash-verified:
`0cf32fe1f6f9a8556b11ebb6e2d4b07fce49196487dc568ac563dede8ce51604`.
Mobile Explore and Research screenshots were inspected; Saved controls are absent,
source handoff/manual Research remain usable, and the logo/theme are retained.
Screenshots and browser tests use synthetic upstream records.

**Production deployment `dep-dangjc142hec73eebq10` is live** on the existing service,
serving the exact tested commit. Started 22:16:16 UTC; live **22:16:55 UTC**.
At 22:16:40 UTC the predeploy migration logged:
“Beta schema version 3 ready; retired Saved tables removed; accounts, sessions and
source listings preserved”. No replacement service/database, pricing change or DNS
edit occurred. The v3 migration is the only production database change.

Live command `.venv/bin/python -u /workspace/scratch/bae2278276c6/landwolf-removal-production-smoke.py`
passed (exit 0). Before deployment it created one synthetic QA account/session and
two disposable saved records; credentials stayed in process memory. After deployment:

- The existing session remained authenticated; the same credentials still worked
  after logout/login. QA session was revoked; account remains, credentials discarded.
- Database health returned 200 and payments remain disabled.
- All six retired Saved method/path combinations returned 404 for that authenticated
  session; the obsolete saved-only filter returned 422.
- Search, property detail/source coordinates and all-50-state coverage remained
  accessible; responses contain no saved state.
- HTML/JavaScript/CSS exactly match the tested build and return `no-cache` headers.

Deployed SHA-256:

- HTML: `54d2863c008570c0d6143b9c67ded543d6604b6a242478186b84fd2b633fb031`
- JavaScript: `e81ce77b1a211ab220258397371b1f6840a0a563a7fbc5baec19a10b758d68a5`
- CSS: `f44c92095eed9f26ad61ea8d5b995c9dc6c798253b6d027ffa0c2131fa5e46f2`

The platform sign-in page was reloaded and inspected in the cloud browser; its
copy now describes search/research/scenarios. Authenticated UI verification ran
in hosted Chromium; production authenticated checks used HTTPX. Render's warning/error
log query for 22:16:55–22:19:02 UTC returned no entries. A direct production
SQL metadata query could not connect (connector SSL/TLS-required/EOF failure); no
database allowlist/security setting was changed. Production deletion evidence is
the successful transactional v3 predeploy migration, its log and healthy v3 runtime.
`landwolf.ai/api/health` and `www.landwolf.ai/api/health` again timed out from this
environment after deployment; custom-domain reachability remains **unverified**.

Separate legacy CI remains **Failed**: job `105976442217` / run `35472692933`
cannot import `investment_engine`; job `105976442094` / run `35472692901` cannot
import `numpy`. These failure logs were read and are unrelated to the rebuilt app.

## Explore Save and Research → Saved navigation — 2026-09-19 (deployed)

Triage found Save below each card's photo/details, navigation preserving the prior
scroll position and keyboard focus, and stale Explore cards surviving a failed
Saved request. The Research control already had a click handler; a missing handler
was not established as the cause. The platform production bundle matched the prior
release. No authenticated production browser reproduction was available.

The patch moves the labeled Save button above the photo, shares one navigation
handler between Research's button and the Saved tab, focuses the destination
heading and scrolls to the top, clears prior results while loading, and provides
an explicit retry on failure. HTML/assets now revalidate on requests. Account data,
database schema, source adapters, payments and deal calculations are unchanged.

**Regression established before the runtime patch:** test-only commit
`7f7a0b8a00af8c74a36e299d522c8a45e5defc97`, hosted
[run 35471185769](https://github.com/lupu-spec/Landwolf/actions/runs/35471185769),
job `105972320917`: two new desktop/mobile cases failed at the assertion that Save
must be at the top of the card; the five prior browser journeys passed. The new
cases also exercise the exact Research button, heading visibility/focus, selected
Saved tab, saved-record rendering, empty Saved, failed load and successful retry.
The manual-property journey now clicks that same Research button after saving.

Local command results after the runtime patch (exit 0 unless specified):

| Command from beta unless noted | Result |
| --- | --- |
| `.venv/bin/ruff format landwolf tests scripts`; `npm run format` | Passed |
| `.venv/bin/ruff format --check landwolf tests scripts`; `npm run format:check` | Passed |
| `.venv/bin/ruff check landwolf tests scripts`; `npm run lint` | Passed (initial long test line corrected) |
| `.venv/bin/mypy landwolf` | Failed, existing local mypy internal error, exit 2 |
| `.venv/bin/mypy --no-incremental --cache-dir=/dev/null landwolf`; `npm run typecheck` | Passed |
| `npm run test:unit`; `.venv/bin/pytest -q -m 'not browser'` | Passed, 4 Node and 235 Python tests |
| `.venv/bin/python scripts/check_postgres.py` | Failed locally, disposable database unavailable, exit 1; hosted gate required |
| `npm run build` | Passed |
| `.venv/bin/pytest -q -m browser` | Failed locally, Chromium executable absent; 7 launch failures, exit 1; hosted gate required |
| `.venv/bin/python -m build`; `.venv/bin/python scripts/check_package.py` | Passed |
| `.venv/bin/bandit -r landwolf`; `.venv/bin/pip-audit --local --skip-editable`; `npm audit --audit-level=moderate`; `npm run secrets` | Passed, no findings |
| `git diff --check`; `git status --short` (root) | Passed, expected changes only |
| `.venv/bin/pytest -q` (root) | Failed, legacy environment missing, exit 127 |

Diff security review: labels remain text nodes, authentication/ownership/CSRF
checks are unchanged, and API responses retain `Cache-Control: no-store`.
No dependencies, credentials, private records or infrastructure access rules changed.

**Hosted final gates passed on runtime commit
`7943395e09e15a9fdf41de4192681ff3bddc77c7`:**
[push run 35471440084](https://github.com/lupu-spec/Landwolf/actions/runs/35471440084),
job `105973005074`; PR run `35471441912` / job `105973009978` also passed.
All canonical commands listed above passed in the hosted environment, including
`.venv/bin/mypy landwolf`, `.venv/bin/python scripts/check_postgres.py` against
disposable PostgreSQL 18 and `.venv/bin/pytest -q -m browser` (7 journeys).
**246 tests passed**: 235 Python, 4 frontend and 7 Chromium journeys. The package,
format/lint/types, dependency audits, Bandit, secret scan and diff gates passed.
No gates were weakened. Artifact `10593085071` was downloaded and its SHA-256
`215789eb844406cbcc49988fd36be5054fbb5887c72dc8134c4b29dc96b9047d`
verified. Reviewed desktop/mobile Explore and mobile Research→Saved screenshots:
Save is above each photo, Saved has a selected tab and visible heading, and the
original logo/theme remain. These screenshots use explicitly synthetic test data.

**Production:** Render deployment `dep-dang76ek1f9s738kn5ng` serves that exact
runtime commit; started 21:50:17 UTC, live **21:50:59 UTC**. The predeploy log at
21:50:45 UTC confirms schema v2 ready with existing records preserved. No database
migration or replacement was needed for this UI patch.

Command `.venv/bin/python /workspace/scratch/bae2278276c6/landwolf-nav-production-smoke.py`
passed (exit 0) against `https://landwolf-free-beta.onrender.com`. It verified:

- Database health 200, payments disabled, API `Cache-Control: no-store`.
- HTML, JavaScript and CSS exactly match the local production build and carry
  `Cache-Control: no-cache` to revalidate stable filenames after deployment.
- Anonymous Saved access returns 401; a fresh synthetic QA account can save a
  real source listing and a manually entered public address; both appear in Saved.
- Both records and the address survive logout/login. Cleanup removed both QA
  saves and revoked the session. The QA account remains; credentials were discarded.

Deployed SHA-256:

- HTML: `6ca6b95dabeffccaa6ef159792f558fdeab0f18615631ded459da6d128d704b6`
- JavaScript: `0a22cdb562315f7a96b3a938c93d2bb6dd3a47cd20b6ec4a1b8b44cec9783e8e`
- CSS: `3d9b71236b9c38c96407f88b3c40659211c32d4d610fe9a7fb2990ecd9074795`

The production cloud-browser sign-in page loaded after deployment. Authenticated
button clicks were verified in hosted Chromium, not in the production cloud browser.
Render's warning/error log query for 21:50:59–21:53:00 UTC returned no entries,
covering the first two minutes after the deployment became live.
**Custom domains remain unverified:** root/assets requests timed out or returned
502 before deployment; both `landwolf.ai/api/health` and `www.landwolf.ai/api/health`
timed out after deployment. This does not establish an outage for other clients.
Render Dashboard domain inspection required a new sign-in and was not completed;
no DNS records were changed.

Unrelated legacy CI remains **Failed**: run `35471441923` / job `105973009998`
cannot import `investment_engine`; run `35471441922` / job `105973010099` cannot
import `numpy`. Actual failure logs were inspected. The rebuilt application's
passed gates do not mean all repository workflows pass.

## Saved property persistence revision — 2026-09-19 (deployed and live API verified)

Implemented prominent Save actions, manually entered private saved properties,
account-persistent research addresses/coordinates, cross-feed address handoff,
revision conflict checks, and an additive v1 → v2 database migration. The old
frontend address test moved to five server-side source-location cases alongside
new persistence/security tests; the obsolete frontend helper was removed.
No source adapters or deal equations were changed.

**Production outcome:** Runtime commit `08066fa3c41a0ba9ab535e0bc023f1549d952058`
is live on the existing Render service. Deployment `dep-danfms3bc2fs73e8iq7g`
started at 21:15:28 UTC and became live at **21:16:21 UTC**. The predeploy log at
21:16:07 UTC records “Beta schema version 2 ready; existing records preserved”.
No service/database replacement, account reset, billing change or DNS change occurred.

**Hosted gates passed after the test-locator correction:**
[push run 35469711430](https://github.com/lupu-spec/Landwolf/actions/runs/35469711430),
job `105968325037`; the corresponding PR run `35469713083` also passed. Exact commands
are in the local table below and `.github/workflows/beta.yml`. Hosted results:

- `.venv/bin/ruff format --check landwolf tests scripts`, `npm run format:check`,
  `.venv/bin/ruff check landwolf tests scripts`, `npm run lint`,
  `.venv/bin/mypy landwolf`, `npm run typecheck`: **Passed**.
- `npm run test:unit`: **Passed**, 4 tests; `.venv/bin/pytest -q -m 'not browser'`:
  **Passed**, 235 tests; `.venv/bin/python scripts/check_postgres.py`: **Passed**
  on disposable PostgreSQL 18, including the v1 migration, repeat migration, old
  bookmark retention, manual-save retries and location updates.
- `npm run build` and `.venv/bin/pytest -q -m browser`: **Passed**, all 5 journeys.
  The new mobile journey checks a visible Save button, source-address prefill,
  no automatic address research, edited location persistence after reload,
  manual save failure/retry, manual address/coordinate round trips, and removal.
- `.venv/bin/python -m build`, `.venv/bin/python scripts/check_package.py`,
  `.venv/bin/bandit -r landwolf`, `.venv/bin/pip-audit --local --skip-editable`,
  `npm audit --audit-level=moderate`, `npm run secrets`, `git diff --check`, and
  `git status --short`: **Passed**. No known vulnerabilities or secret findings.

**244 tests passed**, plus the PostgreSQL integration script. CI artifact
`10592516871` was downloaded and its SHA-256 verified before inspecting the mobile
Saved, Research and sticky detail-action screenshots. Logo/theme retained; buttons
and saved locations visible; browser assertions found no horizontal overflow.

**Live API smoke passed**, command `.venv/bin/python - <<'PY'` with an HTTPX client
against `https://landwolf-free-beta.onrender.com` (exit 0). It checked health 200,
payments disabled, new HTML controls, unauthenticated Saved 401, fresh QA registration,
saving a real source listing, updating its private research coordinates without
changing the source coordinates, creating/retrying a manual address save, and both
saved records surviving sign-out/sign-in. Cleanup removed both QA saved records and
revoked the session; the synthetic QA account remains. No existing account was used.
Deployed browser assets exactly matched the locally built assets:

- `app.js`: `1d49f8a0653adbf13591664c9fef7b81c56aa7d15fbcb94631e27b779b81ac0a`
- `styles.css`: `ab4118c01d5ba1adccd43329afc810d969cdf5208acf0f4d0e4e8ddbba9a06e7`

**Remaining limitations:** Live browser inspection confirmed the platform-hosted
sign-in page, but no authenticated cloud-browser production journey ran; that UI
flow passed in hosted Chromium with synthetic data. Custom-domain HTTP health
checks timed out for `landwolf.ai` and `www.landwolf.ai`; the cloud browser showed
a connection-refused 502 for the apex. This does not establish an outage for users.
Google DNS-over-HTTPS returned apex A `216.24.57.1`, while `www` still resolves via
CNAME `landwolf-mw8m.onrender.com` (the old host). The desired `www` CNAME is
`landwolf-free-beta.onrender.com`; no registrar record was changed in this patch.
The postdeploy Render warning/error log query failed because Render's Loki log
service returned 502/503, so an error-free production log scan is **not verified**.
Direct production SQL inspection was also unavailable as described below.

Separate legacy workflows remain **Failed**, unrelated to the isolated rebuild:
run `35469713082` / job `105968329735` cannot import `investment_engine`, and
`35469713084` / job `105968329764` cannot import `numpy`; their actual logs were read.
Do not describe the entire repository's CI as passing.

Observed local commands after implementation:

| Command (from beta unless noted) | Result |
| --- | --- |
| `.venv/bin/ruff format landwolf tests scripts`; `npm run format` | Passed, formatting applied |
| `.venv/bin/ruff format --check landwolf tests scripts`; `npm run format:check` | Passed |
| `.venv/bin/ruff check landwolf tests scripts`; `npm run lint` | Passed after correcting unused/unsorted imports |
| `npm run typecheck` | Passed |
| `.venv/bin/mypy landwolf` | Failed: generated cache SQLite database malformed |
| `.venv/bin/mypy --no-incremental --cache-dir=/dev/null landwolf` | Passed, 16 source files |
| `npm run test:unit` | Passed, 4 tests |
| `.venv/bin/pytest -q tests/test_saved.py tests/test_search.py` | Passed, 31 tests |
| `.venv/bin/pytest -q -m 'not browser'` | Passed, 235 tests; 5 browser tests deselected |
| `.venv/bin/python scripts/check_postgres.py` | Failed locally: disposable `landwolf_ci` URL unavailable; hosted gate required |
| `npm run build` | Passed |
| `.venv/bin/pytest -q -m browser` | Failed: Chromium executable absent; all 5 failed before browser launch |
| `.venv/bin/python -m build`; `.venv/bin/python scripts/check_package.py` | Passed |
| `.venv/bin/bandit -r landwolf` | Passed, no findings |
| `.venv/bin/pip-audit --local --skip-editable`; `npm audit --audit-level=moderate` | Passed, no known vulnerabilities |
| `npm run secrets` | Passed |
| `git diff --check`; `git status --short` (root) | Passed; expected patch files only |
| `.venv/bin/pytest -q` (root legacy environment) | Failed: root test environment absent, exit 127 |

Render read-only preflight confirms the existing service uses the rebuild branch,
manual deploys, and `python -m landwolf.cli init-db` before deploy. The connector's
read-only production PostgreSQL query failed with an SSL/TLS connection error;
no production values or records were read or changed. No database allowlist was
relaxed. Hosted PostgreSQL/Chromium and production verification were pending at
this initial checkpoint; final results are recorded above.

First hosted run on `0509feac` ([35469543136](https://github.com/lupu-spec/Landwolf/actions/runs/35469543136))
passed format, lint, types, 235 Python tests, 4 frontend tests and the PostgreSQL 18
migration/persistence check. Four existing Chromium journeys passed. The new
journey stopped at its first save assertion because its locator kept looking for
the old accessible name after a successful save changed it to “Remove saved
property”. The assertion now targets the saved-state name and still requires
`aria-pressed=true`; no test or assertion was removed. The fresh hosted run above
then passed the complete new journey.

## Production release — property workflows (2026-09-19)

Runtime commit `866ff7dbdb07a219980f5cff3b5f598a73f54ad8` was pushed to
`codex/landwolf-beta-rebuild`, verified in hosted CI, then manually deployed to
the existing `landwolf-free-beta` service (`srv-dak1lvh42hec73blur00`).
Render deployment `dep-daneslbm8hqs73b3gha0` became **live at 20:20:21 UTC**.
The code push did not auto-deploy: Render's `autoDeploy=no`, trigger `off`, and
PR previews were confirmed off before pushing. No new Render service/database,
database reset, migration, billing change, or DNS change was made.

### Hosted gates — passed for the deployed commit

The missing Chromium and disposable PostgreSQL infrastructure was provided by
GitHub Actions, not by bypassing this workspace's package-install restrictions.
Local package installation remains restricted; local browser checks remain unavailable.
The isolated runner started PostgreSQL 18 and installed Chromium with its OS dependencies.

[Push run 35466903356](https://github.com/lupu-spec/Landwolf/actions/runs/35466903356),
job `105960801784`, completed successfully. The rebuilt-app PR run
`35466905035`, job `105960806899`, also succeeded.
These exact commands ran successfully in the push job:

| Commands (from beta/) | Observed result |
| --- | --- |
| `pip install uv==0.12.11`; `uv sync --frozen --dev`; `npm ci`; `.venv/bin/playwright install --with-deps chromium` | Passed: isolated locked environments and browser installation. |
| `.venv/bin/ruff format --check landwolf tests scripts`; `npm run format:check` | Passed. |
| `.venv/bin/ruff check landwolf tests scripts`; `npm run lint` | Passed. |
| `.venv/bin/mypy landwolf`; `npm run typecheck` | Passed. |
| `npm run test:unit` | Passed: 5 frontend arithmetic/location/filter tests. |
| `.venv/bin/pytest -q -m 'not browser'` | Passed: 212 tests; 4 browser tests reserved for the next gate. |
| `.venv/bin/python scripts/check_postgres.py` | Passed against disposable `landwolf_ci`: authentication, nationwide JSON filters, nulls, dates, pagination and saves. |
| `npm run build`; `.venv/bin/pytest -q -m browser` | Passed: 4 Chromium journeys, including save failure/retry, synchronized saved state, zero defaults/acknowledgment, bid overrides, research handoffs, independent filters and mobile layout. |
| `.venv/bin/python -m build`; `.venv/bin/python scripts/check_package.py` | Passed: wheel/source archive and required runtime/source/test assets. |
| `.venv/bin/bandit -r landwolf`; `.venv/bin/pip-audit --local --skip-editable`; `npm audit --audit-level=moderate`; `npm run secrets` | Passed: no reported vulnerabilities or scanner findings. |
| `git diff --check`; `git status --short` | Passed. |

### Post-deploy observations

An HTTPX check from this workspace observed the following at the Render platform
origin `https://landwolf-free-beta.onrender.com` after the deployment became live:

- `/api/health`: HTTP 200, `status=ok`, `payments_enabled=false`.
- `/`: HTTP 200; new downside/upside, zero-cost acknowledgment and research-context
  fields present.
- `/assets/app.js` and `/assets/styles.css`: HTTP 200. SHA-256 values matched the
  locally built assets exactly:
  - JS: `a651dae7e2886f070319e4550c490a1edd01078bd40aae9b80bdbad7064c1523`
  - CSS: `e36d77181a62c2a63d4e796e19b360de36f92b68db9a7c8c5965502e482f0621`
- Anonymous `/api/properties/verification-no-session`: HTTP 401 as required.
- Render log query returned no warning/error entries between deployment start
  (20:19:33 UTC) and 20:20:59 UTC.

**Verification limits:** `https://landwolf.ai/api/health` and the `www` equivalent
timed out from this workspace. The cloud browser also timed out opening the custom
domain. This does not establish a domain outage, but custom-domain HTTPS/redirects
and authenticated live-browser save persistence were not verified in this release.
No production test account or records were created. CI browser/database tests use
isolated accounts and synthetic fixtures; they do not establish live source coverage.

Separate legacy workflows remain failing and were not changed or claimed as passed:
the legacy Test job failed importing `investment_engine`, and Release Preflight
failed importing `numpy`. The existing legacy release workflow also reported failure.
They are separate from the rebuilt application's successful release gates.

## Local patch preparation — property saving and scenario handoffs (2026-09-19)

Prepared locally against `050ba89a5410c1e6f6d59fa3a2eae845aa3bea2b`.
**Historical local result:** initially not pushed/deployed, with browser and PostgreSQL
checks blocked. The production-release section above supersedes that status.
The historical deployment observations below are not a verification of this patch.

### Behavior and limits

- Card and detail Save/Saved controls share state, prevent duplicate in-flight
  writes, retain server-side account ownership, and show failures without falsely
  confirming a save. Saved and Explore filters are independent.
- Resale defaults to 95% / 100% / 120% of the published price or entered bid.
  Editable percentages and explicit dollar overrides are preserved. These are
  hypothetical bounds, never market valuations or calibrated confidence intervals.
- Per the owner's follow-up, unestimated cost inputs and holding period default
  to zero. The UI requires acknowledgment of zero-cost assumptions, and API
  results independently warn that zero costs can overstate returns and maximum bid.
  ROI/profit/loss targets remain editable preferences. No regional cost dataset or
  statistical cost estimator is connected; no invented figures are presented as evidence.
- Research actions on Search, Saved and property details carry listing context.
  Published coordinates prefill and run; usable IRS/USDA source addresses prefill
  for review. Unknown locations remain blank. Edited research locations are flagged
  as potentially different properties and do not overwrite scenario inputs.
- Similar-property actions prefill state, county, category and minimum acreage,
  clearing old source/price filters. This is a filter convenience, not comparable-sale matching.
- Scenario drafts are bounded to 50 properties in page-session memory, cleared on
  sign-out/reload. Save persists the property bookmark, not scenario inputs.
- Added pure frontend arithmetic/location tests, API/model provenance tests and a
  browser journey. The synthetic research transport now returns TX geography for
  the synthetic TX listing, preserving the real listing/state consistency check.
- Updated source packaging and CI to include/run the new frontend tests. No new
  dependencies, schema migrations, paid APIs, billing, DNS or production changes.

### Commands actually run

Run from `beta/` unless stated. Exit 0 means Passed; unavailable gates are not passes.

| Command | Result | Scope |
| --- | --- | --- |
| `.venv/bin/ruff format landwolf tests scripts` | Passed (0) | Formatting applied; final check below. |
| `npm run format` | Passed (0) | Formatting applied; final check below. |
| `.venv/bin/ruff format --check landwolf tests scripts` | Passed (0) | 28 files. |
| `npm run format:check` | Passed (0) | Includes new TypeScript helper and JS tests. |
| `.venv/bin/ruff check landwolf tests scripts` | Passed (0) | Initial E501 failure corrected; rerun passed. |
| `npm run lint` | Passed (0) | All frontend TS, JS tests and build script. |
| `.venv/bin/mypy landwolf` | Passed (0) | 15 source files. |
| `npm run typecheck` | Passed (0) | TypeScript. |
| `npm run test:unit` | Passed (0) | 5 tests: defaults, bounds, editable percentages, address validation and filters. |
| `.venv/bin/pytest -q -m 'not browser'` | Passed (0) | 212 passed; 4 browser tests deselected for the separate browser gate. |
| `.venv/bin/python scripts/check_postgres.py` | Failed (1), environment | No disposable `landwolf_ci` database configured; no production database used. |
| `npm run build` | Passed (0) | Current frontend bundle. |
| `.venv/bin/pytest -q -m browser` | Failed (1), environment | All 4 fail at Chromium launch; UI assertions did not execute. |
| `.venv/bin/playwright install chromium` | Failed (1), environment | Official download exhausted retries with 30-second timeouts; no bypass attempted. |
| `.venv/bin/python -m build` | Passed (0) | Source archive and wheel. |
| `.venv/bin/python scripts/check_package.py` | Passed (0) | Runtime/branding assets plus source helper and frontend tests. |
| `.venv/bin/bandit -r landwolf` | Passed (0) | No findings. |
| `.venv/bin/pip-audit --local --skip-editable` | Passed (0) | No known dependency vulnerabilities; editable app intentionally excluded by command. |
| `npm audit --audit-level=moderate` | Passed (0) | Zero reported vulnerabilities. |
| `npm run secrets` | Passed (0) | Configured masked scan. |
| `git diff --check` (repository root) | Passed (0) | Whitespace integrity. |
| `git status --short` (repository root) | Passed (0) | Reviewed scoped patch files and two new source/test files. |
| `.venv/bin/pytest -q` (legacy repository root) | Failed to start (127) | Separate legacy environment is absent; not run in the rebuilt app's environment. |

Two Python test-client deprecation warnings remain. npm reports an existing
`http-proxy` environment-option warning. Dependencies were not changed to suppress
these warnings. Live upstream checks, live-browser checks, hosted CI and deployment
were **not run** for this patch. It is not approved for production until browser
and disposable PostgreSQL gates pass. Review the complete diff before applying.

## Historical verification records

The free beta is live at **https://landwolf-free-beta.onrender.com/** on runtime
commit `f9b0fcc7711db0b8df0a968575775139b79ad580`. The latest deployed checks
completed on September 14, 2026, at 16:15:59 UTC; see the final deployment section.

The initial local results below were observed on September 14, 2026, on branch
`codex/landwolf-beta-rebuild`, based on
`5307de0a11fd75a7c51bdf5243f3e13179b95d38`. Python 3.12 and Node 24 were used
with committed dependency locks. Historical results are retained with their scope.

## Changes

- Original owner-supplied logo and navy/white identity; responsive sign-in,
  property discovery, map/list views, details, saved properties, and analysis.
- Fresh accounts, server-enforced authentication before property queries, hashed
  opaque sessions, ownership checks, CSRF protection, and disabled payments.
- An official Texas GLO public-sale connector with independent inventory/detail
  freshness, validated source coordinates, bounded requests, and cache retention
  on upstream failure. Overlapping map pins expose every grouped property.
- Explicit cost/resale inputs and reproducible 10,000-scenario risk, profit,
  median ROI, and maximum-bid calculations with stated model limitations.
- Enforceable root and beta `AGENTS.md` policies, isolated CI, a packaged frontend,
  and a separate Render service/database configuration with automatic deploys off.
- All pre-existing application files and production configuration remain unchanged.

## Commands and observed results

Commands below run from `beta/` unless another directory is stated. **Passed**
means the command completed with exit status 0. Browser environment prefixes are
listed separately so the actual browser execution can be reproduced accurately.

| Command | Result | Evidence and scope |
| --- | --- | --- |
| `uv sync --frozen --dev` | **Passed** | Installed the locked isolated Python environment. |
| `uv lock --check` | **Passed** | Python lock matches project metadata. |
| `npm ci --no-fund` | **Passed** | Clean installation from the committed Node lock. |
| `.venv/bin/ruff format --check landwolf tests scripts` | **Passed** | 17 files formatted. |
| `npm run format:check` | **Passed** | Configured frontend/build files formatted. |
| `.venv/bin/ruff check landwolf tests scripts` | **Passed** | No lint findings. |
| `npm run lint` | **Passed** | ESLint completed successfully. |
| `.venv/bin/mypy landwolf` | **Passed** | Strict checking of 10 source files. |
| `npm run typecheck` | **Passed** | TypeScript completed without emitting files. |
| `.venv/bin/pytest -q -m 'not browser'` | **Passed** | 64 tests; browser test deliberately belongs to the next gate. |
| `npm run build` | **Passed** | Built browser bundle, styles, Leaflet, and branding assets. |
| `.venv/bin/pytest -q -m browser` with fixture prefix below | **Passed** | One complete real Chromium journey using an isolated database and synthetic source fixtures. |
| `.venv/bin/python -m landwolf.cli sync` | **Passed** | Official upstream returned 29 active records; status ready, stale false; successful retrieval at 2026-09-14 09:53:48 UTC. All 29 have source detail data and coordinates. |
| `.venv/bin/pytest -q -m browser` with live prefix below | **Passed** | Complete browser journey over those 29 source records; real source photo and OSM tile loading explicitly asserted. Latest run: 1 passed, 64 deselected, 26.28 seconds. |
| `.venv/bin/python -m build` | **Passed** | Built source archive and application wheel. |
| `.venv/bin/python scripts/check_package.py` | **Passed** | Wheel includes the app, HTML, JavaScript, styles, Leaflet, exact logo, and landscape. |
| `.venv/bin/bandit -r landwolf` | **Passed** | No static security findings. |
| `.venv/bin/pip-audit --local --skip-editable` | **Passed** | No known vulnerabilities reported in installed dependencies. The local editable app is covered by source analysis and tests, not an advisory database. |
| `npm audit --audit-level=moderate` | **Passed** | Zero reported vulnerabilities. |
| `npm run secrets` | **Passed** | Configured masked secret scan over new code, fixtures, docs, policy, workflow, and deployment file. |
| `git diff --check` (repository root) | **Passed** | No whitespace errors after correcting an extra favicon EOF newline. |
| `git status --short` (repository root) | **Passed** | Only new beta, policy, workflow, and beta deployment files. |

Fixture browser prefix:

```sh
PLAYWRIGHT_CHROMIUM_EXECUTABLE=/workspace/scratch/bae2278276c6/browser-tools/chromium
```

Live browser prefix (all three assignments apply to the same pytest command):

```sh
LANDWOLF_BROWSER_PROXY=1 LANDWOLF_E2E_LIVE=1 PLAYWRIGHT_CHROMIUM_EXECUTABLE=/workspace/scratch/bae2278276c6/browser-tools/chromium
```

The browser is Chromium 153.0.8010.0, obtained from `@sparticuz/chromium@153.0.0`.
The live run uses the workspace's supplied proxy and its CA, imported into the
browser's NSS trust store for that execution. TLS verification and the app's CSP
remain enabled. The server and browser run in one process tree because this
workspace isolates network access between command sessions. CI uses Playwright's
normal Chromium installer instead. The subsequently observed hosted CI results are recorded below.

The browser journey covers pre-login search concealment, account creation,
authenticated search, grouped map selection, list/map/split modes, an uncovered
state, saving, property/source details, analysis, invalidating results after input
changes (including an in-flight response), 390px mobile layout, session reload,
logout, cleared private UI, empty local storage, and absence of JavaScript errors
or failed application API responses. API tests separately cover unauthorized
access, save ownership, session/CSRF/origin checks, rate limits, malformed input,
source failures, and model invariants. These tests do not certify security.

Additional executed checks:

- **Passed:** the Render file validated against the downloaded official
  `https://render.com/schema/render.yaml.json` using Python's
  `jsonschema.Draft202012Validator` and `yaml.safe_load`, run with
  `uv run --isolated --with jsonschema --with pyyaml python` and the validator
  script on standard input. The YAML value `autoDeployTrigger: "off"` is quoted
  to preserve its required string type.
- **Passed:** Python `hashlib.sha256` equality check between the supplied original
  logo and `web/assets/landwolf-logo.png`.
- **Passed:** visual inspection of the login, desktop discovery, analysis, and
  mobile screenshots. The analysis screenshot uses explicitly synthetic investor
  assumptions; its return figures are not an assessment of the displayed tract.

## Failed attempts, resolutions, and unavailable gates

| Command/check | Result | Explanation |
| --- | --- | --- |
| Initial dependency audit with pytest 8.4.2 | **Failed**, resolved | Advisory PYSEC-2026-1845 was reported. Updated the beta test dependency to 9.0.3, regenerated locks, and reran the test suite and clean audit. |
| `npx agent-browser install` | **Failed** | Browser download could not validate the environment's certificate chain. |
| `.venv/bin/playwright install chromium` | **Failed** | Browser download timed out; no success is claimed for that installer. The separately obtained Chromium executable ran the actual Playwright tests successfully. |
| Agent-browser session startup | **Failed** | The environment rejected its Unix daemon socket with `Operation not permitted`. Used Playwright directly; agent-browser itself is not verified. |
| Initial live browser attempts | **Failed**, resolved | External assets failed without the workspace proxy/CA. The final run asserts actual image and tile dimensions with TLS verification retained. |
| Legacy `/workspace/scratch/bae2278276c6/legacy-venv/bin/pytest -q` (repository root) | **Failed** | Initial collection could not import `investment_engine` with that external environment's launcher. |
| Legacy `PYTHONPATH=. /workspace/scratch/bae2278276c6/legacy-venv/bin/pytest -q` (repository root) | **Failed** | 48 passed, 5 failed because legacy `.env.sandbox.example` and `.env.live.example` fixtures are absent. No legacy tests or implementation files were changed. |
| `docker build -f beta/Dockerfile beta` (repository root) | **Not run** | Docker is not installed in this workspace. Wheel validation is not a container build. |
| Production PostgreSQL integration | **Passed** | New PostgreSQL 18 database; observed schema bootstrap, health query, account creation, idempotent saves, ownership isolation, and save persistence across login. See final deployment evidence. |
| Deployed HTTPS health, session APIs, public login screen, and live refresh | **Passed** | Actual HTTPS service, 29 fresh official records, original branding, and authenticated API journey verified. |
| Authenticated browser journey on the deployed service | **Not run** | The deployed authenticated journey was tested through HTTP APIs. The complete browser journey passed in hosted CI against its isolated fixture server; the deployed public login page was inspected separately. |
| `git push -u origin codex/landwolf-beta-rebuild` | **Failed**, publication resolved | Initial automatic review required explicit destination authorization. After the owner approved, the shell attempt failed because Git had no login. The authorized GitHub connector then published the exact reviewed tree, verified by its tree and asset hashes. |
| Draft pull request | **Passed** | [PR #1](https://github.com/lupu-spec/Landwolf/pull/1) is open as a draft; no merge occurred. |

The five unchanged legacy failures are in `test_landwolf_domain_billing.py`,
`test_live_stripe_connected_ids.py`, two cases in
`test_live_stripe_deployment_kit.py`, and `test_stripe_plan_checkout.py`.
Pytest also emits two third-party deprecation warnings from Starlette's current
TestClient/httpx integration and AnyIO's `BlockingPortal` alias. They are not suppressed.


## Published source and hosted CI

The owner explicitly approved publishing this rebuild to `lupu-spec/Landwolf`
and deploying a separate paid beta in Render's **My Workspace**. That approval
remains in effect. The source was published in commit
`e6c741faef1ed8368592c1b16e4bcde6c73c1cf1`; its complete tree hash,
`d52f8270659395eaf63ff468627747894bf1cc40`, exactly matches the reviewed local
tree. All six binary assets were also checked against their Git blob hashes.

The following hosted results were observed through GitHub's workflow and job APIs.
They apply to that source commit; this later report update changes documentation only.

| Hosted workflow/check | Result | Observed evidence |
| --- | --- | --- |
| [LandWolf beta gates, run 34839910064](https://github.com/lupu-spec/Landwolf/actions/runs/34839910064) | **Passed** | Job `verify` completed successfully. Locked installation, formatting, lint, types, unit/API tests, browser journey, production package, security, diff integrity, and screenshot upload all report success. |
| Legacy Test, run 34839910053 | **Failed** | Its unchanged root test environment stops during collection with `ModuleNotFoundError: No module named 'investment_engine'`. This is distinct from the five fixture failures observed locally with `PYTHONPATH=.`. |
| Legacy Release Preflight, run 34839910038 | **Failed** | Its unchanged static preflight job installs pytest without the dependencies imported by the root test configuration and stops with `ModuleNotFoundError: No module named 'numpy'`. Production/staging preflight jobs were skipped, not passed. |
| Render beta provisioning and deployed verification | **Passed** | Separate beta service and database created. Deploy `dep-dak1oqe7bikc739nj210` is live at runtime commit `f9b0fcc7711db0b8df0a968575775139b79ad580`; scope and limits appear below. |

The existing Render app and database were inspected without modification. These
initial CI results preceded deployment. The later container and hosted checks
below establish deployment separately; CI success alone is not deployment evidence.

### Earlier Render dashboard continuation — September 14, 2026

- The earlier workspace connection and Render sign-in blockers are resolved.
  Fresh Render dashboard evidence shows the approved **My Workspace**.
- Prepared Blueprint name `landwolf-free-beta`, repository `lupu-spec/Landwolf`,
  branch `codex/landwolf-beta-rebuild`, and path `render.beta.yaml`.
- Render displayed **Payment Information Required** before resource creation.
  The workspace billing page separately reports **No card on file**. The owner
  must add a payment method directly in Render; no card data belongs in this repo.
- After billing is ready, resume this existing form, review the two new beta
  resources and plans, configure the actual generated HTTPS origin, deploy,
  and run the outstanding hosted checks. Do not deploy the legacy `render.yaml`.
- This continuation changes only this status report; no application code changed.
- Documentation checks: `npm run secrets` from `beta/`, `git diff --check`, and
  `git status --short` from the repository root all exited 0. Only this report
  changed. Application test suites were not rerun for this documentation update.

### Render origin correction — September 14, 2026

The owner added a payment card. Render then displayed the intended create plan:
`landwolf-free-beta` on `starter` and `landwolf-beta-db` on `basic-256mb`.
Automatic approval review rejected submitting a temporary `pending.invalid` origin;
that rejected action created no resources. The revised Blueprint has no placeholder
or manually required origin. The app uses Render's documented
[`RENDER_EXTERNAL_URL`](https://render.com/docs/environment-variables) only when
`RENDER=true`, validates the assigned HTTPS `onrender.com` origin, and stops startup
on invalid or missing platform configuration. An explicit `LANDWOLF_PUBLIC_ORIGIN`
override still takes precedence and must pass validation. Host headers never choose
the security boundary.

Changed `landwolf/config.py`, `tests/test_config.py`, `README.md`, and the root
`render.beta.yaml`. Sixteen additional cases cover platform URL validation,
configuration precedence, development behavior, and actual host/CSRF/cookie behavior.
The source connector, model, UI, original branding, and legacy app are unchanged.

Commands below ran after this source change. Except where stated, the directory
is `beta/`; successful commands exited 0.

| Command | Result | Evidence |
| --- | --- | --- |
| `uv sync --frozen --dev` | **Passed** | Restored the locked environment after its interpreter link was lost. |
| `.venv/bin/ruff format --check landwolf tests scripts`; `npm run format:check` | **Passed** | 18 Python files and configured frontend files formatted. |
| `.venv/bin/ruff check landwolf tests scripts`; `npm run lint` | **Passed** | No lint findings. |
| `.venv/bin/mypy landwolf`; `npm run typecheck` | **Passed** | Python strict types and TypeScript checks passed. The initial mypy attempt exited 127 before the environment restoration; the retry exited 0. |
| `.venv/bin/pytest -q -m 'not browser'` | **Passed** | 80 passed, 1 browser test deselected, 2 existing deprecation warnings. |
| `npm run build` | **Passed** | Browser assets built. |
| `PLAYWRIGHT_CHROMIUM_EXECUTABLE=/workspace/scratch/bae2278276c6/browser-tools/chromium .venv/bin/pytest -q -m browser` | **Failed** | Chromium exited with SIGSEGV at launch; the UI journey did not start. Await the hosted browser gate for this source revision. |
| `.venv/bin/python -m build`; `.venv/bin/python scripts/check_package.py` | **Passed** | Source archive and wheel built; required application and original branding assets present. |
| `.venv/bin/bandit -r landwolf` | **Passed** | No findings. |
| `.venv/bin/pip-audit --local --skip-editable`; `npm audit --audit-level=moderate`; `npm run secrets` | **Passed** | No known dependency vulnerabilities or secret-scan findings. |
| `uv run --no-project --isolated --with jsonschema --with pyyaml python` with the schema-validation script on stdin (root) | **Passed** | Revised Blueprint validates against the official cached Render schema. The earlier attempt without `--no-project` failed while trying to build the unchanged legacy root package. |
| `PYTHONPATH=. /workspace/scratch/bae2278276c6/legacy-venv/bin/pytest -q` (root) | **Failed** | 48 passed, the same 5 missing legacy environment-fixture failures. |
| `git diff --check`; `git status --short` (root) | **Passed** | Reviewed the isolated configuration, regression tests, and documentation changes. |

The origin correction was published as
`79835e36691a98edce54776f9d514a2af79f18f8`, with remote tree
`bc3350057b231f1c41afcb06b778cae0fe71ad78` matching the reviewed local tree.
[Hosted beta run 34865893100](https://github.com/lupu-spec/Landwolf/actions/runs/34865893100)
passed every step, including its real Chromium browser journey.

## Final deployment — September 14, 2026

Render built the first Docker image successfully. Its pre-deploy command then
failed because `Literal[False]` rejected the environment string `"false"` in
`LANDWOLF_PAYMENTS_ENABLED`. A before-validator now accepts only boolean false or
the explicit case-insensitive string `"false"`; true and ambiguous inputs fail.
Nine new regression cases cover the actual environment path. Payments remain
disabled. This correction is runtime commit
`f9b0fcc7711db0b8df0a968575775139b79ad580`, tree
`cca32280b8165026777467e5ddcbc54c5f69730b`; remote and reviewed local tree hashes
matched before the beta branch was updated.

### Commands after the final source correction

All commands run from `beta/` unless stated otherwise. Each **Passed** command
actually exited 0 after the final application change.

| Command | Result | Evidence |
| --- | --- | --- |
| `.venv/bin/ruff format --check landwolf tests scripts`; `npm run format:check` | **Passed** | 18 Python files and configured frontend files formatted. |
| `.venv/bin/ruff check landwolf tests scripts`; `npm run lint` | **Passed** | No lint findings. |
| `.venv/bin/mypy landwolf`; `npm run typecheck` | **Passed** | Strict Python checking and TypeScript completed. |
| `.venv/bin/pytest -q -m 'not browser'` | **Passed** | 89 passed, 1 browser test deselected, 2 retained dependency deprecation warnings. |
| `npm run build` | **Passed** | Browser assets built. |
| `.venv/bin/pytest -q -m browser` | **Passed in hosted CI** | The normal Chromium browser journey passed in run 34866716634. Not rerun with the locally crashing browser executable. |
| `.venv/bin/python -m build`; `.venv/bin/python scripts/check_package.py` | **Passed** | Source archive, wheel, and required assets validated. |
| `.venv/bin/bandit -r landwolf`; `.venv/bin/pip-audit --local --skip-editable`; `npm audit --audit-level=moderate`; `npm run secrets` | **Passed** | No static findings, known dependency vulnerabilities, or secret-scan findings. |
| `git diff --check`; `git status --short` (root) | **Passed** | Only the reviewed configuration and test changes before publication; local tree subsequently matched the published commit. |
| `.venv/bin/python -` with the deployed HTTPS integration script on stdin | **Passed** | Completed at 16:15:59 UTC against the actual beta, with the checks below. |
| Render Docker build using `beta/Dockerfile`, `npm ci --no-fund`, `npm run build`, and `pip install --no-cache-dir --require-hashes -r requirements.lock` | **Passed on Render** | Image built and pushed for the deployed runtime commit. Local Docker remains unavailable. |
| `python -m landwolf.cli init-db` in the Render pre-deploy container | **Passed on Render** | Log reports schema version 1 initialized at 16:10:40 UTC and pre-deploy complete. |
| `python -m landwolf.serve` in the Render runtime | **Passed on Render** | Application startup completed, listening on `0.0.0.0:10000`; deploy reported live at 16:10:54 UTC. |

[Hosted beta run 34866716634](https://github.com/lupu-spec/Landwolf/actions/runs/34866716634),
job `104052263435`, completed every configured gate successfully at the final
runtime commit: locked installation, formatting, lint, types, unit/API tests,
browser journey, package, security, diff integrity, and browser evidence upload.
Unchanged legacy workflows still fail separately; they are not beta gate passes.

### Actual deployed verification

- **Passed:** HTTPS `/api/health` returned 200 with schema/database ready, version
  `0.2.0`, and payments false. HSTS, restrictive script CSP, and API `no-store`
  headers were present.
- **Passed:** SHA-256 equality for the deployed original logo, `app.js`, and
  `styles.css` against the tested local build. A real cloud browser displayed the
  public login page and loaded the original 2172px-wide logo. No horizontal page
  overflow was observed at its 1363px viewport.
- **Passed:** server-side 401 responses before authentication for search, source,
  details, save, unsave, and analysis. New accounts received Secure, HttpOnly,
  SameSite=Strict session cookies. Cross-origin and invalid-CSRF writes returned
  403; unknown search fields returned 422.
- **Passed:** 29 real Texas GLO listings, source status ready and not stale,
  successful refresh at **16:11:21 UTC**, official provenance and published
  coordinates on every returned listing, and enriched property details.
  California correctly reported unsupported coverage and no invented inventory.
- **Passed:** PostgreSQL save idempotency, separation between two accounts, and
  protection against a second account removing the first account's save. Saved
  data survived logout and a new login.
- **Passed:** two identical, seeded 10,000-scenario API calculations; deterministic
  synthetic profit, risk, and maximum-bid invariants matched their expected values.
  These assumptions test the model and do not value the displayed property.
- **Passed:** logout revoked the session, replay was rejected, and the successful
  run removed its saved record and revoked both test sessions. Only synthetic
  `deployment-check-...@example.com` accounts were used; no user accounts or source
  listings were modified and no email was sent.

The first ad hoc deployed-check script stopped on an HTTPX `delete(json=...)`
TypeError. The corrected script used `request('DELETE', ..., json=...)` and passed
the complete journey. Four synthetic test accounts were created across the two
attempts. Cleanup was attempted in the failed run and explicitly verified for the
successful run; test passwords and session tokens were never printed or persisted.

The direct database-query connector could not connect because its client reported
SSL/TLS required and unexpected EOF. No network or TLS protections were weakened.
PostgreSQL integration was instead verified through the actual application's
successful bootstrap, health queries, account writes, and ownership/persistence
checks. A later error-log query returned provider 503/504; no claim is made that
this query found zero errors. Earlier build/startup logs were retrieved successfully.

### Infrastructure and operating limits

- Blueprint `exs-dak1e78ae00c73eneogg`; **Auto Sync: No** was saved and observed.
- Web service `srv-dak1lvh42hec73blur00`, `landwolf-free-beta`, Docker, Oregon,
  starter plan, one instance, auto-deploy off, health path `/api/health`.
- Database `dpg-dak1lih42hec73blthcg-a`, `landwolf-beta-db`, PostgreSQL 18,
  basic-256mb, **15 GB storage**, disk autoscaling off, external IP allowlist empty.
  The approved compute and additional storage/usage charges are now active.
- Final live deploy `dep-dak1oqe7bikc739nj210` serves
  **https://landwolf-free-beta.onrender.com/**. The prior deploy
  `dep-dak1lvp42hec73blus20` failed pre-deploy and is not claimed as successful.
- The workspace is Hobby. Render documents a
  [three-day point-in-time recovery window for paid databases on Hobby](https://render.com/docs/postgresql-backups).
  A backup restore was **not run** and is not verified by this deployment.
- Full browser interaction after sign-in on the deployed service was **not run**.
  That flow passed in CI; actual deployed authentication/search/save/analysis were
  tested through HTTPS APIs, and the public deployed UI was inspected independently.

## Product and deployment limits at the initial Texas release

Live coverage is Texas GLO public-sale inventory only. Other states, county tax
sales, foreclosure feeds, municipal surplus, ownership, liens, flood overlays,
comparables, and independent valuations are not connected. The UI reports these
gaps and source freshness. Published location points are not surveyed boundaries.
Scenario outputs depend on user assumptions and omit correlated market shocks;
see [MODEL.md](MODEL.md). Asking prices never establish resale value.

Email ownership verification and automatic password recovery remain to be added
before broad public enrollment. The deployed beta uses its new PostgreSQL database,
validated Render-assigned HTTPS origin, and one worker/instance. Review longer-term
backup retention and test restoration before broader operation. Hosting charges
apply to the two new beta resources; the existing production service/database and
the main branch were not modified or merged.

Review screenshots: [login](preview-login.png), [property search](preview-explore.png),
[scenario analysis](preview-analysis.png), [mobile](preview-mobile.png).

## Nationwide expansion — September 14, 2026

The expansion adds a source registry, six additional official-source adapters,
independent atomic snapshots, SQL filtering/counting/pagination, all 50 state
selectors and coverage counts, and sale/deadline/eligibility fields. Unknown prices
and acreage remain unknown. Tax balances, government bids, source appraisals,
asking prices and user-supplied resale assumptions remain distinct. Only published
parcel coordinates appear on the map. See [SOURCES.md](SOURCES.md) for source
contracts and the remaining county and pre-foreclosure gaps.

The original logo/theme, authentication boundary, existing beta accounts, model,
payments-disabled policy, Render resources and legacy application are preserved.
No dependency, paid provider, database migration or infrastructure change is needed.
The CI workflow adds a disposable PostgreSQL 18 integration gate to validate the
new JSON filtering and persistence against the deployed database engine.

### Commands after the final expansion changes

All commands ran from `beta/` unless stated otherwise. **Passed** means exit 0.
The local commands below completed after the final security-fixture correction.

| Command | Result | Evidence |
| --- | --- | --- |
| `.venv/bin/ruff format --check landwolf tests scripts`; `npm run format:check` | **Passed** | 24 Python files and configured frontend files formatted. |
| `.venv/bin/ruff check landwolf tests scripts`; `npm run lint` | **Passed** | No findings. |
| `.venv/bin/mypy landwolf`; `npm run typecheck` | **Passed** | 14 Python modules and TypeScript checked. |
| `.venv/bin/pytest -q -m 'not browser'` | **Passed** | 115 passed, 2 browser tests deselected, 2 retained dependency deprecation warnings. |
| `.venv/bin/python scripts/check_postgres.py` | **Passed in hosted CI** | PostgreSQL 18 authentication, JSON filters, nulls, dates, pagination and saves passed at 17:17:27 UTC. Not run locally; PostgreSQL/Docker unavailable. |
| `npm run build` | **Passed** | Updated browser assets built. |
| `.venv/bin/pytest -q -m browser` | **Passed in hosted CI** | Both Chromium journeys passed at 17:17:38 UTC: existing discovery/model flow and nationwide category/source/unknown-price/deadline/coverage/mobile flow. Not rerun with the locally crashing browser. |
| `.venv/bin/python -m build`; `.venv/bin/python scripts/check_package.py` | **Passed** | Source archive/wheel built; app, new modules and original branding assets packaged. |
| `.venv/bin/bandit -r landwolf` | **Passed** | No findings; 2,157 lines scanned, zero security suppressions. |
| `.venv/bin/pip-audit --local --skip-editable`; `npm audit --audit-level=moderate`; `npm run secrets` | **Passed** | No known dependency vulnerabilities or secret-scan findings. |
| `PYTHONPATH=. /workspace/scratch/bae2278276c6/legacy-venv/bin/pytest -q` (root) | **Failed** | 48 passed; the same 5 missing legacy environment-fixture failures. No legacy source or billing tests changed. |
| `.venv/bin/python -m landwolf.cli sync` | **Passed** | Final source refresh exited 0; all seven automated sources ready by 17:13:52 UTC. 2,539 raw records, 2,528 current after date/status filtering, in 19 states. |
| `git diff --check`; `git status --short` (root) | **Passed** | Reviewed only beta code/tests/docs and its CI workflow; no source snapshots, database files, credentials or unrelated changes. |

### Resolved development findings

- Parser tests caught whitespace-sensitive Alaska auction dates and a Michigan
  acreage pattern that accepted a substring of a negative size. Both were fixed
  and their regression cases pass.
- Initial Alaska/Michigan HTTP reads timed out. New adapters now use 30-second
  request timeouts, one bounded transient retry, a 300-second source deadline,
  an 8 MB response bound and at most 240 requests per source refresh.
- USDA's unfiltered search returned an error page. Retrieval now uses each
  advertised state and property type, verifies advertised counts, parses published
  date formats, withholds ambiguous dates, and distinguishes FSA appraisals.
- The secret scanner initially rejected a literal fake Basic Auth URL in an SSRF
  rejection test. The fixture now constructs that invalid URL; the same security
  assertion remains and the scanner has no added exceptions. The complete local
  gate sequence subsequently passed.
- An intermediate source-result inspection attempted to read the redirected JSON
  file while the refresh was still running and failed with JSONDecodeError. This
  inspection is not a successful refresh or a passing gate.

### Published source and hosted gates

Runtime commit `81929160dc4a3d72e679c658a121203938f6d3c7` has tree
`05dd6d246f18a48ca47dc47e7c7b2268024c7cc8`, exactly matching the reviewed staged
local tree before the beta branch was advanced. Fetching that branch and comparing
it with the local working tree exited 0; the working tree was clean afterwards.

[Push run 34873672194](https://github.com/lupu-spec/Landwolf/actions/runs/34873672194),
job `104075467040`, passed every gate at this exact commit. Logs confirm 115 unit/API
tests, the disposable PostgreSQL integration, and both browser journeys passed.
[PR run 34873674813](https://github.com/lupu-spec/Landwolf/actions/runs/34873674813),
job `104075476374`, independently passed every beta gate. Existing legacy workflows
remain separate failures, not beta passes. No main-branch merge was performed.

### Observed deployment and HTTPS verification

Render deploy `dep-dak2p0jm8hqs7396m50g` built the Docker image for the exact runtime
commit above and reported **live at 17:19:39 UTC**. Logs show `python -m landwolf.cli
init-db` completed against the existing beta database, then `python -m landwolf.serve`
started successfully on port 10000. Service auto-deploy remains off. No additional
resources were provisioned and no production/main-branch changes were made.

The temporary release command
`.venv/bin/python /workspace/scratch/bae2278276c6/source-research/check-deployed-national.py`
ran from `beta/` against **https://landwolf-free-beta.onrender.com/** and exited 0.
The complete successful journey finished at **17:21:19 UTC**:

- HTTPS health and payments-disabled status passed. HSTS, restrictive script CSP,
  API no-store, Secure/HttpOnly/SameSite=Strict cookies, origin and CSRF rejection,
  and rejection of unknown state/source values passed.
- Anonymous search, source, detail, save and unsave requests were rejected.
  Deployed logo, JavaScript and CSS SHA-256 hashes matched the tested build.
- All seven automated feeds reported ready and fresh. All 50 states appeared in
  coverage; directory-only entries contributed zero imported records. Search and
  coverage aggregation agreed on **2,528 current records in 19 states**.
- Arkansas state/category/source filters and the last page beyond 500 records
  passed. Tax balances stayed separate from asking prices; records with unknown
  prices were excluded by an explicit maximum-price filter. California returned
  real inventory; Hawaii correctly retained federal-program search support.
- Pre-foreclosure returned no invented records and explicitly reported that no
  nationwide feed is connected. Connected-source results excluded past sale/bid
  dates. Alaska bid deadlines preceded auction dates and had no invented points.
- Tax property details, duplicate save idempotency, saved search and persistence
  across logout/login passed against the deployed PostgreSQL database. The saved
  test record was removed and the successful test session was revoked.

| Source | Current records in deployed search |
| --- | ---: |
| Arkansas COSL county tax-delinquent sales | 2,288 |
| Texas GLO public land | 29 |
| USDA federal foreclosure/REO | 7 |
| U.S. Treasury real-property auctions | 15 |
| IRS real-estate tax-seizure auctions | 10 |
| Alaska DNR | 171 |
| Michigan DNR | 8 |

These are source records, not a deduplicated count of unique properties or proof
that every state/county is covered. USDA retained 18 raw source records; 11 past
or ambiguous sale-date records were excluded from current search. Only the 29 GLO
records have verified source coordinates; new records without coordinates remain
available in the list and details.

The initial deployed-check attempt failed because its assertion expected the
words "not connected" while the API says "No nationwide pre-foreclosure feed is
connected." The assertion was corrected to match that explicit limitation; no app
code or gate was weakened. The failed attempt had not saved a property and its
session was revoked. Its cleanup message incorrectly said a record was removed;
the temporary script now distinguishes no record created from a successful removal.
Two synthetic `national-deployment-check-...@example.com` accounts were created
across both attempts. Passwords/tokens were neither printed nor persisted; no email
was sent and no real user account or source listing was modified.

A controlled cloud browser loaded the deployed public login screen, original logo
(2,172px source width), all-50-state copy and preserved navy/white layout. At its
1,363px viewport, document width was 1,348px with no horizontal overflow. Its log
contained browser-extension metadata errors; no application error appeared in the
returned entries. The authenticated UI journeys passed in CI; a full authenticated
UI journey on the deployed service was **not run**. Actual live signed-in behavior
was verified through HTTPS APIs as listed above.

Render's warning/error log query for **17:19:28–17:21:30 UTC** succeeded with zero
matching entries. This bounded observation is not a claim of error-free future
operation. The image build retained its harmless existing system-UID warning.
Backup restoration remains untested.

### Remaining coverage and product work

All 50 states are searchable through federal programs and have official agency
directory links. Current listings are present in 19 states, and county coverage
remains partial. Nationwide pre-foreclosure notices, additional county tax-deed /
tax-lien feeds, HUD/GSA imports, and the remaining state DNR inventories need
approved sources and additional adapters. No paid subscription or redistribution
license was acquired. Source cancellations and same-day closing times still require
confirmation at the official listing. See [SOURCES.md](SOURCES.md).

The earlier limits for email ownership verification, automatic password recovery,
backup restoration, comparables, independent valuations and deal-model assumptions
continue to apply. The original screenshot files above show the initial Texas
release; they are not presented as screenshots of the expanded signed-in UI.

## Free public API integration — September 14, 2026

Added authenticated reference research through Census geography, FEMA NFHL, USGS elevation, USDA NRCS soils and NC OneMap parcels. These are separate from sale inventory and model inputs; MLS remains unconnected. See [FREE_DATA.md](FREE_DATA.md). No dependencies, schema, account records, infrastructure plans or payment configuration changed.

### Local gates

Commands ran from `beta/` unless marked repository root. Exit statuses below are observed; unavailable browsers and upstream responses are not called passes.

| Command | Result | Evidence / limit |
| --- | --- | --- |
| `.venv/bin/ruff format --check landwolf tests scripts` | **Passed** (exit 0) | Command completed successfully. |
| `npm run format:check` | **Passed** (exit 0) | Command completed successfully. |
| `.venv/bin/ruff check landwolf tests scripts` | **Passed** (exit 0) | Command completed successfully. |
| `npm run lint` | **Passed** (exit 0) | Command completed successfully. |
| `.venv/bin/mypy landwolf` | **Passed** (exit 0) | Command completed successfully. |
| `npm run typecheck` | **Passed** (exit 0) | Command completed successfully. |
| `.venv/bin/pytest -q -m 'not browser'` | **Passed** (exit 0) | 165 passed; 3 browser tests deselected for this unit/API command. |
| `npm run build` | **Passed** (exit 0) | Command completed successfully. |
| `.venv/bin/pytest -q -m browser` | **Failed** (exit 1) | 3 failed before UI execution: default Playwright Chromium executable missing. |
| `.venv/bin/python -m build` | **Passed** (exit 0) | Command completed successfully. |
| `.venv/bin/python scripts/check_package.py` | **Passed** (exit 0) | Command completed successfully. |
| `.venv/bin/bandit -r landwolf` | **Passed** (exit 0) | Command completed successfully. |
| `.venv/bin/pip-audit --local --skip-editable` | **Passed** (exit 0) | No known dependency vulnerabilities; editable application excluded from advisory lookup, covered by source tests/scanner. |
| `npm audit --audit-level=moderate` | **Passed** (exit 0) | Zero dependency vulnerabilities. |
| `npm run secrets` | **Passed** (exit 0) | No configured secret findings. |
| `git diff --check` | **Passed** (exit 0) | Repository root: no whitespace errors. |
| `git status --short` | **Passed** (exit 0) | Repository root: only intended beta files modified or added. |
| `PYTHONPATH=. /workspace/scratch/bae2278276c6/legacy-venv/bin/pytest -q` | **Failed** (exit 1) | Repository root: 48 passed, 5 existing failures from missing legacy environment-example fixtures; legacy code unchanged. |
| `.venv/bin/python -m landwolf.cli check-research` | **Passed** (exit 0) | Live Dallas point: Census, FEMA, USGS and soils ready; NC correctly outside coverage. |
| `.venv/bin/python -m landwolf.cli check-research --latitude 35.7804 --longitude -78.6391` | **Failed** (exit 1) | Live Raleigh aggregate: four sources ready; NC unavailable. Earlier full Raleigh check passed; later single-source diagnostic returned one parcel in one attempt. Neither erases this failed run. |
| `.venv/bin/python -m landwolf.cli sync` | **Passed** (exit 0) | All seven automated listing sources ready. Raw snapshot counts: AR 2,288; TX 30; USDA 18; Treasury 15; IRS 10; AK 171; MI 8. Directory entries excluded; raw snapshot counts differ from date-filtered current search. |

The final responsive-header adjustment was followed by another successful run of both format checks, both lint commands, Python/TypeScript type checks, the 165-test unit/API suite and `npm run build`. Production package build/validation and all four security commands also ran again successfully after that adjustment.

`PLAYWRIGHT_CHROMIUM_EXECUTABLE=/workspace/scratch/bae2278276c6/browser-tools/chromium .venv/bin/pytest -q -m browser` also **Failed** (exit 1): all three journeys stopped because the alternate local Chromium crashed with SIGSEGV at launch. This is not browser verification.

`.venv/bin/python scripts/check_postgres.py` was **Not run locally** because a disposable PostgreSQL service is unavailable here. Hosted CI must supply PostgreSQL 18 and normal Chromium before deployment.

New tests exercise authenticated/CSRF-protected research, rate/capacity limits, source coordinate identity, bounded requests/responses, redirect/endpoint rejection, missing data, malformed schemas, independent source failures, numeric sentinels, multiple parcel candidates, cache expiry and absence of database changes. The new browser journey uses real browser → API → parsers → isolated database, replacing only upstream HTTP transport with explicit synthetic fixtures. It covers approximate-location labels, missing values, source links, tablet/mobile widths, no model prefilling, input-edit races and sign-out cleanup.

Initial intermediate Ruff line-length and mypy optional-value errors were corrected before these gates; no suppression or gate relaxation was added. Existing FastAPI/Starlette deprecation warnings and npm environment-config warnings remain.

### Hosted check and source recovery before deployment

Initial application commit `3bc8154922e5b85d14e49e3ba3c808eae38d54a1`, tree
`4ce45f10f6ddcb03a031377bc2de21bcc1841ccd`, was published only to the beta branch.
Push run [34880072884](https://github.com/lupu-spec/Landwolf/actions/runs/34880072884)
and PR run [34880076670](https://github.com/lupu-spec/Landwolf/actions/runs/34880076670)
passed install, format, lint, types, all 165 unit/API tests and PostgreSQL 18.
The new public-research Chromium journey and original complete journey passed;
the nationwide journey failed because its global `.source-card` selector counted
five newly added reference-source cards alongside the one filtered sale feed.
The test now scopes the existing count/name assertions to `#source-cards` and
additionally asserts that all five reference cards remain present. No behavior
assertion, gate or test was removed. Package/security steps in these two runs were
skipped after the browser failure, not passed. No deployment was triggered.

The second aggregate Raleigh command also exited 1 at **18:17:36 UTC**, with NC
unavailable and the other four sources ready. The intervening isolated NC request
had returned one candidate parcel in one attempt. This intermittent source result
remains documented; the beta displays unavailable findings independently and does
not assign a zero value or infer low risk from them.

### Final hosted gates and observed deployment

Verified/deployed commit: `5686a2b1a3e410f40df39f782fd6eefd88c825c2`.
Tree: `7d3deb5c86aa4f9926b3479726255f8a2fae3dfb`. The application code is identical
to `3bc8154`; the follow-up corrected the scoped browser assertion and recorded
evidence. The original logo and navy/white appearance remain in place.

Both [push run 34880426547](https://github.com/lupu-spec/Landwolf/actions/runs/34880426547)
(job `104098072305`) and
[PR run 34880429321](https://github.com/lupu-spec/Landwolf/actions/runs/34880429321)
(job `104098081768`) completed **successfully**. Observed job logs confirm:

| Hosted command / gate | Observed result |
| --- | --- |
| `uv sync --frozen --dev`, `npm ci`, `.venv/bin/playwright install --with-deps chromium` | **Passed** |
| `.venv/bin/ruff format --check landwolf tests scripts`, `npm run format:check` | **Passed** |
| `.venv/bin/ruff check landwolf tests scripts`, `npm run lint` | **Passed** |
| `.venv/bin/mypy landwolf`, `npm run typecheck` | **Passed** |
| `.venv/bin/pytest -q -m 'not browser'` | **Passed** — 165 tests; browser cases run separately |
| `.venv/bin/python scripts/check_postgres.py` | **Passed** — disposable PostgreSQL 18, authentication, nationwide filters, nulls, dates, pagination and saves |
| `npm run build`, `.venv/bin/pytest -q -m browser` | **Passed** — all 3 Chromium journeys, including public research and the corrected nationwide coverage check |
| `.venv/bin/python -m build`, `.venv/bin/python scripts/check_package.py` | **Passed** — source archive and deployable wheel |
| `.venv/bin/bandit -r landwolf` | **Passed** — no findings |
| `.venv/bin/pip-audit --local --skip-editable`, `npm audit --audit-level=moderate` | **Passed** — no known dependency vulnerabilities |
| `npm run secrets` | **Passed** — no configured secret findings |
| `git diff --check`, `git status --short` | **Passed** |

All commands exited 0. Existing legacy `Test`, release/preflight workflows remain
separate failures; they were not bypassed or represented as beta successes. The
local legacy suite's 48 passes / 5 missing-fixture failures are recorded above.
No merge into `main` or deployment of legacy production occurred.

After these gates, Render service `srv-dak1lvh42hec73blur00` was confirmed to use
the beta branch with auto-deploy off. Manual deploy `dep-dak3o3p5efls73fup88g`
selected the verified commit, completed its build/pre-deploy rollout, and reached
**live at 18:25:58 UTC** on September 14. The existing service and PostgreSQL
database were reused; no new infrastructure, plan change or API subscription was
created. [Deployed beta](https://landwolf-free-beta.onrender.com/).

The explicit command
`.venv/bin/python /workspace/scratch/bae2278276c6/check_free_research_deployed.py`
**Passed** (exit 0), running against real HTTPS and the deployed database from
**18:26:39–18:26:58 UTC**. It verified:

- Observed health and disabled payments; deployed JavaScript, CSS and logo bytes
  matched the exact local production build by SHA-256.
- Anonymous research returned 401, missing CSRF returned 403, invalid coordinates
  returned 422, and authenticated research succeeded. Cookies were Secure,
  HttpOnly and SameSite=Strict.
- The source API retained all 50 states, seven sale-feed adapters and five research
  sources. Current listing search and coverage counts agreed on 2,529 records.
- Dallas City Hall's street address returned **ready** Census, FEMA, USGS and NRCS
  results, correctly labeled as an approximate Census location. NC parcels were
  correctly outside that source's coverage.
- The NC State Capitol point returned **ready** results from **all five sources**.
  NC parcel `1703790137` was returned with its value type explicitly `Assessed`;
  source text states that tax values are not market values or asking prices.
- A repeated NC query returned cached public facts with unchanged original
  retrieval timestamps. Public owner fields were absent from the returned facts.
- A synthetic account's saved record persisted through research and logout/login;
  the revoked session could not research. The test save was removed and the final
  test session revoked. One synthetic account was created, without sending email;
  its generated credentials were never printed or persisted.

These are observed sample locations, not proof of complete nationwide records or
continuous provider availability. In particular, the earlier local NC interruptions
remain relevant; the deployed successful check does not erase them.

A controlled cloud browser reloaded the deployed login page, observed the supplied
brand, free-beta/all-50-state copy and sign-in gate, and measured a 1,348px document
inside a 1,363px viewport with no horizontal overflow. An initial image-role locator
timed out; no image-dimension result is claimed from that failed call. A subsequent
DOM/layout check succeeded, and the HTTPS check independently verified exact logo
bytes. An authenticated browser journey on the live Render service was **Not run**;
authenticated Chromium flows ran in hosted CI, while actual deployed authentication
and public APIs were exercised through HTTPS above.

Render application warning/error query **18:25:19–18:28:12 UTC** returned zero
matching entries. This is a bounded observation, not a guarantee of future uptime.

Changed files: `landwolf/research.py` implements the bounded public adapters and
contracts; `main.py` adds authenticated research and source discovery; `cli.py`
adds explicit live research checks; `web/app.ts`, `web/index.html`, `web/styles.css`
add the research workflow; research fixtures/tests and the browser suite cover its
behavior. `AGENTS.md`, `README.md`, `SOURCES.md` and `FREE_DATA.md` document commands,
coverage and limitations. No database migration or new dependency was required.

The final follow-up to this log changes documentation only; it does not change the
deployed runtime. MLS, nationwide assessor/deed/title/lien records, independent
market valuations, email verification/password recovery and tested backup restore
remain outside the completed feature scope.


## Production domain promotion — September 14, 2026

Owner authorized production at `landwolf.ai` / `www.landwolf.ai`, with payments
still disabled. This change reuses the rebuilt service and database, preserves
accounts/saves and branding, and adds an explicit three-origin allowlist. Writes
require both an allowed Origin and its matching Host; cookies remain host-only.
Render performs the canonical apex/www redirect. No dependencies or schema changed.

Local commands ran from 20:47 UTC after the final runtime/test edits:

| Command (from beta unless noted) | Observed local result |
| --- | --- |
| `.venv/bin/ruff format --check landwolf tests scripts` | **Passed** (exit 0) |
| `npm run format:check` | **Passed** (exit 0) |
| `.venv/bin/ruff check landwolf tests scripts` | **Passed** (exit 0) |
| `npm run lint` | **Passed** (exit 0) |
| `.venv/bin/mypy landwolf` | **Passed** (exit 0) |
| `npm run typecheck` | **Passed** (exit 0) |
| `.venv/bin/pytest -q -m 'not browser'` | **Passed** (exit 0) — 210 tests |
| `.venv/bin/python scripts/check_postgres.py` | **Failed** (exit 1) — disposable PostgreSQL unavailable locally |
| `npm run build` | **Passed** (exit 0) |
| `.venv/bin/pytest -q -m browser` | **Failed** (exit 1) — Chromium executable unavailable; no browser pass claimed |
| `.venv/bin/python -m build` | **Passed** (exit 0) |
| `.venv/bin/python scripts/check_package.py` | **Passed** (exit 0) |
| `.venv/bin/bandit -r landwolf` | **Passed** (exit 0) |
| `.venv/bin/pip-audit --local --skip-editable` | **Passed** (exit 0) |
| `npm audit --audit-level=moderate` | **Passed** (exit 0) |
| `npm run secrets` | **Passed** (exit 0) |
| `git diff --check` | **Passed** (exit 0) |
| `git status --short` | **Passed** (exit 0) |
| `PYTHONPATH=. /workspace/scratch/bae2278276c6/legacy-venv/bin/pytest -q` | **Failed** (exit 1) — 48 passed, 5 existing missing-env-fixture failures |
| `.venv/bin/python -m landwolf.cli sync` | **Passed** (exit 0) |

The initial targeted command `.venv/bin/pytest -q tests/test_domains.py
tests/test_config.py` exited 1 (69 passed / 1 failed): the new save-persistence
assertion used `items` instead of the existing response key `results`. The assertion
was corrected, then the complete 210-test suite passed without weakened gates.
`.venv/bin/ruff format landwolf tests scripts` and `npm run format` both exited 0;
the resulting diff was reviewed. Existing httpx/Starlette and npm environment
deprecation warnings remain. Production build, package and all security scanners
passed; live source sync passed independently of fixture tests.

Hosted CI, production deployment and final DNS/HTTPS checks are pending at this
checkpoint; this section does not claim them as passed. The Render CLI is not
installed locally, so CLI Blueprint validation has not run.

DNS inspection found Spaceship authoritative servers `launch1.spaceship.net` and
`launch2.spaceship.net`; apex A is already `216.24.57.1`, and www CNAME still targets
`landwolf-mw8m.onrender.com`, both with 60-second TTL. Existing domains were verified
and certificated on the legacy service, redirecting apex to www. Desired cutover
uses the rebuilt service, reverses that redirect, and updates only the www CNAME
to `landwolf-free-beta.onrender.com`. Apex has no AAAA or CAA records.

Spaceship's browser stayed on an explicit Cloudflare security-verification loop
after one reload; botDetection reported `challenge_loop` and attempts stopped.
No registrar DNS mutation has occurred at this checkpoint.


### Production deployment and domain association — observed result

Runtime commit `9483d455fa0389960b3dc3fa7161618781ab431e`, tree
`00ed55464fb8fef870d6dca6e2b39388a0680c8d`, passed both hosted workflows:
[push 34895361976](https://github.com/lupu-spec/Landwolf/actions/runs/34895361976)
(job `104147881035`) and
[PR 34895367562](https://github.com/lupu-spec/Landwolf/actions/runs/34895367562)
(job `104147898978`). All configured steps succeeded. Observed push-job logs confirm
210 unit/API tests, all three Chromium journeys, disposable PostgreSQL integration,
format/lint/type checks, production build/package, Bandit, both dependency audits,
secret scanning and diff integrity. Each hosted command listed in the local table
above (except the separately run legacy suite and live source sync) exited 0; hosted
setup also ran `uv sync --frozen --dev`, `npm ci` and
`.venv/bin/playwright install --with-deps chromium` successfully. The existing legacy
Test/release/preflight failures are separate and were not bypassed or called passed.

An initial Git fetch briefly returned the old branch tip, so the staged-tree
comparison failed. A subsequent explicit ref fetch obtained the published commit;
`git diff --cached --quiet 9483d455fa0389960b3dc3fa7161618781ab431e` exited 0. The
local branch was then aligned without discarding changes. GitHub's created tree
exactly matched local `git write-tree`.

Render merged only `LANDWOLF_PUBLIC_ORIGIN`, `LANDWOLF_ADDITIONAL_ORIGINS` and
`LANDWOLF_PAYMENTS_ENABLED`, preserving other environment variables and the database.
The environment update itself triggered deploy `dep-dak5tkvf3r2c73c76r9g`; no duplicate
manual trigger was issued. Render confirmed the exact runtime commit above and
**live at 20:54:15 UTC**, September 14, 2026. Automatic branch deployment remains off.
Service `srv-dak1lvh42hec73blur00` and its existing PostgreSQL database were reused;
no new service, plan upgrade, billing integration or database migration was created.

**Passed**, exit 0:
`LANDWOLF_CHECK_ORIGIN=https://landwolf-free-beta.onrender.com .venv/bin/python
/workspace/scratch/bae2278276c6/check_production_deployed.py`, from beta,
20:54:36–20:54:53 UTC. Actual deployed HTTPS verified health, disabled payments,
exact built JS/CSS/original-logo bytes, FREE ACCESS text, anonymous denial, secure
host-only cookies, authenticated search/research, CSRF, coordinate validation,
50-state coverage metadata, seven sale feeds, five research sources and 2,529
current listings. Dallas address research returned four ready national sources;
Raleigh returned all five sources ready. Source-cache timestamps and saved-property
persistence across logout/login passed. That check removed its own test save and
revoked its session; its synthetic account remains, with no email sent or credentials
printed/persisted. This remains sample availability, not complete nationwide coverage.

The legacy primary `www.landwolf.ai` binding was removed in Render; Render also
removed its associated apex redirect. The legacy service and database were retained.
Adding `landwolf.ai` to the rebuilt service automatically added a www-to-apex
redirect. The apex verified immediately; www initially showed Waiting for DNS.
After the explicit Verify action, the Render dashboard showed **Verified** and
**Certificate Issued** for **both domains**. The www row explicitly redirects to
`landwolf.ai`. The existing Render subdomain remains enabled.

This is observed Render configuration, **not a successful custom-domain HTTP check**:

- The Python HTTPX batch requested `https://landwolf.ai/`, `/api/health`, and
  `https://www.landwolf.ai/`; all returned ReadTimeout. The diagnostic batch exited
  0 because it records failures, so its exit does not indicate successful requests.
- HTTP requests to both names returned a workspace-generated Site Unavailable page
  with `x-openai-site-blocked: true`, not an application response or verified HTTPS
  redirect. The cloud browser's apex visit showed 502 / connection refused. No
  routing fix or nationwide availability is inferred from these failed checks.
- `.venv/bin/python /workspace/scratch/bae2278276c6/check_domain_account_continuity.py`
  created one synthetic account and save on the Render address, then paused before
  visiting the apex. It was interrupted after the access block was identified
  (exit 1); no completed evidence/cleanup file was written. Live cross-domain
  continuity is **Not run**, and cleanup of that single synthetic save/session was
  **not confirmed**. Account/save continuity passed in the isolated tests.
- The full apex variant of `check_production_deployed.py` was **Not run** after the
  access block. No authenticated custom-domain browser journey is claimed.

**Passed**, exit 0, both commands from beta:
`.venv/bin/python /workspace/scratch/bae2278276c6/check_production_dns.py before`
and the same command with `after`. Google and Cloudflare public resolvers agreed
at 20:52 and 20:59 UTC: apex A `216.24.57.1` and www CNAME
`landwolf-mw8m.onrender.com`, TTL 60; Spaceship remains authoritative. Neither
resolver returned apex MX/TXT/AAAA/CAA records; www's alias chain has no AAAA address.
No DNS records were changed. These observations verify public resolution at those
resolvers, not every cache on the internet. The remaining registrar change is:

| Host | Type | Required target | TTL |
| --- | --- | --- | --- |
| `www` | CNAME | `landwolf-free-beta.onrender.com` | 60 seconds (or provider default) |

Keep the existing apex A record. Leave unrelated records intact. Render accepted
the existing www alias, which already resolves into Render, but it still
names the old service; update it to match the new service before retiring legacy.
Spaceship remained blocked by its security-verification loop; the control-browser
skill required stopping there after one recovery attempt. The owner must make
the registrar edit or complete secure browser access. Then verify both custom
domains from an unrestricted browser, including www/HTTP redirects and sign-in.
The deployment is complete; final DNS cleanup and custom-domain verification remain
open. No claim is made that every DNS server updated or every user can reach it.

A subsequent browser visit to the Render address observed the original logo,
FREE ACCESS, all-50-state description and sign-in gate. No authenticated cloud
browser journey was run. A bounded Render application warning/error query for
20:53:39–21:00:00 UTC returned zero matching entries.

A local Python/YAML check parsed `render.beta.yaml`, instantiated Settings from its
non-secret environment values, and confirmed disabled payments, both domain names,
auto-deploy off and preserved resource names (exit 0). This is application
configuration validation; Render CLI/platform Blueprint validation remains Not run.

This follow-up records evidence only. The deployed runtime is unchanged. Email
verification/password recovery, a tested backup restoration, MLS access and complete
county-level foreclosure/tax/parcel coverage remain outside this release.

## Responsive heading spacing — September 19, 2026

The login-page headings now use responsive line spans instead of hidden decorative
break elements, retaining natural word spacing at small widths. A Chromium regression
assertion checks the rendered 790px
text for “Understand the opportunity.” and “Your next opportunity starts here.”

After the final code change, these commands passed locally: `uv sync --frozen --dev`;
both configured format checks; both linters; Python and TypeScript type checks;
`.venv/bin/pytest -q -m 'not browser'` (210 passed); `npm run build`; Python package
build and package inspection; Bandit; pip and npm dependency audits; secret scanning;
and `git diff --check`. The first browser-suite attempt ran but failed all three cases
before page load because the Chromium executable was absent. A subsequent
`.venv/bin/playwright install chromium` attempt was interrupted after the approved
download endpoint returned HTTP 502 and then timed out. These are **Failed**, not
passed browser gates. Hosted CI must run and pass the three Chromium journeys before
deployment. No dependency or lockfile changed.

The first hosted browser run checked 900px, outside the affected `max-width: 800px`
rule, and failed the new assertion. The second checked 790px but confirmed that a
hidden `br` still contributed an accessibility-text line boundary. Both runs had two
other browser journeys pass, and neither was treated as verification. The final
implementation replaces those breaks with block/inline responsive spans; a new hosted
run is required before deployment.

The third hosted run showed that Playwright `inner_text()` preserves a line boundary
around the inline span even though the responsive CSS applies. It therefore failed
the sentence-substring assertion while the other two journeys passed. The regression
now asserts the actual rendering invariant (`display: inline`) and uses DOM text with
whitespace-aware matching to prove the words cannot concatenate. A fourth hosted run
is required; the preceding failed runs remain recorded as failures.

Final hosted push run
[35462636178](https://github.com/lupu-spec/Landwolf/actions/runs/35462636178),
job `105949119339`, **Passed** every configured step: locked installs, format,
lint, types, 210 unit/API tests, disposable PostgreSQL integration, all three
Chromium journeys (including the 790px heading-spacing regression), production
package, security scans and diff integrity. Runtime commit
`81b1efb776077ad6063a08501006785f4c1af9b2` was manually deployed because
auto-deploy remains off. Render deploy `dep-dandlm6gekts738ko650` reached **live**
at 18:57:21 UTC on September 19, 2026.

After deployment, the explicit HTTPS check against the Render address exited 0:
`/api/health` and `/` returned 200, payments remained disabled, and deployed HTML/CSS
contained both responsive heading spans and the block-to-inline `max-width: 800px`
rules. Neither joined-word string appeared in the HTML. A bounded Render application
warning/error query covering deployment through 18:57:55 UTC returned zero entries.


## Premium trust beta — September 19, 2026

Scope: isolated `codex/landwolf-premium-staging` branch and
[PR 2](https://github.com/lupu-spec/Landwolf/pull/2). Production resources and DNS
were not changed. Priorities 2–4 are typed extension contracts, not enabled products.

Initial local gates on the priority-one implementation:

| Command (from beta unless noted) | Observed result |
| --- | --- |
| `.venv/bin/ruff format --check landwolf tests scripts` | Exit 0 |
| `npm run format:check` | Exit 0 |
| `.venv/bin/ruff check landwolf tests scripts` | Exit 0 |
| `npm run lint` | Exit 0 |
| `.venv/bin/mypy landwolf` | Exit 2: local cache/internal error |
| `MYPY_CACHE_DIR=/dev/null .venv/bin/mypy landwolf` | Exit 0, 20 source files |
| `npm run typecheck` | Exit 0 |
| `npm run test:unit` | Exit 0, 4 passed |
| `.venv/bin/pytest -q -m 'not browser'` | Exit 0, 264 passed; two dependency deprecation warnings |
| `npm run build` | Exit 0 |
| `.venv/bin/python -m build` | Exit 0 |
| `.venv/bin/python scripts/check_package.py` | Exit 0 |
| `.venv/bin/bandit -r landwolf` | Exit 0, no issues identified |
| `.venv/bin/pip-audit --local --skip-editable` | Exit 0, no known vulnerabilities |
| `npm audit --audit-level=moderate` | Exit 0, zero vulnerabilities |
| `npm run secrets` | Exit 0, including staging Blueprint |
| `git diff --check` (repository root) | Exit 0 |

Local `.venv/bin/playwright install --with-deps chromium webkit` failed (exit 1):
system-package installation denied setgroups/setuid operations. The bounded browser-only
install also failed (exit 1) with CDN timeouts/502. The actual browser command
`.venv/bin/pytest -q -m browser` exited 1: all 16 journeys failed before page load
because their executables were missing. These runs are not browser verification.
Hosted CI installs both engines and must supply the browser evidence.

A disposable SQLite live database was initialized explicitly with `init-db` (exit 0)
after an initial sync failed because the empty database had no tables (exit 1).
The subsequent real `.venv/bin/python -m landwolf.cli sync` also exited 1: seven feeds
were ready, one unavailable. Observed record counts: Arkansas 277, Texas 30, USDA 18,
Treasury 15, Alaska 170, Michigan 8, Minnesota DOT 4; total 522. The IRS adapter failed
closed because the site did not apply the requested real-estate/tax-seizure filters.
A separate bounded diagnostic reproduced that exact parser rejection. No IRS records
were fabricated or imported with unconfirmed filters.

The Minnesota records were 139624 (5.03 acres, September 30 bid opening), 139574
(17,005 square feet converted to acres), 139595 (6.74 acres), and 139662 (17,962 square
feet converted to acres). Asking prices, parcel IDs and coordinates remained null.
Original source links and page-level update dates were retained. Successful retrieval
does not establish continued availability, title, a valuation or complete coverage.

Legacy checks ran in the separate existing legacy environment. Bare `pytest -q`
was unavailable (127); that environment's `pytest -q` without `PYTHONPATH` failed
collection (4). With `PYTHONPATH=.`, the actual run completed: 48 passed, 5 failed,
exit 1. Those five legacy billing tests require absent `.env.live.example` or
`.env.sandbox.example` files. Legacy application/billing tests were not changed.

The Render Blueprint passed JSON Schema validation against
`https://render.com/schema/render.yaml.json` (exit 0) using an isolated tooling
environment. Initial attempts lacked tooling dependencies and then used a nonexistent
SchemaStore URL; neither was a successful validation. Render CLI/platform validation,
container build, hosted staging HTTPS and actual sender delivery are not established
by JSON Schema validation. The Blueprint has not been provisioned.

The first Git push was rejected by automatic approval review until destination
ownership could be established. GitHub confirmed authenticated user `lupu-spec` owns
the public repository and has push permission. The retry passed review but the shell
had no GitHub credential. The authenticated GitHub connector then published the
branch; the remote tree was checked equal to the local committed tree.


First hosted beta run [35475761587](https://github.com/lupu-spec/Landwolf/actions/runs/35475761587)
(commit `fb5b1d6880080f49202d457b805979ff419c3950`) passed locked installs, both
formatters/linters/type checkers, unit/API tests, PostgreSQL integration and exact
row-digest backup restoration across all 11 tables. Browser result: 12 passed,
4 failed. Two failures were 320px coverage overflow with 200% text in Chromium
and WebKit; the other two were test email links navigating within the same document,
so the startup token handler was not invoked. Corrections allow source cards,
filter controls and navigation to wrap, and open email links from a fresh document.
The tests retain their original functional and overflow assertions. Screenshots of
the 390px Explore and 1440px Research views were downloaded and visually inspected;
the source fixtures are synthetic, not live listings. A new passing hosted run is
required for the corrected implementation. The subsequent local backend run passed
265 tests (exit 0), including rejection of unsupported valuations and implicit consent.


Second hosted beta run [35476124085](https://github.com/lupu-spec/Landwolf/actions/runs/35476124085)
(commit `a3bad133d595ecab14dd8bf10f4d74e9b408b628`) passed the earlier code/database
steps again, with 265 backend tests. Browser result: 14 passed, 2 failed. Both
email verification/recovery journeys now passed. Only the 320px doubled-text page
width assertion failed in both engines. Downloaded screenshots measured 329px wide
and showed the oversized Coverage heading extending past its card. The correction
uses a smaller responsive heading, normal text wrapping, and a navigation grid that
stacks based on available space and font size. The horizontally scrollable data
table receives a keyboard focus target and accessible label. Global page-width
assertions remain unchanged; another hosted run is required.


### Final implemented runtime: passed beta gates

[Hosted run 35476407770](https://github.com/lupu-spec/Landwolf/actions/runs/35476407770),
job `105986296342`, completed successfully for runtime commit
`7c1e5947d8cef02a0b2861d61fe9849ba5ac0f00`.

Every configured beta step passed, with exit 0 for its commands: locked environment
installation (`uv sync --frozen --dev`, `npm ci`, Playwright Chromium/WebKit install),
Ruff/Prettier format checks, Ruff/ESLint, canonical `.venv/bin/mypy landwolf` and
TypeScript, `npm run test:unit` (4 passed), `.venv/bin/pytest -q -m 'not browser'`
(265 passed), `.venv/bin/python scripts/check_postgres.py`, and
`.venv/bin/python scripts/check_restore.py` (11 tables restored with exact row digests).
`npm run build`, `.venv/bin/pytest -q -m browser` (16 passed),
`.venv/bin/python -m build`, `.venv/bin/python scripts/check_package.py`,
`.venv/bin/bandit -r landwolf`, `.venv/bin/pip-audit --local --skip-editable`,
`npm audit --audit-level=moderate`, `npm run secrets`, `git diff --check` and
`git status --short` also passed. Security scanners reported no issues/known
vulnerabilities; this is not a guarantee that no vulnerability exists.

Browser coverage: Chromium and WebKit at 320, 390, 768 and 1440 CSS-pixel widths;
authentication, Explore/list defaults, property evidence, Research handoff/summary,
source details and roadmap, county gaps, no horizontal page overflow, and the
coverage page with 200% root text size. Two additional journeys consume real
one-use account tokens with a locally captured test mail transport. Existing
Saved-removal, scenario, map/list and stale-response regressions also passed.
These are emulated viewport checks on Linux engines, not physical-device Safari
certification, a full accessibility audit, or real email-delivery verification.

The run's `beta-browser-evidence` artifact retains screenshots for seven days.
The earlier failed runs remain documented above. Separate legacy workflow/test
failures do not become passes because the beta workflow is green.

Not run/not provisioned: staging service and database creation, a new container
build, Render platform Blueprint validation, hosted staging HTTPS/browser checks,
a staging/production backup restore, real Resend delivery and sender-domain setup.
The public Blueprint JSON Schema check passed separately. As selected by the owner,
resource provisioning follows review of `render.staging.yaml`; no production
service, domain binding or database was changed. The free review database expires
after 30 days; hosted backups require separate configuration. IRS live-filter
validation remains unavailable, and nationwide county/MLS coverage remains partial.


Final screenshot inspection covered 390px WebKit Explore, 1440px Chromium Research,
and the top of the 320px Chromium coverage page at doubled text. Navigation now
stacks without splitting labels across narrow columns, and the Coverage heading
fits its card. Final doubled-text screenshots from both engines measured exactly
320px wide. Large data tables scroll inside their labeled region; no global page
clipping rule hides overflow. Local final diff checks and a repeated secret scan
passed. The follow-up commit changes documentation only; the runtime remains the
one verified by the successful hosted run above.

### Staging provisioning attempt — 2026-09-20

The owner approved the proposed free staging resources. Read-only Render calls
confirmed no staging service exists and an active free `landwolf-db` already
occupies this workspace's free PostgreSQL allowance. The official
[free-resource documentation](https://render.com/docs/free) allows one active free
database per workspace. No create, delete, upgrade or deploy operation was issued.
Production remains unchanged. The Render Dashboard showed its sign-in form;
authenticated connector access does not establish a signed-in browser session.

Prepared `render.staging.paid.yaml` as an alternative requiring approval of an
additional recurring charge. The observed pricing page lists $6/month for
`0.1c-256mb` and $0.30/GB for database storage. The proposal fixes storage at 1 GB,
disables storage autoscaling, blocks external database access, and retains a free
web service, disabled payments/email and disabled automatic deploys.

Verification actually run after this configuration-only change:

- **Passed:** `uv run --no-project --isolated --with jsonschema --with pyyaml python`
  with a stdin script loading both staging YAML files and validating each via
  `jsonschema.Draft202012Validator` against the cached official Render schema at
  `/workspace/scratch/bae2278276c6/render-schema.json`; exit 0.
- **Passed:** `./node_modules/.bin/prettier --check ../render.staging.paid.yaml`,
  `./node_modules/.bin/secretlint ../render.staging.paid.yaml --no-terminalLink`,
  and `npm run secrets` from `beta/`; each exited 0.
- **Failed preliminary tooling probe:** `python -c 'import jsonschema, yaml;
  print("Schema validation libraries available")'`; exit 1 because the default
  Python lacks jsonschema. The isolated command above supplied the tooling.
- **Not run:** Render platform Blueprint validation, new Docker build, provisioning,
  hosted staging health/browser/email checks, or a staging backup restoration.
  Runtime tests were not rerun for this configuration/documentation-only change.
  GitHub beta runs 35476673101 and 35476671217 succeeded on the preceding commit
  `1ce03346c8e457aab24138b97ea82092e4a79338`; these do not validate deployment of
  the new paid alternative. Separate legacy workflows still fail.

### Staging deployed and checked — 2026-09-20

The owner subsequently approved the $6.30/month isolated database. GitHub sign-in
to Render succeeded; the dashboard accepted `render.staging.paid.yaml` and showed
the same estimate before deployment. Created:

- Blueprint `exs-dantsjegekts73a5njc0`.
- Free Oregon web service `srv-dantt23tqb8s73d55dfg`.
- Separate Oregon PostgreSQL 18 database `dpg-dantsp3tqb8s73d54hgg-a`,
  `0.1c-256mb`, 1 GB, storage autoscaling off, external IP allow list empty.
- URL: https://landwolf-premium-staging.onrender.com/ .

Initial deployment `dep-dantt2btqb8s73d55e30` failed with status 127 because Render
treated the nested quoted shell command as an executable name. No schema migration
ran in that attempt. Replaced it with `/bin/sh /app/landwolf/start_staging.sh` in
both staging Blueprints. The script refuses non-staging environments, exits on a
failed migration, and replaces itself with the normal server after success.
Production's entry point is unchanged. Regression tests cover all three outcomes.

Startup runtime commit `10aa75971911f2163f918ea313a8e3421ede07c1` passed all beta
gates in [run 35513575841](https://github.com/lupu-spec/Landwolf/actions/runs/35513575841),
job `106085613310`: 268 backend tests, 4 frontend tests, 16 browser journeys,
PostgreSQL integration, exact restore digests for 11 disposable CI tables,
format/lint/types, package/build and security checks. Final deployed commit
`3f29a6ad3ae33ad490f55080b08fde5761953707` also passed all beta gates in
[run 35513784253](https://github.com/lupu-spec/Landwolf/actions/runs/35513784253).
The commands are the canonical beta commands documented in the earlier successful
run and `beta/AGENTS.md`; each completed with exit 0 in these hosted jobs.

Render deployment `dep-danu0kjtqb8s73d5i2j0` became **live** at 13:32:51 UTC.
Observed application logs report schema v4 ready, successful application startup,
and listening on `0.0.0.0:10000`. The subsequent error-level log query returned no
entries for the period beginning 13:32:46 UTC. Production remained on its prior
live deployment `dep-dangjc142hec73eebq10`, commit `5f651785...`, when rechecked.

#### Hosted verification

[Run 35513842562](https://github.com/lupu-spec/Landwolf/actions/runs/35513842562),
job `106086314948`, ran `.venv/bin/python scripts/check_hosted_staging.py`
successfully (exit 0) against the actual deployed service. The check source is in
commit `92f6db0d91028b9ca695c391d945a4053015e10d`; that follow-up adds test tooling,
not a different deployed app runtime. Passed:

- HTTPS health and schema/database readiness; environment is staging; payments
  and outbound email disabled; `noindex`; unauthenticated sources/capabilities/
  search rejected; retired Saved endpoint absent.
- Four Chromium/WebKit journeys at 390px and 1440px: registration/sign-in,
  real inventory, property evidence, Research context handoff, county coverage,
  session persistence across reload and sign-out. Page/dialog overflow assertions
  and uncaught-browser-error checks passed.
- An authenticated live reference-research request at 35.7804, -78.6391 returned
  five sources with overall status `ready`. Missing-CSRF search was rejected.
- Seven inventory feeds reported ready: Minnesota DOT, Arkansas COSL, Texas GLO,
  USDA, Treasury, Alaska DNR and Michigan DNR. IRS reported unavailable. This is
  observed retrieval status, not a guarantee of data correctness or nationwide coverage.

The workflow installed locked dependencies with `uv sync --frozen --dev` and
`.venv/bin/playwright install --with-deps chromium webkit`, and ran Ruff format/lint
on the smoke script, all successfully. Artifact `10606540567` contains 16 screenshots
with seven-day retention. Downloaded archive via `curl` (exit 0) and visually
inspected mobile WebKit Explore/Coverage and desktop Chromium property evidence.
Labels, navigation, filters and evidence were readable with no clipped page width.
The observed Explore screen showed 510 active results. One disposable account with
a generated password and reserved example.com address remains in staging; no user
accounts were copied, and credentials/session state were not saved in artifacts.

#### Local command evidence and limitations

- **Passed:** `uv sync --frozen --dev`; repaired a stale local environment whose
  missing interpreter caused the initial `.venv/bin/pytest` invocation to exit 127.
- **Passed:** `.venv/bin/ruff format --check landwolf tests scripts`,
  `.venv/bin/ruff check landwolf tests scripts`,
  `.venv/bin/pytest -q tests/test_staging_startup.py` (3 passed), and
  `/bin/sh -n landwolf/start_staging.sh`, exit 0.
- **Passed:** both revised Blueprints against the cached official Render schema
  using the same isolated JSON Schema validation command above; Prettier checks
  for those YAML files and `.github/workflows/staging-smoke.yml`; configured
  Secretlint scans of all new/changed scripts, tests and configuration; diff checks.
- **Passed:** Ruff format/lint and Python compilation of `check_hosted_staging.py`.
  Initial lint caught a callback loop binding and line length; a follow-up format
  check caught print wrapping. These were corrected before publishing/running it.
- **Failed preliminary secret scan:** running Secretlint from the repository root
  could not find the beta config. Re-running from `beta/` succeeded; the original
  shell's trailing successful diff check did not make that scan a pass.
- **Passed:** `curl --fail --silent --show-error --max-time 45
  https://landwolf-premium-staging.onrender.com/api/health`, exit 0, returned
  `{"status":"ok","version":"0.2.0","payments_enabled":false}`. Earlier 30-second
  request during the failed startup timed out with curl exit 28.
- **Unavailable:** direct database inspection through Render's read-only query
  connector failed with EOF/TLS errors. External database access remains blocked;
  successful application health and hosted authenticated journeys establish the
  internal application/database path, not successful connector access.
- **Not run:** real email delivery, physical-device tests, a full accessibility
  audit, or restoration of a staging/production snapshot. Disposable CI restore
  success is not a completed restore of this hosted database. These remain gates
  before production promotion; the free web service can sleep and pause refreshes.
- **Blocked optional setting:** automatic approval review rejected changing
  Blueprint Auto Sync from Yes to No, stating future synchronization changes were
  outside the deployment approval. The edit was cancelled. Service auto-deploy
  is off, but linked Blueprint edits can still sync automatically.

No production deployment, domain, payment, account migration or database deletion
was performed. IRS availability and separate legacy workflow failures remain open.

## Versioned release and maximum-bid display removal — September 21, 2026

Owner requested promotion of the premium beta to `landwolf.ai`, a production/beta
version ledger, and removal of the navy Model Maximum Bid card while keeping the
three white simulation metrics. Runtime candidate `f96208d897dc22c48f685237eb9477ba1c0b9aa8`
is v0.3.1. It retains median net profit, probability of loss and median ROI, with
three desktop columns and one mobile column. Maximum-bid display/copy is removed;
the existing API field remains for compatibility. Logo, free access, authentication,
scenario assumptions and permanent Saved removal are unchanged.

Versioned v0.3.0 introduced `/api/version` (version, environment, validated commit),
a footer link to `RELEASES.md`, consistent package versions and version regression
checks. It was deployed only to staging, commit
`a8157056090bb39138d334da2eeb7ae59555abe9`, deployment
`dep-danudomk1f9s73a0jvu0`, live September 20 at 14:01:02 UTC.
All release gates passed in [run 35514939265](https://github.com/lupu-spec/Landwolf/actions/runs/35514939265).
Hosted checks first failed waiting five seconds for property cards immediately
after startup. The unchanged warmed service passed all four journeys on retry,
job `106089989694`, [run 35514939253](https://github.com/lupu-spec/Landwolf/actions/runs/35514939253).
The v0.3.1 hosted check now allows 45 seconds for assertions on the free staging
service and additionally verifies the three-card simulation in both browsers.

### Recovery evidence

Render production recovery has a three-day PITR window. Logical exports from
September 20 13:48 UTC and September 21 13:32 UTC were observed available; Render
states at least seven days' export retention. This is not an off-provider backup.

On September 21, the actual September 20 13:50 UTC staging export was restored
into a freshly named logical database on the existing staging PostgreSQL instance.
No paid instance, network allowlist, production database or customer password was
changed. PostgreSQL 18 `pg_restore` supplied pre/post schema SQL; Psycopg COPY
restored the archive table payloads. Every row matched across all 11 tables.
Snapshot SHA-256: `a71868fd2128b36090c416e12b310ce96994aaad06bff3cc7df48a5cab5357ac`.
The v0.3.0 app then passed sign-in, inventory search and field-evidence queries
against that restored database. Only a disposable `@example.com` account in the
restored copy received a temporary password, after row comparison; no production
or staging account was changed. The temporary database was dropped afterward.
Earlier rehearsal attempts caught an archive terminator mismatch, an empty
credential field and selection of a non-test account; each stopped safely and
any created temporary database was cleaned up. Final rehearsal passed.

A credential-hash checkpoint was rejected by automatic safety review as unnecessary
credential access. The safer production checkpoint reads only account IDs/counts
and schema version: 14 accounts, schema v3, ID-set digest
`22a39fc295ebee288736414b68fc0e5b0674931e48a3c884e1872205767f4ccf` before migration.
An old schema-v3 image cannot serve schema v4. Rollback requires coordinated data
restoration/reconciliation; prefer a tested fix forward. Existing accounts must
remain intact during the additive migration.

### Local v0.3.1 commands

| Command from `beta/` | Result |
| --- | --- |
| `npm run format` | Passed; formatting applied and diff reviewed. |
| `.venv/bin/ruff format --check landwolf tests scripts` | Passed before hosted-smoke edit; final full check delegated to CI. |
| `.venv/bin/ruff format landwolf tests scripts` | Passed after final code edits. |
| `.venv/bin/ruff check landwolf tests scripts` | Passed. |
| `npm run lint` | Passed. |
| `.venv/bin/mypy landwolf` | Failed: local internal cache error. |
| `.venv/bin/mypy --cache-dir=/tmp/landwolf-v031-mypy landwolf` | Passed, 21 source files. |
| `npm run typecheck` | Passed. |
| `npm run test:unit` | Passed, four tests. |
| `.venv/bin/pytest -q -m 'not browser'` | Passed, 275 tests; 16 browser tests belong to their separate gate. |
| `git diff --check` and `git status --short` (repository root) | Passed; only intended release changes. |

After session resumption, an initial local pytest invocation failed because the
transient Python interpreter had disappeared. `uv sync --frozen --dev` restored
the locked environment and `.venv/bin/pytest -q tests/test_version.py` passed all
seven version tests. A local direct HTTPS check previously timed out; it was not
counted as a pass. Hosted checks supply actual HTTPS/browser evidence.

Email remains disabled in the owner's requested free release; actual sender setup
and delivery are not verified and remain prerequisites to enabling that feature.
No billing, partner delivery or licensed valuation service is activated. IRS
inventory remains unavailable; public data coverage is partial. Physical devices
and a complete accessibility audit were not tested. Legacy root workflows still
fail independently and are not reported as passing release checks.

### v0.3.1 hosted release gates

[Run 35615851635](https://github.com/lupu-spec/Landwolf/actions/runs/35615851635),
job `106386238990`, passed on the exact runtime commit. Commands actually run:
`uv sync --frozen --dev`, `npm ci`, Playwright installation;
`ruff format --check landwolf tests scripts`, `npm run format:check`;
`ruff check landwolf tests scripts`, `npm run lint`; `mypy landwolf`,
`npm run typecheck`; `npm run test:unit`; `pytest -q -m 'not browser'`;
`python scripts/check_postgres.py`; `python scripts/check_restore.py`;
`npm run build`; `pytest -q -m browser`; `python -m build`;
`python scripts/check_package.py`; `bandit -r landwolf`;
`pip-audit --local --skip-editable`; `npm audit --audit-level=moderate`;
`npm run secrets`; `git diff --check`; `git status --short`.
Python commands used `.venv/bin/` and succeeded. Result: 275 backend tests,
four frontend tests, 16 browser journeys, disposable PostgreSQL migration/restore,
build/package and security checks passed.

Staging deployment `dep-daokckdg1s2s738nf7c0` became live September 21 at
15:00:38 UTC. [Hosted run 35615851629](https://github.com/lupu-spec/Landwolf/actions/runs/35615851629),
job `106386238816`, passed the exact version/commit check, authentication/CSRF,
property evidence, three-card simulation, Research handoff, coverage, session
persistence/logout and no horizontal overflow in Chromium/WebKit at 390/1440px.
Live reference research returned ready. IRS remained unavailable; GLO/USDA were
refreshing at observation. Screenshot artifact `10645968080` was produced, but
local download returned HTTP 403, so those images were not visually reviewed here.

### Production observation

Render deployed the same v0.3.1 commit as `dep-daokek0ae00c73csh0ag`, live
September 21 at 15:05:01 UTC. The 14 pre-existing account IDs have the same
SHA-256 digest after the additive schema v3→v4 migration. The read-only post-check
excluded later-created accounts using `created_at <= 1790002864`; it read no
passwords or password hashes. No account reset, database replacement, billing
activation or DNS change occurred.

The first hosted production smoke attempt, job `106387968931`, observed the exact
version endpoint but then received HTTP 502 from `/api/health` during startup.
It failed, and the same job was rerun. Render's warning/error log query separately
returned a provider-side 503/502, so an error-free log scan is not verified.


The production rerun passed at 15:09 UTC: [run 35616356656](https://github.com/lupu-spec/Landwolf/actions/runs/35616356656),
job `106389452546`, executed `.venv/bin/python scripts/check_hosted_staging.py
--environment production`. It verified the exact runtime version/commit, HTTPS,
www redirect, disabled billing/mail, authentication/CSRF, live research, property
evidence, Research handoff, session persistence/logout, and coverage. All four
Chromium/WebKit journeys at 390/1440px passed, including the three white simulation
metrics, absence of Maximum Bid copy and horizontal-overflow checks. One disposable
test account was retained. Screenshots were generated but not visually reviewed.
An internal Render-shell HTTP check also returned 200 with version 0.3.1 from
both localhost and https://landwolf.ai/api/health. The independent production
release-gate [run 35616356560](https://github.com/lupu-spec/Landwolf/actions/runs/35616356560),
job `106387968985`, passed the same full command suite listed above.


## Hunt save durability repair — candidate v0.4.0-beta.5

Scope: isolated staging only; production and schema v5 remain unchanged.
The direct staging API probe on v0.4.0-beta.4 passed all five acreage bands,
POST 201, GET read-back, edit, fresh-login persistence, matching and cleanup.
Evidence: GitHub Actions run 36506203222. The earlier visual agent report lacked
network evidence and is not accepted as proof of failed persistence.

Local fault injection reproduced the defect before modification: malformed listing
validation and matching exceptions aborted the save (three failing regressions).
Preferences now commit before the independent matching transaction. Match errors
return a saved ID with an explicit unavailable status, not a false zero-match claim.
Database insert errors still return failure. UI confirmation requires the saved ID
in the refreshed account list; matching retry and visible save feedback are separate.

Local `PYTHONPATH=. pytest -q tests/test_hunt.py tests/test_hunt_save.py --tb=short`
passed 11 tests using the available Python environment, not the pinned CI environment.
Added PostgreSQL durability coverage and Chromium/WebKit failure/retry/reload cases.
Pinned format, lint, type, complete tests, build, security and deployment checks are
pending hosted execution; this entry does not claim a deployed fix.

## Investor feedback pilot — candidate v0.4.0-beta.7 (2026-10-04)

Built on `codex/billing-exemptions-admin` at `db65198`. No deployment was performed.
Adds schema-v7 investor invitations, explicit consent, fixed three-calendar-month
terms, scheduled required feedback, owner reporting and server-side cohort gates.
Existing non-cohort access and disabled payments remain unchanged. Reminder polls
do not extend idle login sessions. See `INVESTOR_PILOT.md` for the contract.

Commands below run from `beta/` unless identified otherwise. Final local results:

| Command | Result |
| --- | --- |
| `uv sync --frozen --dev` | Passed, exit 0 |
| `uv lock --check` | Passed, exit 0 |
| `npm ci` | Passed, exit 0 |
| `.venv/bin/ruff format --check landwolf tests scripts` | Passed, exit 0 |
| `npm run format:check` | Passed, exit 0 |
| `.venv/bin/ruff check landwolf tests scripts` | Passed, exit 0 |
| `npm run lint` | Passed, exit 0 |
| `.venv/bin/mypy landwolf` | Passed, exit 0; 24 modules |
| `npm run typecheck` | Passed, exit 0 |
| `npm run test:unit` | Passed, exit 0; 9 tests |
| `.venv/bin/pytest -q -m 'not browser'` | Passed, exit 0; 315 tests, 28 browser cases deliberately excluded from this command |
| `PYTHONPATH=. .venv-legacy/bin/pytest -q` (repository root; separately installed root requirements) | Passed, exit 0; 53 legacy tests |
| `npm run build` | Passed, exit 0 |
| `.venv/bin/playwright install chromium webkit` | Failed, exit 1; downloaded browser archive was invalid/unavailable |
| `.venv/bin/pytest -q -m browser --maxfail=1` | Failed, exit 1 before first browser launch; Chromium executable unavailable. Browser behavior is NOT verified. |
| `.venv/bin/python scripts/check_postgres.py` | Not run: no disposable `landwolf_ci` PostgreSQL service in this workspace |
| `.venv/bin/python scripts/check_restore.py` | Not run: no disposable PostgreSQL service/container |
| `.venv/bin/python -m build` | Passed, exit 0; candidate source archive and wheel built |
| `.venv/bin/python scripts/check_package.py` | Passed, exit 0 |
| `.venv/bin/bandit -q -r landwolf` | Passed, exit 0 |
| `.venv/bin/pip-audit --local --skip-editable` | Passed, exit 0; no known vulnerabilities, editable project excluded as specified |
| `npm audit --audit-level=moderate` | Passed, exit 0; zero vulnerabilities |
| `npm run secrets` | Passed, exit 0 |
| `git diff --check` (root) | Passed, exit 0 |
| `git status --short` (root) | Passed, exit 0; intended candidate modifications reviewed |

Earlier failures resolved: two new test assertions expected 404 for unauthorized
unenrolled acceptance; the explicit invitation authorization contract returns 403,
and the assertions were corrected to match that contract. Ruff import ordering
was corrected. Existing dependency findings were repaired with compatible locked
transitive updates only: brace-expansion 5.0.9→5.0.12, fast-uri 3.1.7→3.1.8,
urllib3 2.7.0→2.8.0. No audit rules or test gates were weakened.

Security review: response ownership comes from the authenticated session; no body
can select another account. Owner APIs require the immutable configured owner ID.
Writes retain origin/CSRF checks, strict bounded payloads, transaction rollback,
and replay constraints. Submitted feedback uses text nodes in the browser. No
secrets, production records, external messages, account grants or payments were
created. Two feedback browser journeys are committed for CI, but not claimed passed.

Release blockers: complete hosted browser and disposable PostgreSQL/restore gates;
confirm the intended Render workspace and current deployed source branch; inspect
existing owner-account configuration; then migrate and verify the exact live version,
commit, HTTPS, consent/survey flow and account continuity. Public endpoint attempts
from this environment returned an intermediary 'Site Unavailable' HTML response,
not application health JSON; this does not establish a production outage.


## 2026-10-04 — investor pilot released to staging and production

Version `0.4.0-beta.7`, runtime `4f52057d6499d420f6cfce6a9e97b1baa29d0dfe`.
All required hosted gates and eight deployed browser journeys passed. Render
reported staging `dep-db1alfh42hec73epuo7g` live at 19:37:40 UTC and production
`dep-db1amtou01pc73djnmm0` live at 19:40:41 UTC. Both reported schema v7 ready.
See [the complete release record](INVESTOR_PILOT_RELEASE.md) for commands, exact
evidence, resolved failures, backup scope, partial source coverage, and unexercised
live owner/investor operations. Earlier candidate limitations above are historical;
they were not counted as passing checks.

## Live billing candidate — 2026-10-04

- Passed: `python -m compileall -q beta/landwolf`.
- Passed before subsequent browser/docs/hardening additions: targeted local pytest
  run of live billing, feedback, admin, config and security: 93 passed. The local
  interpreter is Python 3.13.5 with preinstalled dependencies, not the locked CI
  environment. Re-run final candidate gates before release.
- Live Stripe account: charges and payouts enabled, no current requirements.
  Existing live recurring prices verified: $29/month and $299/year. No live
  subscriptions existed at inspection. Customer portal configured for cancellation
  at period end, invoices and payment-method updates; no charge was made.
- Production deployment, secure runtime keys, live Checkout and genuine webhook
  delivery: NOT VERIFIED. Render browser authentication expired. The read-only
  database connector cannot connect because the production database correctly
  blocks external connections; its network policy was not weakened.

## v0.4.2 source recovery and production wording — candidate

Baseline: live Render commit `baf4c1ffdd26710271dec6575d2442a877b1c4ac`.
The staging branch has no commits ahead of this baseline; its completed features
are already included. No unfinished valuation, partner or parcel integration is enabled.

Changes: handle MnDOT's explicit empty bid section without crossing into unrelated
links; exclude Treasury's undated teasers without sale IDs; exclude IRS cards marked
as external-sale promotions. Retain URL restrictions, bounded retrieval, source
provenance and snapshot quarantine. Remove obsolete product labels from UI/status/
model copy; correct current feature documentation. Infrastructure names and historical
release records retain their existing identifiers. No schema/dependency changes.

The baseline browser test contained literal backslash-n characters at the annual-plan
selection step and could not parse. Corrected to actual line breaks. Baseline billing
Python/TypeScript also required formatting; the Python billing AST is unchanged.
No billing settings, prices, provider API contracts, entitlement or payment logic changed.

Passed locally (exit 0): locked `uv sync --frozen --dev` and `npm ci`; ruff/prettier
format checks; ruff/eslint; mypy/TypeScript; 9 frontend tests; 364 non-browser tests;
`npm run build`; `git diff --check`. Initial mypy failure for the new BeautifulSoup
class access was fixed with its typed attribute-list API before these passes.

Actual `python -m landwolf.cli sync` against a fresh disposable SQLite database
passed (exit 0): MN 4, AR 0, TX 31, USDA 19, Treasury 19, IRS 1, AK 170, MI 28.
These are retrieved records, not a claim of every record being current/eligible for search.
Zero Arkansas records is a successfully parsed upcoming-sale catalog, not an outage.

Public research checks at Dallas and Raleigh returned partial (exit 1): Census,
USGS, soils and applicable NC parcels returned evidence; FEMA's reviewed endpoint
returned HTTP 502 on both layers. Its findings remain unknown. No fabricated fallback.

Local Playwright browser installation failed: downloaded browser archives were invalid.
Hosted CI must provide Chromium/WebKit, disposable PostgreSQL and restore verification
before promotion. The direct landwolf.ai checks returned a generic Site Unavailable
page from this execution session; this is not evidence of application-wide downtime.

Daily source-maintenance automation was created for mornings around 08:00
America/Chicago. It checks current production, repairs confirmed source changes,
requires repository gates, preserves billing and quarantine, and reports unresolved
provider/authentication failures. The existing six-hour catalog scheduler remains.

Production deployment and hosted verification are pending; a branch is not a deployment.

Hosted run 37262751984 passed format, lint, types, 364 API/unit tests, PostgreSQL
integration and disposable backup/restore. Browser results: 22 passed, 8 failed
because the roadmap CSS selectors were renamed without updating the browser tests.
Corrected the selectors without changing their assertions. Full rerun required.
Additional local passes: package build/check; bandit; pip-audit; npm audit;
secretlint; `uv lock --check`; 53 legacy tests in the separate environment.


### v0.4.2 exact local command results

Commands ran from `beta/` unless labeled otherwise. Passed means exit 0.

| Command | Result |
| --- | --- |
| `uv sync --frozen --dev`; `npm ci`; `uv lock --check` | Passed |
| `.venv/bin/ruff format --check landwolf tests scripts`; `npm run format:check` | Passed |
| `.venv/bin/ruff check landwolf tests scripts`; `npm run lint` | Passed |
| `.venv/bin/mypy landwolf`; `npm run typecheck` | Passed; 26 Python modules |
| `npm run test:unit` | Passed; 9 tests |
| `.venv/bin/pytest -q -m 'not browser'` | Passed; 364 tests, 30 browser cases excluded for their separate gate |
| `npm run build` | Passed |
| `.venv/bin/playwright install chromium webkit` | Failed; invalid downloaded browser archive |
| `.venv/bin/pytest -q -m browser` | Failed; browsers unavailable locally, 30 launch failures |
| `.venv/bin/python scripts/check_postgres.py`; `.venv/bin/python scripts/check_restore.py` | Not run locally; passed in hosted run 37262751984 against its disposable database |
| `.venv/bin/python -m build`; `.venv/bin/python scripts/check_package.py` | Passed |
| `.venv/bin/bandit -r landwolf`; `.venv/bin/pip-audit --local --skip-editable` | Passed; no findings |
| `npm audit --audit-level=moderate`; `npm run secrets` | Passed; no findings |
| `PYTHONPATH=. .venv-legacy/bin/pytest -q` (root) | Passed; 53 legacy tests |
| `.venv/bin/python -m landwolf.cli sync` (disposable SQLite database) | Passed; all eight listing feeds |
| `.venv/bin/python -m landwolf.cli check-research` | Failed/partial; FEMA upstream HTTP 502 |
| `.venv/bin/python -m landwolf.cli check-research --latitude 35.7804 --longitude -78.6391` | Failed/partial; FEMA upstream HTTP 502 |
| `git diff --check`; `git status --short` (root) | Passed; intended changes reviewed |

The browser-selector correction changes tests only. The initial GitHub upload of
this audit document was truncated; the full historical text was restored before
merge. Runtime files were unaffected by that document upload error.
Render authentication was declined, so no production deployment, database sync,
or live application verification is claimed. Production remains on the baseline
commit until an authorized Render deployment can run.


### v0.4.2 hosted gate result

[Application run 37263384414](https://github.com/lupu-spec/Landwolf/actions/runs/37263384414)
passed every gate on runtime commit `0e241d0075bea1f2e40c6a872283e7f0ded17007`:
locked environments; format; lint; types; unit/API tests; disposable PostgreSQL;
backup/restore; browser journeys; production package; all security scans; diff
integrity. [Legacy tests](https://github.com/lupu-spec/Landwolf/actions/runs/37263384425)
and [release preflight](https://github.com/lupu-spec/Landwolf/actions/runs/37263384431)
also passed. Subsequent edits restore this audit document and clarify framework
wording only; runtime source and test code are identical to this passing commit.
Hosted CI supplies the browser/PostgreSQL verification unavailable locally.
Production deployment and its live verification remain blocked by Render sign-in.


### v0.4.2 final patch and production deployment — 2026-10-05

The Treasury guard now rejects invalid sale markers regardless of case; its
regression failed before the fix and passed afterward. Final runtime candidate
`5cd17ee8d02b4351e0e2adb53bcb90f2a0154694` passed every repository gate in
[CI run 37265161046](https://github.com/lupu-spec/Landwolf/actions/runs/37265161046).
Separate legacy tests and release preflight passed in 37265161045 and 37265161110.
All local format/lint/type, 364 backend and 9 frontend tests, build/package and
security commands listed above were repeated successfully after the final fix.
A fresh live-source sync again passed all eight implemented listing adapters.
Local browser-download and FEMA limitations above remain; hosted browsers passed.

PR #16 merged as `3f395b4a546c806d7eacd04229f3ac6a1f510659`.
Render deployment `dep-db1ir2lg1s2s73ad5tig` became live on the existing
production service at 2026-10-05 04:55:21 UTC. Its pre-deploy and startup checks
passed with existing schema 8; logs confirm accounts, sessions and listings were
preserved. The Render connector now supports deployment directly, so browser
sign-in was unnecessary. Payment configuration and infrastructure were unchanged.
Independent HTTPS checks are triggered by the ledger update. Source-state rows
in production have not been independently inspected; successful startup alone
does not prove every feed is ready. The normal automatic refresh starts at startup.


### Independent live HTTPS verification

[Live smoke run 37265777851](https://github.com/lupu-spec/Landwolf/actions/runs/37265777851)
passed against deployed production v0.4.2 and exact commit
`3f395b4a546c806d7eacd04229f3ac6a1f510659`: HTTPS version, database/schema health,
fallback-image hash, and the www HTTPS endpoint. The initial run 37265714374
passed production but failed on the preexisting stale staging ledger row; corrected
that row to the independently observed existing v0.4.1 staging deployment, then
the full smoke rerun passed. Staging was not redeployed. No warning/error logs
were returned for production from startup through 2026-10-05 04:57:47 UTC.
This does not establish complete upstream source coverage or independently inspect
production source-state rows. FEMA remains unavailable; daily maintenance is enabled.

### v0.4.3 — owner-only coverage, production — 2026-10-05

Data coverage diagnostics now require the existing server-authorized owner account;
eligible customers keep identical search results and Hunt matching. The full final
candidate passed 368 backend, 9 frontend and 30 browser tests, disposable PostgreSQL
and 21-table restore, builds/packages and security scans, plus 53 legacy tests.
PR #18 merged as `b299190d271b4530a696871e10d96b4380323448`; deployment
`dep-db1j8i5g1s2s73af02s0` became live at 2026-10-05 05:24:17 UTC.
Hosted run 37267554161 passed exact runtime identity, HTTPS/database health, existing
production billing mode and all four customer browser journeys. Schema 8 and the
payment architecture were preserved; no real subscriber or owner was impersonated.
The [release verification report](OWNER_COVERAGE_RELEASE.md) records every command,
resolved failures, live evidence and remaining local/provider verification limits.

### v0.4.4 — persistent sign-in, production — 2026-10-05

The 30-minute idle and eight-hour session limits are replaced with renewable
365-day sign-in. Browser restart and cache-only clearing retain sign-in; cookie
deletion, logout, password reset, revocation and actual expiry still require login.
CI 37268825471 passed 373 backend, 9 frontend and 32 browser tests, disposable
PostgreSQL renewal and 21-table restore, packaging and all security gates.
Legacy tests and static preflight passed separately. PR #19 merged as
`16b3c5818a5a095b1194fddf0abd46a82c1fb67c`; Render deployment
`dep-db1jj97avr4c73c850vg` became live at 2026-10-05 05:47:01 UTC.
Live run 37269249419 passed exact identity/HTTPS/database health, existing payment
and coverage gates, four customer journeys and actual Chromium/WebKit profile
restart/cache/logout checks. See [exact commands and limitations](PERSISTENT_SIGN_IN_RELEASE.md).

### v0.5.1 — feedback user privacy and CSV export

The existing owner-only feedback user list now clears private details on session
and authorization failures, and **Export users CSV** downloads registered users,
roles and pilot dates. Final candidate CI 37282901379 passed 411 backend, 9 frontend,
40 browser tests, PostgreSQL/23-table restore, packaging and all security gates;
53 legacy tests and static preflight passed separately. The initial new-browser
callback failure was fixed in the test harness without changing assertions.
PR #21 merged as `32b3fcf0ebbe6507e7f7142262cb94930b4439e8`.
Staging `dep-db1lua6gekts73efmfu0` became live at 08:27:15 UTC; production
`dep-db1lvvu0tbcc73bg1re0` at 08:30:53 UTC on 2026-10-05. Both environments
passed exact-version/HTTPS/health, four customer browser journeys, feedback user
and export privacy boundaries, and session-persistence checks. Schema 9 and
payments were preserved. See [exact commands, evidence and limitations](FEEDBACK_USERS_RELEASE.md).

### v0.6.0 — Romulus and Remus app guides

Twin black/white wolf guides, the AI Chat toolbar control, a collapsible chat on
every screen, reviewed local answers and guided control walkthroughs are live.
No paid model, message API or database change was introduced. Final candidate
CI 37289099883 passed 411 backend, 13 frontend and 44 browser tests,
PostgreSQL/23-table restore, builds and security; 53 legacy tests and static
preflight passed separately. The initial rate-limit clock race and browser-test
sign-in mode failures are recorded with their fixes in the linked report.
PR #22 merged as `02293e8f8fe953c20ad01abb63b2f520723ac29a`. Staging
`dep-db1mpq9srm7s73cdvrgg` became live at 09:25:51 UTC; production
`dep-db1mru6gekts73ejko50` at 09:30:22 UTC on 2026-10-05. Both passed exact
identity/HTTPS/health, four live customer browser journeys including the chat,
privacy/payment boundaries and browser restart/cache/logout checks. Schema 9
and existing infrastructure are preserved. See [exact commands, failures and
limits](WOLF_ASSISTANT_RELEASE.md).

### v0.7.0 — glass dock and responsive chat

The glass icon dock, hover magnification, directional browsing and phone/iPad/
desktop chat layouts are live. Final candidate CI 37296855330 passed 411 backend,
15 frontend and 52 browser tests, PostgreSQL/23-table restore, build/package and
security; 53 legacy tests and preflight passed separately. Pointer-focus and touch
capture regressions were fixed with browser coverage before promotion.
PR #23 merged as `b35ef5dbded72e3553282616808f276d39ff7a6b`. Staging
`dep-db1nrodg1s2s73b2kmng` became live at 10:38:23 UTC; production
`dep-db1nv7m0tbcc73bo70pg` at 10:45:48 UTC on 2026-10-05. Both passed exact
identity/HTTPS/health, four live customer/chat journeys and persistent-session
checks. The first staging attempt timed out reopening a desktop property; the
unchanged build passed the complete second attempt, with the initial cause not
established. Production passed first attempt. Schema 9, payments, data sources
and owner privacy were preserved. See [commands, evidence and limitations](DOCK_CHAT_RELEASE.md).

## L91 LLC CRM v0.8.0 — live in both environments — 2026-10-05

See [CRM operation and connector contract](L91_LLC_CRM.md). Adds transactional
registration capture, owner-only CRM, scoped project keys, CSV, notes and schema
10. Final candidate CI 37311235811 passed 429 backend, 15 frontend and 56 real
Chromium/WebKit browser tests, disposable PostgreSQL/26-table restore, formatting,
lint, types, build/package and security. The separate legacy suite passed 53 tests.
PR #24 merged as `7c3dc29889c1894bce34c55db29d1a591179bd66`; its runtime tree is
identical to candidate `476b683bca5bc56c67984a38c49298a63673f23c` tested in staging.
Staging `dep-db1ppmqd0e5s738s9im0` became live at 12:50:41 UTC; production
`dep-db1prh7avr4c73d2o2ag` at 12:54:15 UTC. Live runs 37312219631 and 37312673954
passed exact identity/HTTPS/health, four customer browser journeys and persistent
sign-in. Narrow post-deployment error-log queries returned no entries. Eight
automated upstream listing feeds completed a separate live sync.

Local browser executables and apt permissions prevented local browser tests;
hosted CI supplied the successful browser gate. The first new hosted CRM tests
found a select-label accessibility defect, fixed without weakening assertions.
The initial ledger smoke failed against the old v0.7 table during promotion;
the table is now reconciled to the observed deployments. Independent live checks
passed. Production direct SQL inspection and owner-session live CRM review were
not run; read-only access limitations and all exact command results are retained
in [the release report](L91_CRM_RELEASE.md).

## CRM owner administration v0.9.0 — local candidate — 2026-10-06

Implementation `cbbdca8509024c633516be6e616ecad1615d695f` adds manual contacts,
profile/email corrections, trial reservations and grants, complimentary access,
account suspension/restoration, session revocation and recovery-mail controls.
Schema 11 additively stores restrictions, reservations and account audit events.
**Passed:** 443 backend, 15 frontend and 53 legacy tests; format/lint/types,
production build, package validation, security checks and a separate eight-feed
source sync. **Failed:** local browser launch/install because executables could
not be downloaded. **Not run:** complete browser, disposable PostgreSQL/restore,
hosted CI and live deployment checks. Automatic approval review blocked GitHub
publication pending explicit user approval. Neither staging nor production was
changed. See [exact commands, resolved failures and limitations](CRM_ACCOUNT_ADMIN_RELEASE.md).

## Romulus/Remus account help — v0.9.0 candidate extension — 2026-10-06 UTC

Customers can request an emailed password reset or review and save their own CRM
profile through the guide chat. No deletion or owner privilege is exposed. **Passed:**
468 backend, 16 frontend and 53 legacy tests; format/lint/types, production build,
package and security gates, plus a dedicated local source sync. **Failed:** the
new browser suite could not launch missing Chromium. **Not run:** full browser,
disposable PostgreSQL/restore, hosted CI, live deployment and real-mailbox checks.
The initial TypeScript undefined-control error was fixed before the final gates.
GitHub publication still awaits explicit approval after the prior automatic
review block. See [exact commands and scope](WOLF_ACCOUNT_HELP_RELEASE.md).


## v0.9.0 deployed — 2026-10-06

Candidate CI 37418762391 passed 468 backend, 16 frontend, 68 browser tests,
PostgreSQL/29-table restore, format/lint/types/build/package/security. Separate
legacy/preflight passed. Staging and production exact-release hosted checks
37419507329 and 37419788789 passed. Existing owner session, CRM controls,
aggregate database counts and eight live source refreshes were inspected.
Real reset-email delivery remains unavailable: no runtime sender credentials.
See [full commands, resolved script failure, deployments and limits](CRM_ACCOUNT_HELP_DEPLOYMENT.md).

## Treasury publisher-label repair — v0.9.1 candidate — 2026-10-08 UTC

Production refresh logs showed four consecutive `us_treasury` failures with
`Treasury auction date is not recognized` after the official publisher changed
identified unscheduled auctions to title-case `Coming Soon...`. The parser repair
matches `COMING SOON` case-insensitively and tolerates publisher whitespace, while
the regression test proves unrelated unrecognized text still fails closed.

**Passed locally:** focused Treasury regression (8 tests), direct Treasury fetch
(21 records: 17 scheduled and four dates not announced), all eight implemented
listing feeds, 472 non-browser tests, 16 frontend tests, 53 legacy tests,
format/lint/types, frontend build, package validation, Bandit, pip-audit, npm audit,
secret scan, and lockfile validation. Dallas and Raleigh live research probes kept
Census, USGS, USDA soils and North Carolina OneMap available; FEMA remained
unavailable and results correctly stayed partial.

**Failed locally:** `.venv/bin/pytest -q -m browser` could not launch missing
Chromium/WebKit executables (68 launch failures). `.venv/bin/playwright install
chromium webkit` then failed because the runner received empty/truncated browser
archives. These are runner/tooling failures, not passed browser tests.

**Not run locally:** disposable PostgreSQL and backup/restore checks because this
runner has no local PostgreSQL or container runtime and the restore script is
deliberately restricted to GitHub Actions. Hosted CI must supply all three gates
before production deployment. Production data, billing, credentials, access rules,
source snapshots and quarantine state have not been modified by candidate testing.

### Hosted gates and production deployment

[GitHub run 37784084080](https://github.com/lupu-spec/Landwolf/actions/runs/37784084080)
first **Failed** to complete because Ubuntu's package mirror downloaded Playwright
system libraries too slowly and hit the workflow's 20-minute limit. No application
test ran in that attempt. The unchanged retry **Passed**: 472 backend/API tests,
16 frontend tests, 68 Chromium/WebKit tests, disposable PostgreSQL integration,
an exact 29-table backup/restore, build/package, format/lint/types and all security
checks. Separate Test run 37784084022 and Release Preflight run 37784084218 passed.

Production deployment `dep-db3q1c5g1s2s73beear0` became live at
2026-10-08 13:56:13 UTC on exact commit
`1a49915940095830577c5d4ca7468fc714aaa035`. Independent custom-domain checks
returned v0.9.1, `environment: production`, `status: ok` and
`payments_enabled: true`. Render reported schema 11 ready with accounts, sessions
and source listings preserved; its bounded deployment-window error query returned
no entries. The production service, branch, billing configuration, entitlement
logic, source allowlists, credentials, network policy, database and instance plan
were not changed.

The startup refresh runs all automated feeds serially. A second bounded Render
query through 13:59:43 UTC found no `Source` warning and no error-level entry,
including no recurrence of the Treasury parser failure. Successful refreshes do
not emit per-source application logs, so exact production source-state rows were
not claimed: the database's empty external IP allowlist was preserved. The direct
official-source verification remains the record-level evidence for this repair.


## CRM mobile corrections — v0.9.2, 2026-10-09

**Passed:** the combined candidate preserves the October 8 Treasury repair and
fixes CRM detail focus/scroll, edit placement, list return/retry and duplicate
signed-out phone chat controls. Chromium/WebKit regression coverage uses 31 contacts
and 390/768/1440 widths, plus the 639/640 breakpoint and short viewports.

Final CI [37884284006](https://github.com/lupu-spec/Landwolf/actions/runs/37884284006)
passed 472 backend, 16 frontend, 74 browser, PostgreSQL/29-table restore, formatting,
lint, types, builds, packaging and security. Separate legacy suite: 53 passed.
Both exact-release hosted browser/session checks passed: staging
[37884384630](https://github.com/lupu-spec/Landwolf/actions/runs/37884384630) and
production [37884987232](https://github.com/lupu-spec/Landwolf/actions/runs/37884987232).
Production `356b64ad4a6d6694bd764dd0ec0ff0f6ee942774` has the identical tested tree
as staging `bb56ad94d19cd56714238c51a701e8c3824ca75e`. Both are observed v0.9.2.

**Failed locally:** targeted browser launch (missing Chromium executable), and
custom-domain JSON access (environment returned an HTML Site Unavailable page).
Hosted browser and custom-domain checks passed independently. The initial resumed
live-smoke failed against a stale release ledger; corrected observed deployment
identities are now recorded. **Not run:** physical iPhone keyboard verification or
real reset-email delivery (sender remains disabled). No live customer profile or
billing changes were used for testing. See [exact commands, results and limits](CRM_MOBILE_FIX_RELEASE.md).


## v0.10.3 supplied logo refresh — October 10, 2026

See [LOGO_REFRESH.md](LOGO_REFRESH.md) for exact asset hashes, commands, hosted
gates, responsive screenshots and observed deployments. Production and staging
use the same verified app tree. The no-photo fallback is unchanged.

## 2026-10-10 — v0.11.0 conditional feedback trial candidate

Production baseline was observed read-only at runtime `0.10.3`, commit
`886906372f809c07277fb35b7f7f2cd2fddf85e9`, schema 11: 37 accounts, two Stripe
customer mappings, zero billing exemptions and two legacy feedback enrollments.
Render showed the existing three-day point-in-time recovery window. No credentials
or private account identities were output. New schema 12 adds only the self-service
trial, response and notice tables; the existing non-charging pilot is preserved.

Local commands from `beta/` (exit 0 unless stated):

- **Passed** `.venv/bin/ruff format --check landwolf tests scripts`, `npm run format:check`.
- **Passed** `.venv/bin/ruff check landwolf tests scripts`, `npm run lint`.
- **Passed** `.venv/bin/mypy landwolf`, `npm run typecheck`.
- **Passed** `npm run test:unit`: 16 tests.
- **Passed** `.venv/bin/pytest -q -m 'not browser'`: 528 tests before final campaign/reporting integration.
- **Passed** `.venv/bin/pytest -q tests/test_feedback_trial.py tests/test_facebook_campaign.py`: 20 combined tests at that checkpoint.
- **Passed** `.venv/bin/pytest -q tests/test_feedback_trial.py tests/test_feedback.py tests/test_feedback_export.py`: 54 tests after private reporting integration.
- **Passed** final `.venv/bin/pytest -q tests/test_feedback_trial.py`: 21 tests, including withheld unexpected amounts/descriptors, lost create/payment responses, cancellation and schema-11 upgrade.
- **Passed** `npm run build`, `.venv/bin/python -m build`, `.venv/bin/python scripts/check_package.py`.
- **Passed** `.venv/bin/bandit -r landwolf`, `.venv/bin/pip-audit --local --skip-editable`, `npm audit --audit-level=moderate`, `npm run secrets`.
- **Passed** `uv lock --check` (only project version changed, no dependencies changed).
- **Passed** root `git diff --check` and `git status --short` reviewed.

Resolved failures: the older migration test asserted schema 11; expectation now
12 while retaining its original data-preservation checks. Local mypy twice hit an
internal cache error; moved only the disposable cache aside, then the unchanged
required command passed. Live Stripe contract verification rejected a removed
subscription parameter and the account's Managed Payments default for setup;
removed the obsolete parameter and explicitly disabled Managed Payments only for
setup sessions. Successful no-charge invoice check was cancelled and voided with
zero attempts/amount paid. The existing monthly/annual price IDs are unchanged.

**Failed, unrelated provider outage:**
`LANDWOLF_DATABASE_URL=sqlite:////tmp/landwolf-feedback-trial-sources.db LANDWOLF_AUTO_SYNC=false .venv/bin/python -m landwolf.cli sync`
exited 1 because Arkansas COSL returned HTTP 500. Seven other implemented listing
sources were ready: Minnesota 4, Texas 30, USDA 19, Treasury 21, IRS 1, Alaska 170,
Michigan 28. This isolated empty-database check did not alter production snapshots.

**Not run locally:** browser suite and disposable PostgreSQL/restore (environment
capabilities unavailable); hosted CI runs these required gates. Real customer
charges, card entry and 3DS/settlement were not performed. Final hosted gate and
deployment results are recorded in the follow-up below once observed.

Implementation and legal/operational boundaries: [FEEDBACK_TRIAL.md](FEEDBACK_TRIAL.md).

Final candidate `bae62d8bc7c152571c8dff3a31b401d2659dda0f`, tree
`33b72143b78f4458b5af4f0b912a0b512b4fad0a`:
**Passed** [hosted full gates](https://github.com/lupu-spec/Landwolf/actions/runs/38029806754):
all configured format/lint/type commands; `npm run test:unit` (16);
`.venv/bin/pytest -q -m 'not browser'` (536);
`.venv/bin/python scripts/check_postgres.py`;
`.venv/bin/python scripts/check_restore.py` (exact digests of 32 tables);
`npm run build`; `.venv/bin/pytest -q -m browser` (96 Chromium/WebKit tests);
`.venv/bin/python -m build`; `.venv/bin/python scripts/check_package.py`;
`.venv/bin/bandit -r landwolf`; `.venv/bin/pip-audit --local --skip-editable`;
`npm audit --audit-level=moderate`; `npm run secrets`; `git diff --check` and
`git status --short`. **Passed** separate legacy `PYTHONPATH=. pytest -q` (53)
in [Test](https://github.com/lupu-spec/Landwolf/actions/runs/38029806761) and
[release preflight](https://github.com/lupu-spec/Landwolf/actions/runs/38029806760).
Earlier candidate 38029637957 also passed all 96 browser journeys. Phone/desktop
trial screenshots were downloaded and visually reviewed: dates, completion,
cancellation and terms links are legible and contained. Final runtime UI is identical.


**Passed** v0.11.0 staging deployment `dep-db4thcvlk1mc73fvrngg`, live
2026-10-10 06:19:36 UTC; direct health/session/terms checks returned expected values.
Initial version read timed out during rollout; a later read returned exact commit
`bae62d8bc7c152571c8dff3a31b401d2659dda0f`. Hosted
`.venv/bin/python scripts/check_hosted_staging.py --environment staging` passed in
[run 38030474505](https://github.com/lupu-spec/Landwolf/actions/runs/38030474505),
including four responsive customer journeys, research, mapped inventory, CSRF,
owner-only coverage and persistent-session/logout behavior. No production
promotion occurred for v0.11.0. Follow-up v0.11.1 gives a later direct owner pilot
invitation priority over self-service history in the feedback UI; six browser
journeys now assert its consent form remains visible.

**Passed** v0.11.1 staging deployment `dep-db4tlglckfvc7387jgq0`, live
2026-10-10 06:28:14 UTC at `042fad2e1d9c585d9a463bb6568c3b97bfcf827a`.
Hosted release [run 38030981571](https://github.com/lupu-spec/Landwolf/actions/runs/38030981571)
passed the exact release, HTTPS/health, four Chromium/WebKit customer journeys,
mobile/desktop layout, access boundaries and persistent-session/logout checks.

**Failed, corrected test navigation:** [run 38030756958](https://github.com/lupu-spec/Landwolf/actions/runs/38030756958)
passed 536 backend tests and PostgreSQL/32-table restore, then reported 90 browser
passes and six failures. Each new trial journey passed consent, feedback and
cancellation, but the new owner-invitation assertion attempted the nonexistent
`#feedback-nav` selector. It now clicks the actual accessible `Feedback` button;
the invitation-consent assertion is retained. The follow-up commit changes only
that selector, not runtime behavior. Package/security steps skipped after this
failed browser command are not counted as passes for that run.

## 2026-10-10 — v0.11.1 conditional feedback trial, production verified

Final candidate `b51cdfffb9e26a2894c8dcdd5ce4ef9114d040b0`, tree
`f7f97aa8b5544e739d233a416d2a471f6f351185`, passed
[full gates 38031649842](https://github.com/lupu-spec/Landwolf/actions/runs/38031649842).
Every command below exited 0 in the hosted locked environment after the final
test-selector correction. Application code is identical to the staged v0.11.1;
the only later change is that test selector.

| Command (from `beta/` unless noted) | Result |
| --- | --- |
| `uv sync --frozen --dev`; `npm ci`; `.venv/bin/playwright install --with-deps chromium webkit` | **Passed** |
| `.venv/bin/ruff format --check landwolf tests scripts`; `npm run format:check` | **Passed** |
| `.venv/bin/ruff check landwolf tests scripts`; `npm run lint` | **Passed** |
| `.venv/bin/mypy landwolf`; `npm run typecheck` | **Passed** |
| `npm run test:unit` | **Passed**, 16 tests |
| `.venv/bin/pytest -q -m 'not browser'` | **Passed**, 536 tests |
| `.venv/bin/python scripts/check_postgres.py` | **Passed**, disposable CI database only |
| `.venv/bin/python scripts/check_restore.py` | **Passed**, exact row digests across 32 tables, including populated trial/consent/notice rows |
| `npm run build`; `.venv/bin/pytest -q -m browser` | **Passed**, 96 Chromium/WebKit tests, including all six responsive trial and later-owner-invitation journeys |
| `.venv/bin/python -m build`; `.venv/bin/python scripts/check_package.py` | **Passed** |
| `.venv/bin/bandit -r landwolf`; `.venv/bin/pip-audit --local --skip-editable` | **Passed** |
| `npm audit --audit-level=moderate`; `npm run secrets` | **Passed** |
| Root `git diff --check`; `git status --short` | **Passed**, reviewed |
| Root `PYTHONPATH=. pytest -q`, separate legacy environment | **Passed**, 53 tests in [38031649829](https://github.com/lupu-spec/Landwolf/actions/runs/38031649829) |
| Root `PYTHONPATH=. pytest -q tests/unit/test_deployment_preflight.py` | **Passed**, [38031649839](https://github.com/lupu-spec/Landwolf/actions/runs/38031649839); legacy environment preflight deployment jobs are intentionally skipped for PR events |

PR #33 merged as `a8e66152e753ccdd3fa96821bc32f6c944e8d25f`; its tree matches
the final tested tree above. A merge-only environment update set
`LANDWOLF_FEEDBACK_TRIAL_LAUNCH_AT=1791615052` (2026-10-10 06:50:52 UTC).
That update triggered `dep-db4u0jid0e5s73dgdt7g` automatically; no duplicate deploy
was requested. Render observed it live at 06:51:38 UTC on the existing production
service and database.

**Passed** direct production origin checks: `/api/version` returned v0.11.1 and
the exact merge commit; `/api/health` returned `ok` with live payments enabled;
anonymous `/api/session` reported email delivery and feedback trial enabled.
`/trial-terms` returned HTTP 200 with the expected terms version and $29 amount.
Read-only production shell verification confirmed schema 12, cutoff/enabled flag,
38 accounts (37 baseline plus one hosted smoke account), two billing customers,
zero exemptions, two legacy enrollments and zero new trial rows. No account
identities or secret values were output. The canonical `https://landwolf.ai/trial-terms`
also returned HTTP 200 with the expected text from the deployed service.

**Passed** `.venv/bin/python scripts/check_hosted_staging.py --environment production`
in [38032344744](https://github.com/lupu-spec/Landwolf/actions/runs/38032344744):
exact canonical-domain release identity, HTTPS/health, email/live billing mode,
four Chromium/WebKit mobile/desktop login-paywall-privacy-logout journeys and
browser restart/cache/session persistence. Production smoke does not authorize a
real payment or enroll the synthetic account; consent/due-date/charge-boundary
tests run in isolated CI with synthetic contracts.

**Passed** Stripe portal update/read-back after verifying the public terms page:
headline `Your LandWolf membership`, terms URL `https://landwolf.ai/trial-terms`.
Existing portal features and return URL match their before-update values exactly.
Product name/description were verified; monthly/annual price IDs remain unchanged.
The live non-charging invoice check's PaymentIntent was also verified cancelled,
`amount_received=0`, with `statement_descriptor=LANDWOLF* TRIAL OVER`.

**Failed, stale deployment ledger:** the pre-ledger live smoke run 38032344730
expected staging v0.11.0 while the observed service was already v0.11.1. This
documentation update records both actual immutable releases for the subsequent
ledger smoke; it does not alter either deployed runtime.

**Failed, unrelated:** the isolated live-source sync's Arkansas HTTP 500 remains
documented above; no source or snapshot changes were made. **Not run:** real card
entry, settlement/3DS, or a real 30/60/90-day elapsed billing cycle. Live Stripe
contract checks used the connector's preview API; production retains the pinned
API version. These limitations do not establish a legal compliance opinion.

## v0.12.0 — simple investment tools

The calculator and research budget check use a small basic form with optional
Advanced controls. The API, math, billing, trial policy and schema are unchanged.
See [behavior, exact command results and release observations](SIMPLE_INVESTMENT_TOOLS.md).
**Passed:** final [38050725379](https://github.com/lupu-spec/Landwolf/actions/runs/38050725379),
536 backend, 16 frontend and 102 browser tests; PostgreSQL/32-table restore,
build/package, security, format/lint/types. Separate legacy and preflight passed.
Local browser/legacy tools were unavailable; their gaps are covered by hosted gates.
Initial six obsolete help-label assertions were corrected without removing coverage.

**Passed:** exact v0.12.0 staging commit `e062b5386d8a9d672af462594c0b29d524a3c638`,
Render `dep-db52qe2d0e5s73e0hblg`, live 12:20:08 UTC on October 10, and hosted
[38051509798](https://github.com/lupu-spec/Landwolf/actions/runs/38051509798).
**Passed:** exact production merge `7b06ded06beca5bb4b54f3dcbaf83158e072c74f`,
Render `dep-db52sd7avr4c73f8u6l0`, live 12:24:06 UTC, direct version/health/HTML
and billing/email/trial flag checks, plus canonical-domain hosted
[38051761573](https://github.com/lupu-spec/Landwolf/actions/runs/38051761573).
Both environments passed browser privacy and persistence checks; staged model
and research calculations passed. Production uses a non-entitled smoke account;
no actual card charge was tested. Physical-device testing was not run.
The independent disposable source check returned Arkansas COSL HTTP 500; seven
other feeds were ready. Source code/production snapshots were not altered.

## v0.14.0 candidate - October 16, 2026

Current working tree based on main `34649586357702f12ed0d183392faff896658476`.
No new staging/production deployment is claimed.

| Command (from app/) | Result | Evidence / limitation |
| --- | --- | --- |
| `uv lock --check` | **Passed** | Exit 0 |
| `uv sync --frozen --dev` | **Passed** | Exit 0 |
| `npm ci` | **Passed** | Exit 0 |
| `.venv/bin/ruff format --check landwolf tests scripts` | **Passed** | Exit 0 |
| `npm run format:check` | **Passed** | Exit 0 |
| `.venv/bin/ruff check landwolf tests scripts` | **Passed** | Exit 0 |
| `npm run lint` | **Passed** | Exit 0 |
| `.venv/bin/mypy landwolf` | **Passed** | Exit 0 |
| `npm run typecheck` | **Passed** | Exit 0 |
| `npm run test:unit` | **Passed** | Exit 0; 24 tests |
| `.venv/bin/pytest -q -m 'not browser'` | **Passed** | Exit 0; 572 passed, 118 browser cases deselected |
| `.venv/bin/python scripts/check_postgres.py` | **Failed** | Exit 1; disposable landwolf_ci database is not configured locally |
| `.venv/bin/python scripts/check_restore.py` | **Failed** | Exit 1; disposable GitHub PostgreSQL container unavailable |
| `npm run build` | **Passed** | Exit 0 |
| `.venv/bin/pytest -q -m browser tests/test_source_list_browser.py --maxfail=1` | **Failed** | Exit 1; Chromium executable absent after failed browser download; no UI behavior assertion ran |
| `.venv/bin/python -m build` | **Passed** | Exit 0 |
| `.venv/bin/python scripts/check_package.py` | **Passed** | Exit 0 |
| `.venv/bin/bandit -r landwolf` | **Passed** | Exit 0 |
| `.venv/bin/pip-audit --local --skip-editable` | **Passed** | Exit 0 |
| `npm audit --audit-level=moderate` | **Passed** | Exit 0 |
| `npm run secrets` | **Passed** | Exit 0 |
| `git diff --check` | **Passed** | Exit 0 |
| `git status --short` | **Passed** | Exit 0 |

Additional verification: `PYTHONPATH=. /tmp/landwolf-legacy-venv/bin/pytest -q`
from `archive/legacy/`: **Passed**, 53 tests, isolated requirements environment.
`.venv/bin/python -m compileall -q landwolf ../archive/legacy/app ../archive/legacy/scripts`:
**Passed**. Active Bandit JSON scan: **Passed**, zero issues. Archived Bandit scan:
**Failed** with one low-severity B105 result; reviewed as a placeholder-rejection
comparison, not a deployed credential. `git push -u origin codex/source-health-redesign`:
**Failed**, local Git has no GitHub credential; connector publication is used instead.

`.venv/bin/playwright install chromium webkit`: **Failed**, browser archive was
invalid/truncated. The focused source-list browser command failed at launch.
Full browser suite, disposable PostgreSQL and restore: **Not run to completion**
locally; hosted CI must pass them before any deployment. No tests were skipped or
weakened to ship this change. The first `npm run format` from repository root
failed because package.json is in app/; rerun there passed.

After the final code refactor: formatting, ESLint, Ruff, mypy, all frontend
TypeScript files, frontend/backend unit suites, browser build, wheel/sdist and
package-content checks completed as listed. Runtime/dependency version is 0.14.0.
Python/npm audits and the configured masked secret scan returned zero findings.
Known test-tool warnings concern deprecated Starlette/httpx test-client APIs.

Current guides updated in the repository: README, source docs, owner coverage
guide, DATA_SOURCE_VIEW, AI_CHANGE_GUIDE, and Romulus/Remus owner coverage help.
The stored PDF/HTML manual refresh is separate and must not claim this candidate
is deployed before a live version/commit check.

### Initial hosted candidate: 5551b5e

[Run 38907172062](https://github.com/lupu-spec/Landwolf/actions/runs/38907172062)
passed static checks, 24 frontend, 572 backend/API, disposable PostgreSQL and
restore, 18 focused existing browser journeys and 114 existing full browser
journeys. The four new source-list scenarios failed. Root cause: the Python
Playwright clock API accepts numeric **seconds** and converts them to milliseconds;
the test passed milliseconds and moved the browser thousands of years ahead.
The production source-age implementation correctly rendered the synthetic
records red. The test now passes an explicit UTC datetime and asserts browser
clock alignment before checking unchanged green/yellow/red expectations.
No production threshold or failure assertion was weakened. Packaging/security
were skipped in that hosted job following the failure; their local passes above
remain separate evidence. Production and staging were not deployed.

Screenshot review also found that rem-sized columns could starve the source-name
column at 200% font zoom on narrow phones without causing page-level overflow.
Mobile columns now reserve 28px for the circle and 40% for the timestamp, leaving
a usable source-name column; the timestamp is 12px at default scale. A browser
assertion checks usable name width and overflow at 200% and records a zoom image.
Owner help keywords now include freshness/colors. The four source-list journeys
run first in hosted browser validation so a regression is reported promptly;
all original focused and full suites remain mandatory and unchanged.

The corrected candidate's second hosted run spent 7m32s on cold environment setup
(compared with about 68s initially). The existing browser step took about 13m15s
including focused and full suites. Together with units/build/security this makes
the former 20-minute job budget insufficient for a cold runner. The job budget
is now bounded at 30 minutes; all format/type/unit/database/browser/package/
security checks remain required, with no removed cases, assertions or suites.

### Verified candidate and staging image

[Run 38911250054](https://github.com/lupu-spec/Landwolf/actions/runs/38911250054)
completed successfully at candidate `612b737fa28cef71ad3c16d379fb33fe03f3fa1b`.
All configured gate commands passed: format, lint, mypy, full frontend types,
24 frontend, 572 backend/API, 4 focused source-list, 18 existing focused browser,
118 full browser, disposable PostgreSQL, exact 36-table pg_dump/pg_restore row
digests, browser build, wheel/sdist, required package contents, Bandit, pip-audit,
npm audit, secretlint and diff checks. Archived run 38911250076 passed 53 tests.
The earlier clock-harness failure and the 20-minute cold-runner timeout remain
recorded above; neither was counted as a pass.

Staging Render deployment `dep-db931eeq1p3s739sq6bg` reports live at 14:13:26 UTC
on October 16 with exact candidate commit 612b737. The new release-check script
adds public stylesheet hash and computed-theme verification; it changes only
release verification, not Docker application code. Ruff format/check passed in
the release checkout (94 Python files). Hosted staging acceptance remains pending
until its workflow finishes; production remains on the previous v0.13.1 image.

### Production image and hosted staging acceptance

Staging hosted run 38914439829 completed **Passed**. It checked exact v0.14.0/
612b737, health, public stylesheet SHA-256, computed graphite theme, Chromium/
WebKit at 390/1440px, live mapped inventory, successful actual public research,
CSRF rejection, property/research handoffs, owner-only coverage boundaries,
persistent cookies, cache clear, real browser restart and logout. It retained
one disposable non-cohort staging verification account; it performed no payment.
Live smoke 38914439897 passed then-current identities, HTTPS/logo/fallback and
www redirection. The former Current environments table's v0.13.0 entries were
stale; they were corrected using observed releases, not inferred branch heads.

PR #38 squash-merged as 3679070c575591873d556bab8504c7d55b5635d7. Native GitHub
Git-tree fetch verified its entire tree equals the candidate/staged runtime tree
f4fadb9a2467f0009200fffba4e45bad39509212. Production deployment
dep-db935gajnfac739mv6s0 is **live** at 2026-10-16 14:21:53 UTC. Final hosted
production acceptance is triggered by this observed ledger update and remains
pending until that workflow completes. Auto-deploys remain off; no database
reset, account grant, Stripe configuration edit, subscription or payment was made.

### Final production acceptance and documentation - Passed

[Hosted production run 38915826912](https://github.com/lupu-spec/Landwolf/actions/runs/38915826912),
job 117022905156, completed successfully. The current `scripts/check_hosted_staging.py`
with `--environment production --commit 3679070c575591873d556bab8504c7d55b5635d7`
verified exact version/commit/health, production billing and email modes, deployed
graphite stylesheet SHA-256 and computed CSS, anonymous API protection, four real
Chromium/WebKit 390/1440px login/paywall/logout journeys, private source/finance
boundaries, secure persistent cookies, cache-only clearing, actual browser-profile
restart and logout. It made no payment or account grant. One disposable standard
production smoke account is retained and follows existing smoke-account filtering.

Live smoke run 38915826834 passed exact identities in staging and production,
HTTPS, supplied-logo and fallback-image digests, and www redirection. Subsequent
release-log commits are documentation/verification evidence; automatic deployment
is off and runtime commits remain staging 612b737 / production 3679070.

Three current PDF manuals and two current HTML manuals were replaced successfully
while preserving their identities/version histories. PDF updates were rendered
and visually reviewed with embedded fonts; all original reference-page text was
checked unchanged behind the two current update pages. HTML image sources and
original scripts were checked unchanged. Current instructions cover the graphite
interface, source disclosures, exact age boundaries, local timestamps, loaded-
status refresh behavior, owner restriction and current self-service trial terms.
In-app help and repository guides are updated too.

Remaining limits: physical OS keyboards and real payment conversion/email-inbox
delivery were not exercised. Owner diagnostic interactions ran in isolated CI;
production customer checks verify the owner boundary without impersonating an
owner. No production data-source refresh or provider parser change was requested
or performed. The independent local cloud browser could not reach LandWolf;
GitHub-hosted HTTPS/browser checks supplied the successful live verification.
The configured runtime/security gates passed on the candidate whose full Git tree
exactly equals the production application image. Later documentation-only pushes
can start redundant automatic CI checks; they do not constitute new deployments.

## v0.15.0 complete appearance — candidate verification

Changes: shared light/dark silver/glass tokens across feature surfaces and inputs,
header Auto/Light/Dark selection, browser persistence, pre-paint external bundle,
system/cross-tab updates, print colors, in-app help and appearance documentation.
No provider, account, billing, research calculation or schema runtime was changed.

Commands run from `app/` in the existing locked Python/Node environments:

| Command | Result |
| --- | --- |
| `.venv/bin/ruff format --check landwolf tests scripts` | Passed: 95 files |
| `npm run format` then `npm run format:check` | Passed; formatter diff reviewed |
| `.venv/bin/ruff check landwolf tests scripts` and `npm run lint` | Passed |
| `.venv/bin/mypy landwolf` and `npm run typecheck` | Passed |
| `npm run test:unit` | Passed: 26 tests |
| `uv lock --check` | Passed; only own release metadata changed, no dependencies added |
| `npm run build` | Passed, including the new blocking theme bundle |
| `.venv/bin/python -m build` and `.venv/bin/python scripts/check_package.py` | Passed: wheel/sdist and required appearance assets/tests |
| `.venv/bin/bandit -r landwolf` | Passed: no active-runtime findings |
| `.venv/bin/pip-audit --local --skip-editable` and `npm audit --audit-level=moderate` | Passed: no known vulnerabilities |
| `npm run secrets` | Passed: masked scan |
| `git diff --check` and `git status --short` | Passed; intended changes only |
| `.venv/bin/pytest -q -m browser tests/test_theme_browser.py -x` | Failed locally: missing Chromium executable, before any UI assertion |
| `.venv/bin/playwright install chromium webkit` | Failed: browser archive download/extraction failure |

Full API tests are running. Required real-browser, PostgreSQL and restore gates
remain pending in hosted CI; local browser unavailability is not a pass. The
new focused appearance suite runs before all existing browser suites, followed
by the full browser suite. Nothing is deployed until those gates and staging
acceptance succeed. Early command path errors were corrected; they made no code
or dependency changes. Later release evidence will record actual outcomes.

Local API run completed with 571 passed and one release-metadata mismatch:
`test_distribution_versions_match_runtime` found the pre-existing editable install
still at v0.14.0. `uv sync --frozen --dev` reinstalled only LandWolf v0.15.0 from
this checkout; `pytest -q tests/test_version.py` then passed all 7 tests. No
dependency version or test assertion was changed. Hosted CI installs the same
frozen environment from scratch. Print semantic colors were also reviewed for
dark-mode printing, and appearance tests require normal-text input contrast.

Hosted run 38958375508 passed static/types, all 26/572 unit/API tests,
PostgreSQL and exact restore checks. Its first appearance suite stopped at an
ambiguous test locator: both the dock Feedback button and a hidden pilot button
share `data-nav="feedback"`. Scoped the new test to `#main-nav`; no runtime
change or assertion was removed. Both invalid/blocked-storage cases passed.
The identical locator in the concurrent follow-up run is superseded by this fix.
The final local full API run passed 572 tests; the legacy suite passed 53 with
its required `PYTHONPATH=.` from `archive/legacy/`. Earlier legacy invocations
from the wrong working directory/import path failed and are not counted as passes.

Visual review of the first hosted artifacts caught a real CSS regression: the new
header `backdrop-filter` created a containing block for the fixed mobile dock,
placing it at the header instead of the viewport bottom. Removed that header
filter (the dock and cards retain their own glass surfaces), added an explicit
mobile dock position assertion, and normalized native select painting/chevrons
for WebKit. The focused heading keeps programmatic focus for screen readers
without a decorative ring around the heading. Current screenshots also show the
original mixed white cards have been replaced by graphite feature surfaces.

The mobile header may wrap at large text sizes so the new Appearance selector
and Sign out remain reachable at 200% font zoom. This preserves the existing
source-list zoom/no-horizontal-overflow regression rather than hiding controls.

The corrected navigation journey in run 38959025903 reached Membership and found
its outer section had no shared surface class (its inner plans were themed).
Applied the same `source-panel` container used by Research/Hunt/Feedback, keeping
the all-feature glass-surface assertion intact. This is a presentation change
only; payment controls and runtime decisions are unchanged.

Run 38959882690 passed all eight appearance journeys (81.60s), four source-list
journeys including 200% text zoom (19.57s), and 14 of 18 existing focused journeys.
Four mobile Research cases caught a real regression: the shared appearance
`font: inherit` rule overrode the established 16px decision-input safeguard with
its label's 14.4px size. Removed only that cosmetic font reset; the original
layout/mobile font rules and their 16px assertions are retained. Full browser,
package/security and deployment gates remain pending for the corrected source.

Full candidate run 38961099914 passed 125 of 126 browser cases but failed the
834px WebKit twin-guide journey on an unhandled `ResizeObserver loop completed
with undelivered notifications` error. Existing dock resize callbacks wrote
arrow visibility/layout during resize delivery; map invalidation also mutated
layout from a resize callback. Both updates now coalesce into the next animation
frame. Added real repeated phone/tablet/desktop boundary resizing to the dock
journey and retained the zero-page-error assertions. No errors are suppressed or
filtered. Required gates are being rerun on the corrected source before release.

On corrected source 29d4d465498feb60972c26b6f570aed5dce40105, the local production
package build/check, Bandit, pip-audit, npm audit, masked secret scan and diff/status
checks all completed successfully again. No known dependency vulnerabilities or
active Bandit findings were reported. Hosted focused results observed in the
current run: 8 appearance cases (95.96s), 4 source-list cases (24.45s), and all 18
mobile/dock/chat cases including repeated boundary resizing (138.17s) passed.
Full 126-case browser and final hosted release gates remain pending at this note.

### Corrected v0.15.0 candidate — Passed

[CI run 38963112491](https://github.com/lupu-spec/Landwolf/actions/runs/38963112491),
job 117182843740, completed successfully on immutable source
`29d4d465498feb60972c26b6f570aed5dce40105`, Git tree
`770b1ae8c75c7488d6641dc6b017558413378b0c`. Every configured gate completed:
format/lint/types, 26 frontend unit cases, 572 backend/API cases, PostgreSQL
integration and exact pg_dump/restore digests over 36 tables, 8 focused appearance
cases, 4 source-list cases, 18 existing mobile/dock/chat cases, and the full 126
browser cases (819.19s). Wheel/sdist validation, Bandit, pip-audit, npm audit,
masked secret scanning and diff integrity passed too. Legacy run 38963112547
passed 53 tests separately. No test, assertion, suite or error filter was removed
to obtain the pass. The root command table above applies to these exact gates;
the hosted CI installs the frozen environments and real Chromium/WebKit engines.

Staging deployment dep-db98ukmq1p3s739krerg was triggered for that exact commit;
only an observed live deployment and its subsequent hosted checks establish
release acceptance. The earlier failures are retained as resolved evidence.

### Observed v0.15.0 staging deployment — Live, acceptance pending

Render `dep-db98ukmq1p3s739krerg` finished live at 2026-10-16 20:56:57 UTC with
exact commit 29d4d465498feb60972c26b6f570aed5dce40105. This evidence update records
that immutable runtime in the Current environments table and triggers the hosted
acceptance checker against it. The initial source push carried the previous
runtime ledger; only the corrected ledger's acceptance run establishes v0.15.0.
Production is still the existing v0.14.0 image at this checkpoint.

### Hosted v0.15.0 staging acceptance — Passed

[Hosted staging run 38965980741](https://github.com/lupu-spec/Landwolf/actions/runs/38965980741),
job 117192446069, passed exact version/commit/health, deployed stylesheet hash,
Light/Dark selection and reload persistence, Chromium/WebKit 390/1440px customer
journeys, actual mapped inventory independent of list pagination, live public
research, CSRF rejection, private owner boundaries and real browser-profile
persistence/cache-clear/restart/logout. Live smoke 38965980738 passed current
staging/production identities, HTTPS and branding assets. One disposable standard
non-cohort staging account is retained under existing smoke-account filtering.

PR #39 was squash-merged as 55a35648140ffb3d3dead8c2e09a54d55dfc0e63. Native Git
object lookup proved its complete source tree exactly equals tested candidate
29d4d46: 770b1ae8c75c7488d6641dc6b017558413378b0c. Production deployment
`dep-db990vrbc2fs73eqpo2g` was triggered with that exact merge commit. An observed
live result and production hosted acceptance are still required at this checkpoint.

### Observed v0.15.0 production deployment — Live, acceptance pending

Render `dep-db990vrbc2fs73eqpo2g` finished **live** at 2026-10-16 21:02:02 UTC
with exact squash commit `55a35648140ffb3d3dead8c2e09a54d55dfc0e63`. Its full
Git tree equals the tested/staging tree above. This corrected ledger triggers
production hosted checks using that exact immutable identity. Both service
branches retain auto-deploy off; publishing this evidence does not deploy a new
image. Existing databases, accounts and billing configuration remain in place.

### Final v0.15.0 production acceptance — Passed

[Production hosted run 38966641513](https://github.com/lupu-spec/Landwolf/actions/runs/38966641513),
job 117194632178, completed successfully against exact v0.15.0 production commit
55a35648140ffb3d3dead8c2e09a54d55dfc0e63. It checked identity/health, production
billing and email modes, deployed stylesheet SHA-256, both Light/Dark appearances
and reload persistence, Chromium/WebKit 390/1440px login/paywall/logout, private
coverage/finance boundaries, secure persistent cookies, cache-only clearing and
actual persistent-browser-profile restart/logout. The existing owner/account/
billing gates remain enforced server-side. One disposable standard non-cohort
production verification account is retained under existing smoke filtering; no
payment, subscription or owner grant was created.

Live smoke 38966641453 passed both current runtime identities, HTTPS, logo and
fallback-image hashes, and www redirection. Final candidate screenshots were
visually inspected in dark/light phone Explore, dark desktop Sources and light
tablet chat after the last styling changes. They are internal synthetic-account
QA evidence, not user-facing screenshots or copies of production customer data.

The immutable staging and production images have the exact full Git tree that
passed all gates. Later commits update evidence/guidance only; auto-deploy stays
off. Redundant push-triggered CI on those docs is separate from the verified
runtime release. Physical iOS keyboards, real payment conversion and email inbox
delivery were not run. Owner diagnostics were tested in isolated CI; live customer
checks establish their access boundary without impersonating an owner. No data-
source parser/provider, database schema or payment/trial runtime was changed.

### Current guides and final command record — Passed

The three current PDF manuals (9/16/30 pages) and two current HTML manuals were
replaced successfully in their existing identities/version histories. All five
ordered save results reported `succeeded` and local metadata applied. Current
update pages cover Auto/Light/Dark, browser/system behavior, source disclosures,
account/trial notes and mobile controls; historical reference pictures are labeled
as such. Every original PDF reference page's text and HTML image/script list was
checked retained. The final release-note page was rendered and visually checked
with embedded fonts after changing its status to verified staging/production.
In-app help, README, Appearance and AI change guidance are current.

The exact configured commands and their final verified results are below.
Commands are from `app/` unless stated; PostgreSQL commands used only disposable
CI PostgreSQL, never production. Earlier local failures and their resolution remain
above; unavailable local browser installation was resolved by actual hosted runs.

| Command | Final result |
| --- | --- |
| `uv sync --frozen --dev`; `npm ci`; `.venv/bin/playwright install --with-deps chromium webkit` | Passed in CI |
| `.venv/bin/ruff format --check landwolf tests scripts`; `npm run format:check` | Passed |
| `.venv/bin/ruff check landwolf tests scripts`; `npm run lint` | Passed |
| `.venv/bin/mypy landwolf`; `npm run typecheck` | Passed |
| `npm run test:unit` | Passed: 26 |
| `.venv/bin/pytest -q -m 'not browser'` | Passed: 572 |
| `.venv/bin/python scripts/check_postgres.py` | Passed |
| `.venv/bin/python scripts/check_restore.py` | Passed: exact digests, 36 tables |
| `npm run build` | Passed |
| `.venv/bin/pytest -q -m browser tests/test_theme_browser.py` | Passed: 8 |
| `.venv/bin/pytest -q -m browser tests/test_source_list_browser.py` | Passed: 4 |
| `.venv/bin/pytest -q -m browser tests/test_mobile_research_browser.py tests/test_dock_browser.py tests/test_wolf_assistant_browser.py` | Passed: 18 |
| `.venv/bin/pytest -q -m browser` | Passed: 126 |
| `.venv/bin/python -m build`; `.venv/bin/python scripts/check_package.py` | Passed |
| `.venv/bin/bandit -r landwolf`; `.venv/bin/pip-audit --local --skip-editable`; `npm audit --audit-level=moderate` | Passed: no active Bandit findings or known dependency vulnerabilities |
| `npm run secrets` | Passed, masked findings |
| `uv lock --check` | Passed locally, no dependency versions changed |
| `.venv/bin/pytest -q tests/test_version.py` after frozen editable reinstall | Passed locally: 7 |
| `git diff --check`; `git status --short` | Passed, intended changes only |
| `PYTHONPATH=. pytest -q` from the separate `archive/legacy/` environment | Passed: 53 |
| `.venv/bin/python scripts/check_hosted_staging.py --environment staging --commit 29d4d465498feb60972c26b6f570aed5dce40105` | Passed |
| `.venv/bin/python scripts/check_hosted_staging.py --environment production --commit 55a35648140ffb3d3dead8c2e09a54d55dfc0e63` | Passed |
| Live-smoke workflow 38966641453 embedded Python HTTPS/version/asset checks | Passed |

No application deployment follows these documentation-only sign-off commits.
Runtime identities remain staging 29d4d46 / production 55a3564. Larger route/contract
and base-layout consolidation from the repository review remains follow-up work;
this release completed the requested appearance and its necessary regressions.


## Public SEO candidate v0.16.0 — October 18, 2026

PR #41 is separate from unmerged CSS PR #40. Public information is rendered in
HTTP HTML, with explicit public routes, production sitemap/robots, canonical URLs,
unique descriptions, breadcrumbs and visible-content FAQ schema. Staging and API
noindex protections and all authorization/billing/CRM boundaries remain in place.
Three WebP derivatives reduce delivered bundled raster bytes from approximately
4.4 MB to 0.84 MB; supplied originals remain unchanged. See PUBLIC_SEO.md.

Passed locally (exit 0, from app unless noted):

- `uv sync --frozen --dev`, `npm ci`, `uv lock --check`.
- `.venv/bin/ruff format --check landwolf tests scripts`, `npm run format:check`.
- `.venv/bin/ruff check landwolf tests scripts`, `npm run lint`.
- `.venv/bin/mypy landwolf`, `npm run typecheck`.
- `npm run test:unit`: 26 passed.
- `.venv/bin/pytest -q -m 'not browser'`: 584 passed, 132 browser cases deselected;
  two existing test-client deprecation warnings. Final runtime rerun: 102.31 seconds.
- `.venv/bin/pytest -q tests/test_public_pages.py`: 12 passed after moving all
  prebuilt static assets aside; its session fixture ran the real `npm run build`.
- `npm run build`, `.venv/bin/python -m build`,
  `.venv/bin/python scripts/check_package.py`.
- `.venv/bin/bandit -r landwolf`: no findings;
  `.venv/bin/pip-audit --local --skip-editable`: no known vulnerabilities;
  `npm audit --audit-level=moderate`: zero vulnerabilities; `npm run secrets`: no findings.
- `git diff --check` and `git status --short` from the repository root.

Failed / unavailable locally:

- `.venv/bin/playwright install chromium webkit` failed with a truncated Chromium
  download. `.venv/bin/pytest -q -m browser tests/test_public_pages_browser.py -x`
  failed because the Chromium executable was unavailable. This is not a browser pass.
- Full browser, disposable PostgreSQL/restore and legacy environments were not run
  locally; hosted application/legacy CI must supply these required release gates.
- Initial hosted application runs 39156489979 and 39156604200 failed public HTTP
  tests because a clean checkout had no built assets. The new session fixture builds
  real assets before HTTP checks; no assertion or test was removed or skipped.
- A long secure Google sign-in request timed out. The scratch workspace was cleared
  during the wait; changes were restored and saved to the separate PR. No Search
  Console submission or verified-property access is claimed.
- Live HTTPS requests from this local environment returned an intermediary “Site
  Unavailable” HTML page even at HTTP 200. They cannot establish origin status,
  redirects, real 404s or field speed. Hosted acceptance remains required.

Hosted checks, screenshot review and deployment evidence are pending in this entry.
No production/staging deployment, ranking, earned backlink or sub-two-second field
performance is claimed here. Personal bio text is pending the owner’s factual input.
Google's current documentation confirms FAQ rich results were removed May 7, 2026;
the earlier health/government-only guidance was outdated and is corrected in PUBLIC_SEO.md.


### Native public-origin baseline and browser diagnostics

Read-only audit run 39158373200 (2026-10-18 19:21 UTC), isolated from runtime
branches, observed production v0.15.0 at commit
`55a35648140ffb3d3dead8c2e09a54d55dfc0e63`. Canonical HTTPS home and trial terms
returned 200. HTTP/apex and HTTPS/www each returned one permanent 301 directly to
`https://landwolf.ai/`; no redirect-chain change is needed for those origins.
Robots and sitemap returned genuine 404s. One 20-second staging version request
timed out; that is not evidence that staging is down and is not staging acceptance.

Application runs 39156896926, 39157123463 and 39157342595 failed the new WebKit
computed body-color assertion. Chromium passed all three widths. Retained Chromium
metrics showed maximum local load 100.9 ms and maximum CLS 0.000597 across the
captured public pages and home. These are local CI measurements, not field speed.
Artifact 12147925992 shows the public stylesheet loaded and a WebKit screenshot
with the intended RGB(32,35,43) text, despite a pre-capture computed read returning
black. The same exact computed-color expectation now runs after an actual paint;
it has not been removed, masked or given a different expected value. Further
stylesheet, inherited color and screenshot diagnostics remain on failure.

Review also aligned graphite's workspace heading selector with its H2 tag. Its
ARIA level remains 1 in the active signed-in view, and existing typography/layout
rules retain the approved values. A theme journey now checks its exact Light/Dark
text color after login. This changes no navigation or account/billing behavior.

Local browser fallback attempts: Chromium headless-shell download also failed with
a truncated ZIP. WebKit downloaded, but its required OS libraries are unavailable;
`.venv/bin/playwright install-deps webkit` failed with denied setgroups/setuid
operations. Full browser verification therefore remains a hosted gate. No OS
sandbox or browser protection was disabled to obtain a pass.


### Full browser result before final asset/redirect corrections

Run 39157812908: focused public browsers passed all six Chromium/WebKit cases;
all eight theme cases, four source-list cases and 18 mobile cases passed. The
full browser suite then reported 128 passed and four failed: the converted
placeholder photo was 768 pixels wide while the existing natural-size guards
require 1536×1024. The WebP derivative now preserves those original dimensions
(238,600 bytes); the guards retain their original expectations. The three WebP
files now total 1,002,500 bytes. This supersedes the smaller trial derivative's
0.84 MB figure above. Supplied originals remain unchanged.

The four public slash-redirect cases pass locally (16 public-document cases in
total). They require a relative 308 even with spoofed forwarding headers, avoiding
HTTPS → HTTP → HTTPS chains while preserving `proxy_headers=False`. Full local
backend/API verification after the redirect correction passed 588 cases. The
production package and configured static, dependency and secret scans also passed.
Final hosted gates and deployment acceptance remain pending.


### Live home baseline and server-rendered disclosure

Isolated read-only browser audit 39159320624 (2026-10-18 19:34 UTC) used fresh
anonymous Chromium contexts against production v0.15.0. Phone 390: load 1424.1 ms,
response start 335.8 ms, CLS 0.045789. Desktop 1440: load 959.4 ms, response start
134.8 ms, CLS 0.063637. The public feedback-trial flag was true in both contexts.
Artifact 12148466185 contains the public screenshots and metrics; no account was
created, no private account data/cookies were exported, and no purchase occurred.
These samples meet the 2-second load and 0.1 CLS budgets at that test location;
they are not field percentiles or a promise for every network/device.

The candidate now renders the existing public trial availability state into the
initial home HTML via the same `trials.enabled` computation as `/api/session`.
Only the disclosure visibility changes at render time; account/session values are
not embedded and enrollment/consent/billing decisions remain in their existing
handlers. Tests cover enabled/disabled presentation and invalid/duplicate template
markers. The template contract preserves every other hidden panel/form state.

Hosted public acceptance now verifies stylesheet/WebP hashes and captures both
engines at phone/desktop sizes in Light/Dark/Auto, including the home and all new
public pages. It checks exact computed colors, overflow, load <2000 ms and CLS
≤0.1 where the browser exposes that metric, and retains public-only screenshots
and measurements alongside the established hosted release evidence.


Final local runtime rerun after server-rendered availability: `.venv/bin/pytest -q
-m 'not browser'` passed 592 cases (132 browser cases deselected) in 100.85 seconds;
`tests/test_public_pages.py` passed all 20 cases. Formatting, lint/types, 26 frontend
unit tests, production build/package checks and all configured static, dependency
and secret scans passed again. Hosted public browser metrics are written after
each sample so a failing budget retains its measurements. Final hosted source
checks and both deployment acceptance runs remain required before release.


## v0.16.0 source approval and observed staging deployment — October 18, 2026

Final source `bb7891856f5e48b683664c88ae73a9f33c6d2ae7` passed all required application gates in run 39160300781
(job 117772011353): format, lint, Python/TypeScript types, 26 frontend tests,
592 backend/API tests, PostgreSQL integration/exact 36-table backup/restore,
six focused public browser cases, eight appearance, four source-list and 18 mobile
cases, all 132 full browser cases (554.63 seconds), wheel/source/package checks,
Bandit, pip-audit, npm audit and secret scans. Archived legacy run 39160300780
passed 53 tests in its separate environment. No failure or partial run was counted
as a pass; previous placeholder-size failures are resolved with original dimensions.

Artifact 12148841781 was reviewed, including WebKit phone dark checklist, desktop
light FAQ and phone Auto home captures. All six public responsive cases passed.
Retained local Chromium metrics across the checked pages/home had maximum load
61.6 ms and recorded CLS 0; WebKit maximum load was 201 ms, with CLS unsupported.
These are CI lab samples. Appearance, overflow and image/keyboard regressions pass.

Recovery review: production managed Postgres `dpg-dak1lih42hec73blthcg-a` is available
on paid basic_256mb; staging database is also available. Current Render documentation
confirms continuous PITR for paid databases (https://render.com/docs/postgresql-backups).
The connector does not expose a precise recovery timestamp/window. No customer data
was exported or restored; the disposable CI restore passed. This release changes no
schema or database configuration and remains compatible with the preceding runtime.

The existing staging branch was fast-forwarded to the approved source. Render deploy
`dep-dbaicn49v7es738kpiag` is live, finished 2026-10-18 20:05:56 UTC, and reports commit `bb7891856f5e48b683664c88ae73a9f33c6d2ae7`.
Direct HTTPS `/api/version` returned v0.16.0 / staging / that exact commit;
`/api/health` returned status ok, version 0.16.0 and payments_enabled false.
The deployed current-environment row was updated only after these observations.
Hosted account/session/privacy and public browser acceptance are pending at this
ledger event. Production has not yet been promoted.

Direct staged HTTP SEO acceptance also passed (exit 0):
`.venv/bin/python -c "from scripts.check_public_seo import check; check('staging')"`.
All five public documents, internal links, canonical/description/H1 checks, visible
FAQ schema, real 404, protected crawl policy, relative slash redirects and exact
stylesheet/WebP hashes were verified. The first local HTTP root response took
3683 ms; subsequent public documents took 104–108 ms. Those HTTP client samples
are retained separately from browser navigation/CLS budgets; native browser
acceptance is still pending and no universal sub-two-second result is claimed.


## v0.16.0 staged acceptance and observed production promotion

Hosted staged acceptance 39162087913 (job 117777320658) passed exact version,
HTTPS, environment/billing/email mode, four Chromium/WebKit phone/desktop customer
journeys, private/owner boundaries, CSRF rejection, map/list independence, persistent
sessions/cache clearing/browser restart/logout, public HTTP metadata/crawl/404/link
checks and exact public asset hashes. The live research response was partial and
remained labeled as such; this is not proof of complete nationwide availability.
The established checker retains one disposable reserved-domain non-cohort test
account. No real purchase or trial enrollment was performed.

All 48 staged public browser samples passed: maximum load 977 ms and Chromium CLS
0; WebKit does not expose CLS. Phone/desktop Light/Dark/Auto, live device changes,
computed colors and overflow checks passed. Artifact 12148394805 was reviewed,
including WebKit phone dark home and Chromium desktop Auto company page captures.
Cross-environment live smoke 39162087826 also passed while production remained v0.15.0.

PR #41 was squash-merged as `168eb749ae4a2396b98b7b1e48a9862fc915ebb3` only after these gates. Native Git object
lookup proved its entire tree `a83cdce481a03053cde628c98416f0c8c71f3522` equals
approved/staged source `bb7891856f5e48b683664c88ae73a9f33c6d2ae7`.
Production deploy `dep-dbaij9dg1s2s73c896l0` was observed live at 2026-10-18 20:19:46 UTC in the existing
user-confirmed default workspace/service. Both services retain manual deployment.
Existing service/database configuration, environment variables, plans, schema
and billing settings were retained; no existing account entitlement was changed.

Independent read-only production audit 39163023226 observed exact v0.16.0 /
production / `168eb749ae4a2396b98b7b1e48a9862fc915ebb3` and health status ok with payments_enabled true before the
current-environment table was updated. Robots and sitemap returned 200, with the
five canonical public URLs and API exclusion. The anonymous Chromium home audit
(artifact 12149736589) recorded phone 390 load 1367.2 ms, response 296 ms, CLS 0;
desktop 1440 load 970.6 ms, response 141.3 ms, CLS 0.001014. Both contexts confirmed
the public feedback-trial flag true. No account was created by this audit and no
private account/cookie data was exported. These samples are not field percentiles.

The following final hosted production acceptance run verifies the deployed
customer/session/privacy and 48 public browser cases. Its actual result will be
appended after observation; it is not assumed passed at this ledger commit.


## v0.16.0 final hosted production acceptance — Passed

Production hosted release run [39163534677](https://github.com/lupu-spec/Landwolf/actions/runs/39163534677)
(job 117781656708) completed successfully against runtime
`168eb749ae4a2396b98b7b1e48a9862fc915ebb3`, version 0.16.0, on the existing production service.
It checked exact release identity, HTTPS, environment, billing/email mode,
authentication, paywall and owner authorization, Chromium/WebKit phone/desktop
journeys, session persistence, cache clearing, browser restart and logout.
The established checker retained one disposable reserved-domain non-cohort test
account; no real purchase or trial enrollment was performed.

Both hosted commands exited 0:
- `.venv/bin/python scripts/check_hosted_staging.py --environment production --commit 168eb749ae4a2396b98b7b1e48a9862fc915ebb3`
- `.venv/bin/python scripts/check_public_seo.py --environment production`

Public acceptance verified five canonical server-rendered documents, descriptions,
one literal H1, visible FAQ/schema consistency, breadcrumbs/internal links,
image attributes, real 404 responses, production crawl policy, protected API
noindex, relative single-hop slash redirects and exact deployed stylesheet/WebP
hashes. All 48 public browser samples passed across Chromium/WebKit, phone/desktop,
Light/Dark/Auto and live device appearance changes. Maximum warm browser load was
501 ms; maximum supported Chromium CLS was 0.0011111111111111111.
WebKit does not expose the CLS API; its CLS is not represented as a measured zero.

Artifact 12149098801 (`hosted-staging-evidence`, the established artifact name even
for production) was reviewed: desktop Chromium light home, phone WebKit Auto land
research checklist, and the complete public-browser-metrics.json. The home capture
shows the existing enabled feedback-trial disclosure before the sign-in controls;
the public checklist has readable responsive text, visible navigation and attribution.
The independent fresh-context production audit above remains the cold-navigation
sample: phone 1367.2 ms, desktop 970.6 ms. These limited lab samples do not establish
a field percentile or guarantee every visitor loads in under two seconds.

Cross-environment live smoke [39163534662](https://github.com/lupu-spec/Landwolf/actions/runs/39163534662)
passed with both runtimes at v0.16.0. Staging hosted recheck 39163535374 and live
smoke 39163535412 also passed. No code or runtime was changed after the approved
source gates; this evidence update is documentation only and is not a new deployment.
The release table continues to identify staging runtime bb7891856f5e48b683664c88ae73a9f33c6d2ae7
and production runtime 168eb749ae4a2396b98b7b1e48a9862fc915ebb3, not documentation branch heads.

Outstanding external/editorial work: Search Console submission was **not run**:
the secure Google sign-in handoff timed out without an observed authenticated
session or ownership/submission confirmation. The user chose to provide a real bio
but has not supplied biography text; no personal credentials were invented.
Company attribution is present. No backlink outreach was sent and no backlinks
were acquired; the useful public checklist and outreach draft in PUBLIC_SEO.md
are preparation, not earned links. Search ranking by Monday is not guaranteed.

Resolved source failures and unavailable local browser setup are retained above.
The successful native source/browser/security/package gates and both hosted
acceptance runs close the technical release checks; they do not close the external
Search Console, biography or backlink tasks.


## v0.17.0 candidate — seller/broker sources and linked state filters

Implementation adds Zillow/Compass Texas land-page samples and 50 state-specific
Craigslist adapters from the publisher directory (412 regional markets). Static
source metadata drives the main state/category/source controls; original API
authentication, billing, CSRF, owner diagnostics, CRM and schema 13 are preserved.
New publisher records carry availability/classification warnings and enter Hunt
Needs review. No photos, seller contacts or full descriptions are imported.

Passed explicit direct-source trial: `.venv/bin/python
scripts/check_commercial_sources.py --sample-regions` returned exit 0 for all 52
source checks (one regional page/state; 577 supported rows total). It is not a full
regional or nationwide-inventory proof. Full read-only regional checker completed
all 52 checks successfully, returning 3,620 supported rows across the 412 reviewed
Craigslist markets plus Zillow (41) and Compass (5) samples. Full coverage means
all reviewed regions were requested, not complete listing pagination. Some regions
had zero supported matches; missing fields stay unknown. Aggregate-only logs are
in test-results/commercial-live*.json.

Local source parser/API tests initially passed 76 cases; additional Hunt/location
and atomic multi-region regressions were then added for the final gate run.
Early mypy annotations, test line formatting, and a Craigslist canonical-URL/parser
assumption were corrected; these earlier failures are not counted as passed gates.
The production adapter returned 41 Zillow, 68 Dallas Craigslist and 5 Compass rows
in the initial live check before the 50-state expansion. Scope and limits are in
COMMERCIAL_SOURCES.md. Source refreshes retain last-good snapshots and quarantine
anomalous changes.

Current source/package/browser/security gates and the disposable CLI-wide sync
are pending at this candidate documentation event. Staging and production remain
v0.16.0; this candidate is not deployed. Observed final results and deployment
identities will be appended after completion.

Local final gates passed format/lint/types, 27 frontend unit tests and all 670
backend/API tests (108.27 seconds). Wheel/source build and check_package passed;
Bandit, pip-audit and npm audit passed (no known dependency vulnerabilities).
Secretlint rejected a synthetic BasicAuth test URL; the regression now uses a
username-only invalid URL to test credential rejection without embedding a
credential literal. No scanner exclusion or rule change was made. Secret scan
recheck and native gates are required for the updated candidate.

Local focused browser invocation `.venv/bin/pytest -q -m browser
tests/test_commercial_browser.py -x` failed before executing the journey because
the Chromium executable is unavailable. Native CI installs the real browsers;
this local result is an unavailable verification gap, not a pass.

The explicit disposable CLI-wide sync exited 0: all 60 automated feeds were ready,
with 3,902 normalized records and no failed source. The database was
/tmp/landwolf-v17-source-verification.db; no hosted/customer database was accessed.
Final review added fail-closed conversion of malformed nested publisher objects
and excessive JSON nesting into SourceUnavailable so source failures cannot stop
the shared scheduler. Four additional malformed-shape cases were added; the empty
list-coordinate fixture initially exposed a permissive shape conversion, which was
fixed with explicit object validation rather than weakening the assertion. Final
focused tests and security scans are rerun; native final gates remain pending.
Hosted acceptance now also checks static source metadata privacy and all 50
Craigslist choices, plus staged linked state/source filtering and reset.

Native initial browser run 39181126308 failed all four new cases at the final
Reset click: the test assumed Reset was visible with nonempty results, but the
existing UI exposes it only in the empty state. The preceding sign-in, source
filtering, cross-state selection, original link/detail and appearance captures
succeeded. The tests and hosted checker now create a real no-match filter and
assert the empty state before clicking Reset; no forced click, skip, expected
result weakening or production UI change was used. Final native gates must rerun.

Recovery compatibility: the new runtime reads older payloads without a schema
migration, but v0.16 does not recognize seller_listing/new publisher status values.
After ingestion or account-owned research cases exist, do not blindly deploy an
old v0.16 artifact or delete user research to roll back. A recovery build must
retain v0.17 contracts while disabling/reverting the collector behavior as needed.


### Provider terms review and launch scope correction

Review of actual Zillow, Craigslist and Compass terms after the read-only trials
found restrictions on automated collection and commercial redisplay. No provider
agreements were supplied. Trial counts above establish parsing only, not permission.
All commercial collectors now default to disabled; only validated licensed source
IDs can enable one. The manual checker exits 2 without an HTTP client when none
are configured. The eight government collectors remain enabled. No further
publisher collection is run without agreement scope.

Main-screen controls expose publisher search links: 50 Craigslist state choices
with all 412 reviewed markets, plus Zillow and Compass Texas. Numeric filters must
be applied on the publisher site. New browser tests cover disabled-mode links,
keyboard disclosure, state switching and Light/Dark/Auto at phone/desktop sizes.
Prior native runs are not final approval; all gates must rerun for this change.
No v0.17 deployment has occurred yet.

Local scope-change checks: format, lint, mypy, TypeScript and 27 frontend tests
passed. The new checker regression initially failed because pytest does not put
scripts/ on its import path; it now loads the actual script with runpy and the
focused suite passed (87 tests). Full API checks are rerunning after that fix.
A local Chromium installation failed with truncated downloads; WebKit's focused
invocation failed before the journey because host browser libraries are missing.
These are unavailable local browser checks, not passes; native CI supplies both
browsers and remains required. No browser test is skipped or weakened.


### v0.17.0 verified source release — observed staging event

Source commit 61febfe5a02b398db4dbae4922936283aa869378 passed complete native
application run 39182934783: format/lint/types, 27 frontend and 679 backend/API tests;
PostgreSQL integration and exact pg_dump/restore digests across 36 tables; eight
focused source/browser cases and all 140 full browser cases; production build,
wheel/source packaging, Bandit, pip-audit, npm audit and secretlint. Separate
archived regressions passed 53 cases. Phone/desktop publisher screenshots from
artifact 12157303664 were visually reviewed; all three appearance modes and both
engines are covered. The local browser installation/launch gaps above remain
historical failures, resolved for release verification by actual native browsers.

A final v0.17 disposable command exited 0:
`LANDWOLF_DATABASE_URL=sqlite:////tmp/landwolf-v17-release-source-check.db LANDWOLF_LICENSED_LISTING_SOURCES='[]' .venv/bin/python -m landwolf.cli sync`.
All eight original government feeds were ready with 282 records and no publisher
imports enabled. Earlier local HTTP502 and independent native USDA timeout were
retained; recovery was verified before promotion. No hosted database was accessed
by this sync. All local final format/lint/type/frontend/API/build/package/security
commands passed and git diff --check was clean; source tests passed 87 cases.

Render staging deploy dep-dbanchk9v7es7396s5rg became live at
2026-10-19 01:46:54 UTC, runtime commit 61febfe5a02b398db4dbae4922936283aa869378.
The default workspace and existing isolated service/database were retained.
Hosted acceptance is pending; production still runs v0.16.0. The header CSS
candidate is separate and has not been deployed by this source release.

Direct staging HTTPS observation passed: /api/version returned v0.17.0, staging,
and exact runtime 61febfe5a02b398db4dbae4922936283aa869378; /api/health returned
ok, v0.17.0 and payments_enabled false. API ref updates did not produce a hosted
workflow run for the ledger commit. Hosted acceptance gains an explicit
pull_request trigger limited to RELEASES.md on staging/main; the environment is
selected from the PR base (or push branch). Existing push triggers and all checker
assertions remain unchanged. A ledger-only PR runs the established checks against
the observed runtime; no application behavior or deployment changes are included.

Staging hosted acceptance run 39187139290 passed (job 117851834280): four
Chromium/WebKit 390/1440px customer journeys, all 50 Craigslist choices and metadata
privacy, linked state/source selection, native publisher disclosure, no-match/reset,
live mapped inventory, research/CSRF, owner-only boundaries, persistence/cache/
restart/logout. All 48 public browser samples passed; maximum load 638.7 ms,
maximum supported Chromium CLS 0.001112; WebKit CLS is unsupported. These are lab
samples, not field guarantees. One disposable non-cohort verification account was
retained; no owner grant, purchase or existing customer-data export/reset occurred.

PR #42 merged as b5fa49aa57cd7461ea753833dd82cc81517e4ef9. Native Git lookups prove
its complete tree equals source/staging 61febfe5a02b398db4dbae4922936283aa869378
(tree 6b98b5ed0be60a898ca1f9c233555ba014c6a524). Production deploy
 dep-dbangsks728c738rn9f0 became live at 2026-10-19 01:55:51 UTC on that commit.
Existing service, database, live-only payment configuration and manual deploy mode
were retained. Hosted production acceptance is pending; no v0.18 CSS deployment
is claimed. Ledger/document commits do not relabel either runtime commit.

### v0.17.0 production acceptance complete

Native production run 39187665620 (job 117853406374) passed exact v0.17.0 identity,
commit b5fa49aa57cd7461ea753833dd82cc81517e4ef9, HTTPS, production environment,
healthy database, live billing mode and expected email configuration. Four actual
Chromium/WebKit customer journeys at 390/1440px passed authentication, owner-only
coverage/privacy boundaries, unpaid-customer paywall, logout, and persistence after
cache clear/browser restart. Static source metadata covered all 50 Craigslist
choices with no operational/customer data exposure. No charge or owner grant was
created. All 48 production public browser samples passed: maximum load 912 ms,
maximum supported Chromium CLS 0.001014; WebKit CLS unsupported. Public documents,
crawl policy, metadata/schema/links, exact themes and genuine 404 checks passed.

Local production HTTP observation returned status 200 text/html Site Unavailable,
so its JSON decode failed and it is not a local health pass. Independent native
production checks succeeded against the exact expected commit and health response;
that successful external verification establishes runtime health. The local access
limitation is retained rather than silently treated as a successful command.

The v0.17 source release is complete in both environments. Runtime commits remain
staging 61febfe5a02b398db4dbae4922936283aa869378 and production
b5fa49aa57cd7461ea753833dd82cc81517e4ef9; subsequent ledger/CI-trigger documents are
not new application deployments. Both manual deploy settings, existing services,
account/CRM databases, live-only payments, trials and privacy controls are retained.
The v0.18 CSS candidate remains separate and under full regression verification;
no v0.18 staging/production deployment is claimed here.


## v0.18.0 header CSS follow-up — candidate, not deployed

The bounded header/navigation consolidation from PR #40 is reconciled onto the
current source-flow candidate, retaining approved SEO and source changes. It
removes 38 CSS lines and adds seven, reducing .site-header rules from seven to
three without changing theme/breakpoint/keyboard contracts. Versions advance
only for LandWolf itself; third-party dependency metadata is retained.

Inspection of focused run 38994952816 confirms Chromium passed exact independent
render comparisons. WebKit failed at owner width 1001 because the fixture account
hit HTTP 429 after repeated reloads. The comparison now paces paired owner loads
at least 2.2 seconds apart, respecting the real 60/minute search limit. No server
limit, assertion, baseline, screenshot tolerance or test selection is weakened.
The full application CI budget increases to 45 minutes for additional coverage.
All final gates remain required before staging and production.

Local v0.18 checks passed: uv sync --frozen --dev, uv lock --check, npm ci;
Ruff/Prettier format, Ruff/ESLint lint, mypy/TypeScript, 27 frontend and 679 API
cases; production browser build, Python wheel/source build and package validation;
Bandit, pip-audit, npm audit and secretlint; git diff --check. Focused local header
browser launch failed because Chromium is unavailable, before comparisons.
Native full/focused browser, PostgreSQL/restore and archived checks remain pending.
Hosted acceptance now checks hashes of both stylesheets, Auto device changes and
guest/customer phone/desktop header/dock screenshots, retaining the existing
privacy, payment and research journeys.

Default-only disposable CLI sync was run twice with licensed source IDs empty.
Both exited 1: seven original government feeds succeeded (262 records), while
USDA returned HTTP 502 at searchSFH. All 52 publisher sources remained directory
links with imports disabled. The existing failure/last-good behavior was retained.
An isolated native verification branch runs the same unchanged collectors from
GitHub's network to distinguish local access from upstream failure. This live
check is failed, not a pass; no hosted database or customer records were touched.

Native focused run 39183298613 failed the exact phone owner dock image despite
matching all computed header properties. Artifact 12156918738 was inspected:
24,719 pixels differed across the 360x105 translucent dock, with different underlying
page content. Git comparison confirms the obsolete v0.15 styles target h1/JPEG,
whereas approved deployed v0.16 uses h2/WebP. The immutable baseline is corrected
to actual production 168eb749ae4a2396b98b7b1e48a9862fc915ebb3 to preserve those
already shipped SEO changes on both sides. No mask, tolerance or assertion removal
is introduced; all exact regressions rerun. Earlier failures are retained.

Independent native government check 39183615132 also exited 1: USDA ConnectTimeout;
the other seven government feeds were ready. This confirms an upstream/access
limitation beyond the local HTTP502 result. All publisher imports remained disabled.
Required live-source verification is not passed; deployment remains pending.

The source-only candidate 61febfe5a02b398db4dbae4922936283aa869378 passed native
run 39182934783: 27 frontend, 679 API and all 140 full browser tests; PostgreSQL,
exact 36-table restore, packaging/security, plus 53 separate archived tests.
Source screenshots were reviewed at phone/desktop widths. No publisher imports
were enabled. USDA recovered: a fresh disposable v0.18 CLI sync exited 0 with all
eight original government feeds ready and 282 records; earlier failures are retained.

Combined v0.18 run 39183956547 passed focused exact header comparisons (62 pairs)
but failed its full browser gate: 141 passed, one Chromium guest-short screenshot
mismatch. Package/security stages after that browser failure were skipped, not
passed. Retained PNG analysis found 35 rounded-edge pixels different (maximum
channel delta 21/255) despite identical computed styles/rectangles. The test now
awaits font/image decoding and uses official Chromium deterministic compositor
flags without BeginFrameControl. No tolerance, mask, assertion removal or retry
to match is added. All gates rerun; no CSS deployment is authorized by this failed run.


### CSS branch reconciliation after the independent source release

v0.17 is now live and accepted in staging/production. Its observed ledger and
hosted-ledger PR trigger are retained from main 2f49fa753861ee171079a6e64a703ad090ecdc2b.
All earlier v0.18 candidate failures above are historical; v0.18 is still not deployed.
This reconciliation changes only documentation and hosted-check event routing.
The application, tests, build/dependency files and application CI are byte-identical
to tested CSS source 627e0e08585de56380e9b254d839fb132f7fda6d, whose full browser
run remains pending. No CSS release is claimed until its required gates pass.


### v0.18.0 full verification passed; observed staging

Final source 627e0e08585de56380e9b254d839fb132f7fda6d passed complete native run
39186749900 (verify job 117850673701): format/lint/types; 27 frontend and 679 API
cases; PostgreSQL integration/exact 36-table backup/restore; eight commercial,
six public, eight appearance, four source-list and 18 mobile focused cases; all
142 full browser cases; production package validation and every security scanner.
Separate archived tests passed 53 cases. Focused header job 117850673888 also passed.
Artifact 12158412312 contains 62 exact approved/candidate pairs; local byte checks
confirmed all matched, and phone/desktop images were visually reviewed. Full browser
evidence is artifact 12158723592. No masks, tolerances, changed visual assertions
or retries-to-match were introduced; earlier failed runs remain recorded above.

After the capture fix, local commands passed again: Ruff/Prettier format, Ruff/
ESLint lint, mypy/TypeScript, 27 frontend/679 API tests, npm build, Python build/
package validation, Bandit, pip-audit, npm audit and secretlint. git diff --check
was clean. The local browser launch limitation above remains a failed local
invocation; actual native Chromium/WebKit establish the browser verification.

Runtime e12d187b456b90da1936d129f5ff7e62267db0ec reconciles only v0.17 observed
ledger/hosted-event routing. git diff --exit-code against verified source 627e0e0
passed for all landwolf/web/tests/scripts, package/dependency files and application
CI. Render staging dep-dbanseajnfac738eu9h0 became live at 2026-10-19 02:20:46 UTC.
Direct HTTPS /api/version matched v0.18.0, staging and exact e12d187; /api/health
matched ok, v0.18.0 and payments_enabled false. The existing default workspace,
service/database, source/billing/CRM contracts and manual deploy mode were retained.
Hosted staging acceptance is pending. Production remains verified v0.17.0.

Staging hosted run 39189767343 (job 117859787059) passed exact v0.18 identity/health,
hashes of styles.css and graphite.css, Auto device-dark/device-light transitions,
guest/customer phone/desktop header/dock captures and all retained authentication,
source/state, owner-only privacy, CSRF, research, persistence/cache/restart/logout
checks. All 48 public browser samples passed: maximum load 401 ms, supported
Chromium CLS at most 0.001112; WebKit CLS unsupported. Existing source import guards
and customer data/billing behavior were retained; no purchase or owner grant.

PR #40 merged as 7e8aaa71e3fb60948657622273c11dc135aad53c. Native commit lookup
proved its complete Git tree equals staged e12d187b456b90da1936d129f5ff7e62267db0ec
(tree dbb09772a5c2799c62f201d7edb51551e4a28259). Production Render deploy
 dep-dbao0mmq1p3s73cdvjqg became live at 2026-10-19 02:29:35 UTC on that commit.
Production hosted acceptance remains pending. Existing default workspace, manually
deployed services, databases and protected source/account/billing/CRM contracts
were retained. Subsequent ledger documents do not relabel either runtime.

### v0.18.0 acceptance complete in both environments

Independent production run 39190339428 (job 117861529054) passed exact runtime
v0.18.0 / 7e8aaa71e3fb60948657622273c11dc135aad53c, HTTPS, production environment,
healthy database, live payment mode and expected email delivery mode. Both deployed
CSS file hashes matched; Auto followed dark/light device changes; four actual
Chromium/WebKit phone/desktop customer journeys retained header/dock captures,
owner-only privacy restrictions, unpaid-customer paywall, logout and persistent
sign-in after cache clear/browser restart. Static source choices retained all 50
Craigslist options without operational/customer data exposure. No purchase, owner
grant, customer export or data reset was performed.

All 48 production public browser samples passed exact themes, load/layout budgets,
documents/crawl policy/metadata/schema/links and genuine 404 checks. Maximum load
853 ms; maximum supported Chromium CLS 0.001112; WebKit CLS unsupported. These
remain lab samples, not universal field guarantees. The reconciled staged/runtime
source also passed complete application run 39188135828; its metadata reconciliation
introduced no runtime/test/build differences from verified source 627e0e0.

v0.18 runtime identities remain staging e12d187b456b90da1936d129f5ff7e62267db0ec
(Render dep-dbanseajnfac738eu9h0, live 2026-10-19 02:20:46 UTC) and production
7e8aaa71e3fb60948657622273c11dc135aad53c (Render dep-dbao0mmq1p3s73cdvjqg,
live 2026-10-19 02:29:35 UTC). Their complete Git trees match. No application
redeployment follows the documentation-only sign-off commits; manual deploy mode,
existing databases/services and protected account/billing/CRM contracts are retained.
The source-flow release and bounded header consolidation are complete. Prior local
browser/access limitations and resolved native failures remain recorded above.


## v0.24.1 — Audit Desk footer link published

Adds Audit Desk to the homepage footer, opening the existing private app in a
protected new tab. The direct support link retains a 44px touch target when the
navigation wraps. No dependency, schema, account, billing or infrastructure changes.

- Candidate `df350b6bf191c65f9e69593fb025ab38e9987d52`; [PR #55](https://github.com/lupu-spec/Landwolf/pull/55).
- Staging `eeb25dfbea198d5ddf19f3e28395ed8af3a29d14`, Render `dep-dbnv6t6417fc73erhi6g`, live 2026-11-08 03:59:53 UTC.
- Production `9c8d08b229d343ff821e06b3cba322c1fb5e7398`, Render `dep-dbnv8ojrjlhs739vt6c0`, live 2026-11-08 04:03:40 UTC.
- Candidate, staging and production have the same complete tree `f6d31da2b85ad3285c1fbea9caf5519ae8b71a0e`.
- Corrected [application CI 42441901616](https://github.com/lupu-spec/Landwolf/actions/runs/42441901616)
  passed 783 backend/API, 28 frontend, 172 full browser cases, the four early
  mobile accessibility journeys, exact header comparison, PostgreSQL integration,
  49-table backup/restore, builds/packages and clean security checks.
  Factory 42441901649 and legacy 42441901635 passed.
- First application run 42439024989 failed four mobile target-size cases; that
  failure is retained. The support target was corrected and the affected journeys
  moved to the start of browser CI without removing any existing gate.
- Actual Factory PDCA controller reached ACT after one implementation repair.
  This is internal verification, not independent human acceptance.
- Read-only live staging and production checks passed exact version/commit,
  health, billing mode and a unique footer destination with new-tab protections.
  No runtime warning/error appeared in the sampled production app-log window
  04:03:40–04:04:23 UTC. No charge or real customer interaction was performed.

Command outcomes, failed attempts, proof JSON and retention details are in
`app/docs/AUDIT_DESK_FOOTER_RELEASE.md` and `app/docs/AUDIT_DESK_FOOTER_EVIDENCE.json`.
Hosted fixture browser coverage is distinct from a physical-device test; the
live read-only proof checks returned markup, not computed layout. The prior
0.24.0 image remains schema-compatible. This documentation update is not a redeploy.



## v0.24.2 — Retail Watch footer link published

Adds one Retail Watch link beside the completed Audit Desk footer link, preserving
the private apps' ordinary URLs, new-tab protections and existing navigation.
Retail Watch access policy, publication, collectors and experiment records are unchanged.

- [PR #56](https://github.com/lupu-spec/Landwolf/pull/56); candidate `5fc6ae5265aa5d050c635489052a0497c74747be`.
- Staging `d375ee9346320d9890d31aeb27456db67b437984`, Render `dep-dbo06uff3r2c739qpup0`, live 2026-11-08 05:08:13 UTC.
- Production `2562941200eff7ea3944480d89ca09b844218501`, Render `dep-dbo07tqjnfac73difshg`, live 2026-11-08 05:09:59 UTC.
- Candidate, staging and production share complete tree `87a855e101b63ff9fdfe672e4065461f6a90debb`.
- Application CI 42446911747 passed 784 backend/API, 28 frontend and 172 full browser
  cases, early mobile checks, independent header comparisons, PostgreSQL/49-table
  restore, formatting/lint/types, production packaging and security. Factory
  42446911790 passed 36 tests; legacy 42446911677 passed 53.
- Read-only staging and production proofs passed exact version/commit/health,
  environment/billing mode, unique correct footer links, protected new tabs,
  supplied branding asset hashes and production www HTTPS identity.
- Actual pinned L91 PDCA controller reached ACT with zero application repairs.
  Application CI took 37m 09s; full browser suite 26m 07s. Deployments took about
  68 seconds staging and 48 seconds production.
- Local AI was unavailable through the current control connection; no local
  inference ran. Model, hardware, token/throughput and cost metrics remain unknown.
  Cloud-authored code passed independent executable checks. Failed setup attempts
  and the audit helper's formatting correction are retained.
- CI mobile/desktop fixture screenshots were visually reviewed. Live proofs check
  returned markup, not computed layout or physical devices. No warning/error appeared
  in the bounded post-release app-log samples. No schema/account/billing or
  infrastructure change; the prior 0.24.1 image remains schema-compatible.

See [commands, evidence and limits](RETAIL_WATCH_FOOTER_RELEASE.md),
[factory performance](factory-runs/retail-watch-footer-20261108/factory-performance.json)
and [local AI record](factory-runs/retail-watch-footer-20261108/local-ai.json).
This documentation-only sign-off does not redeploy or relabel observed runtimes.


## 0.25.0 public meal planner

The public /meals page has two menus, 44 illustrated recipes, a grocery checklist and local PDF generation. The planner uses browser storage only. The existing authenticated API and billing checks are unchanged.

Before promotion, local Chromium exercised recipe replacement, checklist persistence, printable output and downloads. The 44 card texts were checked in both print and PDF outputs. Both preset lists matched the source quantities. The first build without isolation lacked setuptools. The isolated build and package check passed. PR 57 initially reported a factory dependency audit failure. The follow-up updates the affected JavaScript and Python dependencies without changing deployment targets. See PR 57 for final checks.

### 0.25.0 deployment verification, 2026-12-29 UTC

Candidate `d9f981d59f73c5fd146ee2a6f7a431a6c9353e64`, tree `2ecf365cb5b7abd509d9fd1f46410225f967f515`. GitHub reported zero changed files between this candidate and the production merge.

- Passed [application checks](https://github.com/lupu-spec/Landwolf/actions/runs/52629964999), including browser, PostgreSQL and restore, build and security. [Factory](https://github.com/lupu-spec/Landwolf/actions/runs/52629965086) and [legacy](https://github.com/lupu-spec/Landwolf/actions/runs/52629964990) passed.
- Local release checks passed npm ci, uv lock --check, uv sync --frozen --dev, ruff format --check and ruff check on landwolf tests scripts, npm run format:check, npm run lint, mypy landwolf, npm run typecheck, npm run test:unit (28), npm run build, pytest -q tests/test_public_pages.py (25), python -m build, python scripts/check_package.py, bandit -r landwolf, npm run secrets and git diff --cached --check. Initial npm audit and pip-audit findings were resolved by dependency updates. npm audit --audit-level=moderate and pip-audit --local --skip-editable passed on the updated packages.
- HTTPS checks on staging and production confirmed exact commit and environment from /api/version, healthy /api/health, expected payment modes and working home pages. Compared /meals, its scripts, CSS, PDF library and sample images against the release files. Direct Chromium networking failed in the execution environment. Mobile Chromium used HTTPS resources fetched through curl. Changing breakfast added baking powder, a checkmark survived reload and both shopping list and pancake card downloaded as PDFs. Physical devices and printers were not tested.
