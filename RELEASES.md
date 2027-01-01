# LandWolf release log

## v0.32.1 — Studio entry from the workspace chooser

[PR #74](https://github.com/lupu-spec/Landwolf/pull/74) uses the existing
Studio entry at `/?open=studio` for the chooser introduced in
[PR #73](https://github.com/lupu-spec/Landwolf/pull/73). Owners still enter
Studio in one click. An expired session opens the correct sign-in form.
The landing page has direct, valid public links. The server continues to
restrict Studio to the owner. No session, billing or schema changes.

- Staging `676c862aaa9fd1d7acd15a3c6167906207161a85` went live at 2027-01-01 21:08:50 UTC in Render deployment `dep-dcs1b7flot8c738ln0h0`.
- Production `d6454d4d4c7b03a56d0bf131d77a8e7c89447f91` went live at 2027-01-01 21:11:46 UTC in Render deployment `dep-dcs1clu8bjmc739lev0g`.

Both services run the [checked source](https://github.com/lupu-spec/Landwolf/actions/runs/53194287620)
with tree `2b61171fe94e49bd16a2206854e73447e1bf55e1`. Staging passed the full public-page
audit before promotion. Both sites passed HTTPS identity, workspace link,
access and asset checks. See the [verification record](app/docs/VERIFICATION.md).

## v0.32.0 — Choose a workspace while signed in

[PR #73](https://github.com/lupu-spec/Landwolf/pull/73) lets a returning
Studio owner choose **Property Search** or **AI Studio** at
[landwolf.ai](https://landwolf.ai/). **Switch Workspace** opens the chooser
from the Property Search heading and the Studio sidebar. Studio offers a new
tab when local work is present. The existing session stays active. Guest
sign-in and accounts with only Property Search access keep their usual flow.

- Staging `5ae9a445e6aca16acffdf0257272f47271c57f61` went live at 2027-01-01 20:10:36 UTC in Render deployment `dep-dcs0fu0473hc73fl05k0`.
- Production `98f3bce48ba340e4c77491f48291a053d0d49a31` went live at 2027-01-01 20:15:33 UTC in Render deployment `dep-dcs0i87lk1mc73bg7ru0`.

The [tested candidate](https://github.com/lupu-spec/Landwolf/actions/runs/53186698044)
and both live deployments share Git tree `82e6b275502dec39daa9ceb51f47bf6d0527e3ed`.
The deployed landing page and five assets matched the release build.
Session rules, billing, dependencies and schema 18 are unchanged.
See the [Studio guide](app/docs/BRUTAL_STUDIO.md) and
[verification record](app/docs/VERIFICATION.md).

## v0.31.0 — Describe a part in Studio chat

[PR #72](https://github.com/lupu-spec/Landwolf/pull/72) adds **CAD** to
[AI Studio](https://landwolf.ai/studio). Describe a part, rotate the model
in the reply, ask for changes and download STL or editable SCAD. The browser
handles supported shapes, labels and edits locally. Broader designs can use
an already installed device model. CAD mode never sends the design to a
hosted AI or CAD provider. Schema 18, authentication and billing are unchanged.

- Staging `b7b568901e76944252e3aa197c9496852c7e082b` went live at 2027-01-01 04:22:28 UTC in Render deployment `dep-dcrijgajnfac738tefm0`.
- Production `e603613a142eeeead9b0cfe7cbb74eee2da73813` went live at 2027-01-01 04:24:28 UTC in Render deployment `dep-dcrikgks728c73cqkgi0`.

The [checked candidate](https://github.com/lupu-spec/Landwolf/actions/runs/53083280032)
and both deployments share Git tree `e70d55c6a73d4483b0393daeb1d55cd3b3e851aa`.
Both sites passed version, health, access, asset and sign-in checks.
See [how to use CAD](app/docs/LOCAL_CAD.md) and the
[verification record and example exports](app/docs/VERIFICATION.md).

## v0.30.0 — Local CAD in AI Studio

[PR #71](https://github.com/lupu-spec/Landwolf/pull/71) adds **Local CAD** to
the owner sidebar in [AI Studio](https://landwolf.ai/studio). The editor
renders models and exports SCAD, STL and DXF in the browser. **Back to chat**
keeps the model and chat draft in the same tab. No external CAD or AI provider
is needed. Authentication, billing and schema 18 are unchanged.

- Staging `e16ef9b0b9e1d35ceb5553be7f8d9be9146382a2` went live at 2027-01-01 01:59:50 UTC in Render deployment `dep-dcrggkt9el5s73947070`.
- Production `28194774864ee9d7dde74e1094e13ae96193faeb` went live at 2027-01-01 02:02:24 UTC in Render deployment `dep-dcrghiss728c73cidk90`.

The [checked candidate](https://github.com/lupu-spec/Landwolf/actions/runs/53067644803)
and both live deployments share Git tree `4d9659bcd43f651c2c181d4e5f20a6c009c9556e`.
Both sites passed exact version, HTTPS health, private route protection,
asset comparison and signed-out Studio checks. See [instructions](app/docs/LOCAL_CAD.md)
and the [verification record](app/docs/VERIFICATION.md).

### Earlier service update observed before promotion

Render also recorded a v0.29.1 production service update at 2026-12-31 22:53:26 UTC,
deployment `dep-dcrdpfu8bjmc739cvpn0`, commit `0e1a4dc65c7e5a3a2cc50a12fd0e4159b68d95ae`.
The HTTPS version and health checks confirmed that runtime before this rollout.
The original v0.29.1 release entry follows unchanged.

## v0.29.1 — AI Studio panes and browser control

[PR #63](https://github.com/lupu-spec/Landwolf/pull/63) lets the L91 owner
dock Files or Browser beside chat and pop each out into its own window.
The optional [Chrome and Edge helper](https://landwolf.ai/assets/landwolf-browser.zip)
connects one tab for reviewed page sharing and approved actions. The owner can
send an updated view to the model for one further reply. Safari can use manual
sharing. Its [extension source](https://landwolf.ai/assets/landwolf-safari-source.zip)
requires packaging on a Mac. Studio also announces the size of each attached file.

- Staging `d5456c7249ba42c7be0e978d0836cac797b88ee5` went live at 2026-12-31 06:20:15 UTC in Render deployment `dep-dcqv7o7b9u1s73bc0amg`.
- Production `e14d664a6dcaa3edae326a11ccc1c3ce6eab9aae` went live at 2026-12-31 06:22:04 UTC in Render deployment `dep-dcqv8krrjlhs739kka3g`.

See the [setup guide](app/docs/BRUTAL_STUDIO.md) and
[release verification](app/docs/VERIFICATION.md).

## v0.29.0 — AI Studio search and documents

[PR #62](https://github.com/lupu-spec/Landwolf/pull/62) adds one-message web
and news searches in [AI Studio](https://landwolf.ai/studio). The owner can
review search terms, open numbered sources and keep links with handoffs.
Wolf-themed progress messages appear until the reply begins. The Documents menu
opens local file previews, a Markdown editor and temporary drafts. Replies
can be exported as Word, text, Markdown or print-ready documents. Tables
support Excel and CSV downloads. L91 owner checks and billing are unchanged.

- Staging `7c69d36e4354799428d5f8f1f84fb740b915c3c8` went live at 2026-12-31 04:58:25 UTC in Render deployment `dep-dcqu1cajnfac738m6fs0`.
- Production `4cd28326ed38efda1b86f1f0fe05fdfa20ee1337` went live at 2026-12-31 05:02:41 UTC in Render deployment `dep-dcqu34o8v5cc73adjm6g`.

See [Studio instructions](app/docs/BRUTAL_STUDIO.md) and
[release checks](app/docs/VERIFICATION.md).

## v0.28.0 — LandWolf Property Search

[PR #61](https://github.com/lupu-spec/Landwolf/pull/61) brings AI Studio’s
graphite header, white LandWolf wordmark, blue contours and controls into
[Property Search](https://landwolf.ai/). The Data source selector now sits
with the search filters. On phones it has its own row above Search. Auto,
Light and Dark settings still apply. Photo colors, maps, source warnings,
print reports, access rules and billing retain their existing behavior.

- Staging `f960ac8aa28efc0f40496b01206307dda4c4b5cb` went live at 2026-12-31 03:44:08 UTC in Render deployment `dep-dcqsugn40ujc73c15pog`.
- Production `d61309b257c728de40ccf73750a2139694eb84e6` went live at 2026-12-31 03:46:39 UTC in Render deployment `dep-dcqsvk0473hc73c4ncog`.

See [browser, package and deployment checks](app/docs/VERIFICATION.md).

## v0.27.0 — LandWolf workspace sign-in

[PR #60](https://github.com/lupu-spec/Landwolf/pull/60) adds a workspace
choice to [LandWolf sign-in](https://landwolf.ai/). The original wordmark,
blue terrain and dark form match the AI Studio home. Property Search is the
default and supports registration. Choosing AI Studio or following the
[Studio link](https://landwolf.ai/studio) uses the same login and existing L91
owner checks. Customers can continue to Property Search or sign out if they
choose Studio. No changes to account permissions, billing or data storage.

- Staging `6b5260b1c4c97041f2dfab132aa8a4f4b5d319d5` went live at 2026-12-30 11:32:04 UTC in Render deployment `dep-dcqemlpksfps738uqlg0`.
- Production `47f915bbd958065cf83c837d4bb73842c5e30469` went live at 2026-12-30 11:33:53 UTC in Render deployment `dep-dcqenqijnfac73f9netg`.

See [browser, package and deployment checks](app/docs/VERIFICATION.md).

## v0.26.1 — LandWolf AI Studio branding

[PR #59](https://github.com/lupu-spec/Landwolf/pull/59) replaces the generic
illustration on the [Studio home](https://landwolf.ai/studio) with the original
LandWolf logo. The page title, accessible name and L91 CRM link now say LandWolf
AI Studio. The API connection, model routes, permissions and billing are unchanged.

- Staging `7b6ad957a93964f965b4d65ac0ffc562bb32e28d` went live at 2026-12-30 04:32:17 UTC in Render deployment `dep-dcq8hu88v5cc738chseg`.
- Production `e911f23eb099dd438a98ed1d2fee1e421a1f248f` went live at 2026-12-30 04:33:47 UTC in Render deployment `dep-dcq8irrl550s73ausgg0`.

See [browser, package and deployment checks](app/docs/VERIFICATION.md).

## v0.26.0 — L91 Brutal AI Studio

[PR #58](https://github.com/lupu-spec/Landwolf/pull/58) added the owner-only
[Studio](https://landwolf.ai/studio), XField model discovery and chat, image
and video requests, plus reviewed handoffs for Codex and ChatGPT. No new domain
or changes to customer permissions, infrastructure, billing or schema.

- Staging `940fa22815f7a87258e7b8a8e8120a20abab578d` went live at 2026-12-30 02:49:19 UTC in Render deployment `dep-dcq71t3l550s73apcve0`.
- Production `fda80baad42ae1db2c46a0a5fd2d2f5219988003` went live at 2026-12-30 02:51:30 UTC in Render deployment `dep-dcq72ro473hc73a3ea8g`.
- Both passed exact version and health, signed-out browser, private route
  denial and frontend asset checks. Paid inference was not run. See the
  [guide](app/docs/BRUTAL_STUDIO.md) and [verification](app/docs/VERIFICATION.md).

## v0.25.0 — Public meal planner

[PR 57](https://github.com/lupu-spec/Landwolf/pull/57) added [meal planning](https://landwolf.ai/meals), 44 illustrated recipes, printable cards and a shopping list. Browser storage keeps selections on the device. No database or access changes to existing routes.

- Staging `7ba73face9136b4ce95d09bacc4a139e2db2b019` went live at 2026-12-29 22:46:48 UTC in Render deployment `dep-dcq3fvbl550s73acsjrg`.
- Production `ca43b9e3fa7e33e77fcb79b8c7fbbd26a65f7ad8` went live at 2026-12-29 23:17:11 UTC in Render deployment `dep-dcq3ueh42hec73ae2hfg`.
- Both environments passed version, health, public page, meal replacement, checklist persistence and PDF checks. See [verification](app/docs/VERIFICATION.md).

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

See [commands, evidence and limits](app/docs/RETAIL_WATCH_FOOTER_RELEASE.md),
[factory performance](app/docs/factory-runs/retail-watch-footer-20261108/factory-performance.json)
and [local AI record](app/docs/factory-runs/retail-watch-footer-20261108/local-ai.json).
This documentation-only sign-off does not redeploy or relabel observed runtimes.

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

## v0.22.1 — delivery-status correction candidate (not deployed)

The owner’s persisted DELIVERED/CLOSED decision replaces AWAITING REVIEW in customer
factory progress, while preserving account scope and keeping private results hidden.
This follows the staged v0.22.0 candidate. Final gates and promotion remain pending.

## v0.22.0 — guest request workflow candidate (not deployed)

Owner preparation connects guest inquiries to service work without granting account access.
Explicit verified-account linkage retains stable customer/work identities. Software work
uses the existing approval and idempotent dispatch boundaries; owners see live run updates,
and signed-in customers see allowlisted progress without private code or runner details.
The intake form requires an explicit service selection. Schema 17 permits accountless
customer entities and adds verified guest access records. Follow docs/PDCA_RELEASE.md.
Release gates and hosted acceptance are pending; no production promotion is claimed.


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

## v0.21.0 — customer-to-factory connection candidate

Owner-approved Software requests can be sent from CRM to the existing paired local
runner with durable, idempotent dispatch and private results. Schema 16 adds one
dispatch table. Cloudflare migration 0005 adds a scoped server connection and job
mapping; existing local sandbox and machine credentials are unchanged. Candidate
only; production remains v0.20.0 until an observed deployment is recorded below.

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

## v0.20.0 — private customer workspace candidate (not deployed)

[PR #50](https://github.com/lupu-spec/Landwolf/pull/50) builds on PR #49 with
signed-in, customer-scoped project tracking and updates; owner-reviewed Software
factory briefs; and customer/service/project cash dimensions with separate receipt
and cost streams. Schema 15 is additive and retains earlier requests and ledger
records without granting access through email matches. The customer frontend uses
the approved lupu-spec wolf mark and metallic space-grey theme.

**Status: source candidate, not deployed.** Existing Render production and staging
services/databases and the Cloudflare L91 runner are unchanged. See
`app/docs/CUSTOMER_WORKSPACE.md` for the model and `app/docs/VERIFICATION.md` for
verification and release requirements. This entry is not a deployment event.

## v0.19.0 — LupuSpec portal candidate (not deployed)

Feature branch for owner review: adds a separate LupuSpec concept-intake
customer portal with Studio, Software, Fabrication and Supply; project-scoped
CRM intake and owner request status review; LupuSpec-specific owner cash ledger;
shared consolidated L91/ LandWolf finance view. Additive schema 14 migration
and preserved LandWolf subscription/billing boundary. Automated job dispatch,
external suppliers and customer payment capture are intentionally not enabled.
**Status: not deployed or release-verified.** No Render service/database change,
production acceptance or deploy event is claimed by this entry.
See app/docs/LUPUSPEC_PORTAL.md for scope and limitations.


## v0.18.1 — production acceptance complete

**Live in production and staging; final acceptance passed.** Production hosted
run [41211814103](https://github.com/lupu-spec/Landwolf/actions/runs/41211814103)
passed exact v0.18.1/6eba75a identity, health/live billing configuration,
customer/privacy/CSRF/paywall journeys, persistent browser sessions/logout and
public responsive checks. Live smoke 41211814059 passed. Post-deploy logs had no
runtime warning, error, source-refresh failure or quarantine event in the observed
window. External database inspection remains intentionally blocked; stored source
timestamps and quarantine rows were not independently queried or modified.
No additional runtime deploy followed the documentation commits. Details and
immutable deployment IDs are in the rollout entries below.

## v0.18.1 — production deployment event, October 31, 2026

**Production deployment observed; final hosted acceptance pending.**
[PR #48](https://github.com/lupu-spec/Landwolf/pull/48) repairs IRS jurisdiction
handling and MnDOT sale-layout parsing, guards research-goal loading and updates
audited dependencies. The complete production source tree equals the candidate
and staging-tested tree `5dbea6838c4846a03692ea2c4c1dc61dfdc1cf04`.

- Required candidate gates: application 41208443024 and archived 41208442977 passed.
- Staging acceptance 41211329329 passed exact identity, customer/privacy/CSRF,
  mapped inventory, research, persistent sessions, Chromium/WebKit journeys and
  public-page responsiveness. Staging live smoke 41211329279 passed.
- Production runtime `6eba75a029f0eaac91958887fb69d69c976a94a7`, Render
  `dep-dbivu7p42hec73blijog`, live 2026-10-31 14:47:00 UTC.
- Existing services/databases, live billing, accounts, entitlements, pilot access,
  source allowlists, last-good snapshots and quarantine controls were preserved.
  No credentials or network permissions were changed. Final production hosted
  acceptance is requested by this documentation-only record; it is not a redeploy.

## v0.18.1 — source layout repairs, staging deployment event

**Live in isolated staging; production promotion pending.** Candidate
`c88f5db3c9b59bbcf3216945d33b3136dd18ceae` passed application run
[41208443024](https://github.com/lupu-spec/Landwolf/actions/runs/41208443024):
27 frontend, 683 API/backend, 142 full browser tests, focused browser journeys,
PostgreSQL/exact backup and restore, header visual comparison, packaging and all
security gates. Archived run 41208442977 passed separately. A fresh disposable
source sync retrieved all eight listing feeds (111 records).

- Staging runtime `a82eb0b31c8adf63156b4043fbd7df13fbff49d2` uses the exact tested
  source tree; Render `dep-dbivr9ks728c738f302g` became live 2026-10-31 14:40:48 UTC.
- Changes: IRS reviewed jurisdiction filtering, MnDOT paragraph layout support,
  guarded research-goal loading, and audited/pinned dependency security updates.
- Existing service/database, manual deployments, billing and account policy,
  source allowlists, snapshots and quarantine protections are unchanged.
- Hosted staging acceptance remains pending. Production remains v0.18.0.

This is the deployment ledger. A branch head is not proof of a live deployment.
Check each site's `/api/version` for the running version and immutable commit.

## v0.18.0 — header CSS consolidation live; hosted acceptance complete

**Live in staging and production.** [PR #40](https://github.com/lupu-spec/Landwolf/pull/40)
reduces `.site-header` from seven rules to three and removes superseded navigation
styles: 31 fewer CSS lines. Approved silver/glass, Light/Dark/Auto, mobile navigation,
keyboard/accessibility, print and account/billing/CRM behavior are retained. The
v0.17 publisher searches remain available; publisher imports stay disabled pending
agreements. No dependency upgrade, migration, account reset or paid resource change.

- [Source gates 39186749900](https://github.com/lupu-spec/Landwolf/actions/runs/39186749900)
  passed 27 frontend, 679 API and all 142 browser cases, PostgreSQL/exact 36-table
  restore, package and security checks; separate legacy tests passed 53. The
  reconciled runtime also passed [gates 39188135828](https://github.com/lupu-spec/Landwolf/actions/runs/39188135828).
  Both engines matched every computed header property and all 62 paired screenshots
  exactly across responsive, appearance, role, print and zoom cases.
- Staging runtime `e12d187b456b90da1936d129f5ff7e62267db0ec`, Render
  `dep-dbanseajnfac738eu9h0`, live 2026-10-19 02:20:46 UTC.
  [Hosted acceptance 39189767343](https://github.com/lupu-spec/Landwolf/actions/runs/39189767343)
  passed both CSS hashes, Auto/device, responsive header/dock/customer/source,
  privacy/session/research checks and all 48 public browser samples.
- Production runtime `7e8aaa71e3fb60948657622273c11dc135aad53c`, Render
  `dep-dbao0mmq1p3s73cdvjqg`, live 2026-10-19 02:29:35 UTC. Its complete Git tree
  equals staged e12d187. [Hosted acceptance 39190339428](https://github.com/lupu-spec/Landwolf/actions/runs/39190339428)
  passed exact identity/health/live billing mode, both CSS hashes, Auto/device,
  customer/paywall/privacy/session checks and all 48 public browser samples.
  Maximum sampled load was 853 ms; supported Chromium CLS at most 0.001112
  (WebKit unsupported). These are lab samples, not universal field guarantees.
- Both existing services/databases and manual deploy settings remain intact.
  Documentation heads do not relabel runtime. See
  [scope and retained failures](app/docs/HEADER_CSS_REFACTOR.md) and
  [complete verification](app/docs/VERIFICATION.md).

## v0.18.0 — production CSS consolidation deployment event

**Staging acceptance passed; production deployment observed, acceptance pending.**
[PR #40](https://github.com/lupu-spec/Landwolf/pull/40) consolidates the header from
seven rules to three and removes superseded navigation declarations (31 fewer CSS
lines). Approved silver/glass, Light/Dark/Auto, mobile/keyboard, print and existing
source/account/billing/CRM behavior are retained. No migration or account reset.

- [Source gates 39186749900](https://github.com/lupu-spec/Landwolf/actions/runs/39186749900)
  passed 27 frontend, 679 API and all 142 browser cases, exact header comparisons,
  PostgreSQL/36-table restore, package and security checks; separate legacy tests
  passed 53. All 62 paired images matched exactly; no mask/tolerance was added.
- Staging runtime `e12d187b456b90da1936d129f5ff7e62267db0ec`, Render
  `dep-dbanseajnfac738eu9h0`, live 2026-10-19 02:20:46 UTC.
  [Hosted acceptance 39189767343](https://github.com/lupu-spec/Landwolf/actions/runs/39189767343)
  passed both CSS hashes, Auto/device changes, phone/desktop customer/header/dock,
  source/privacy/session/research checks and 48 public browser samples. Maximum
  sampled load was 401 ms; supported Chromium CLS at most 0.001112 (WebKit unsupported).
- Production runtime `7e8aaa71e3fb60948657622273c11dc135aad53c`, Render
  `dep-dbao0mmq1p3s73cdvjqg`, live 2026-10-19 02:29:35 UTC. Native Git tree lookup
  proves its complete tree equals the staging-tested runtime tree. Independent
  production hosted verification remains pending.
- Manual deployments, existing services/databases and v0.17 publisher-import guards
  remain intact. Documentation heads are not runtime. See
  [scope/history](app/docs/HEADER_CSS_REFACTOR.md) and [verification](app/docs/VERIFICATION.md).

## v0.18.0 — bounded header CSS consolidation, staging event

**Staging deployment observed; hosted acceptance pending.** Production remains
v0.17.0. [PR #40](https://github.com/lupu-spec/Landwolf/pull/40) reduces shared
header rules from seven to three and removes superseded navigation declarations:
31 fewer CSS lines, retaining approved silver/glass, Light/Dark/Auto, responsive,
keyboard and print behavior. Source searches, accounts, billing and CRM are unchanged.

- [Application gates 39186749900](https://github.com/lupu-spec/Landwolf/actions/runs/39186749900)
  passed 27 frontend, 679 backend/API and all 142 full browser cases; focused
  mobile/theme/source/public checks, PostgreSQL/exact 36-table restore, package
  and security scans. Separate archived regressions passed 53 cases.
- Both engines passed every computed header property/pseudo-element/rectangle
  comparison across 17 widths, guest/owner, appearance modes, print, large text and
  short viewports. All 62 retained screenshot pairs matched byte-for-byte and
  representative images were reviewed. No mask, tolerance or assertion removal.
- Tested source `627e0e08585de56380e9b254d839fb132f7fda6d`; reconciled staging
  runtime `e12d187b456b90da1936d129f5ff7e62267db0ec` has identical application,
  test/build/dependency files and application CI. Only observed v0.17 ledger and
  hosted-check routing documentation were reconciled before deployment.
- Staging Render `dep-dbanseajnfac738eu9h0`, live 2026-10-19 02:20:46 UTC.
  Exact HTTPS version/commit and healthy database/payments-disabled state were
  observed. Existing service/database and manual deploy settings were retained.
- See [bounded scope and retained failures](app/docs/HEADER_CSS_REFACTOR.md)
  and [verification](app/docs/VERIFICATION.md). No production v0.18 deployment is claimed.

## v0.17.0 — publisher searches live; hosted acceptance complete

**Live in staging and production.** [PR #42](https://github.com/lupu-spec/Landwolf/pull/42)
adds state-linked publisher searches for 50 Craigslist states (412 regional markets),
Zillow Texas and Compass Texas. Automatic imports remain disabled pending scoped
provider agreements. Apply price/acreage filters on publisher sites; these links
are not imported inventory. All eight existing government feeds remain enabled.
No paid resource, account reset, schema migration or billing/CRM change was made.

- Required source [gates 39182934783](https://github.com/lupu-spec/Landwolf/actions/runs/39182934783)
  passed 27 frontend, 679 backend/API and all 140 browser cases, PostgreSQL/exact
  36-table restore, package and security scans; separate legacy tests passed 53.
  Fresh disposable live sync passed all eight feeds (282 records) after USDA recovered.
- Staging runtime `61febfe5a02b398db4dbae4922936283aa869378`, Render
  `dep-dbanchk9v7es7396s5rg`, live 2026-10-19 01:46:54 UTC.
  [Hosted acceptance 39187139290](https://github.com/lupu-spec/Landwolf/actions/runs/39187139290)
  passed customer/privacy/source/session/research checks and 48 public browser samples.
- Production runtime `b5fa49aa57cd7461ea753833dd82cc81517e4ef9`, Render
  `dep-dbangsks728c738rn9f0`, live 2026-10-19 01:55:51 UTC; its complete tree equals
  the staging-tested tree. [Hosted acceptance 39187665620](https://github.com/lupu-spec/Landwolf/actions/runs/39187665620)
  passed exact identity/health/live billing mode, four customer/paywall/privacy
  journeys, persistent sign-in/logout and 48 public browser samples. Maximum load
  was 912 ms; supported Chromium CLS was at most 0.001014 (WebKit unsupported).
  These are lab samples, not universal field guarantees.
- Manual deploy settings and both existing databases/services were retained.
  Documentation heads do not relabel runtime. The header CSS follow-up remains
  separate and is not deployed. See [source scope](app/docs/COMMERCIAL_SOURCES.md)
  and [verification](app/docs/VERIFICATION.md).

## v0.17.0 — publisher searches, production deployment event

**Staging acceptance passed; production deployment observed, acceptance pending.**
[PR #42](https://github.com/lupu-spec/Landwolf/pull/42) links all 50 Craigslist
states (412 regional markets), Zillow Texas and Compass Texas to main-screen
state/category/source choices. Publisher imports remain disabled pending scoped
agreements; numeric filters apply separately on publisher sites. Eight existing
government feeds remain enabled. No paid resources, schema migration, account reset
or billing/CRM policy change.

- Required source gates passed in [39182934783](https://github.com/lupu-spec/Landwolf/actions/runs/39182934783):
  27 frontend, 679 API and all 140 browser cases, PostgreSQL/exact restore, package
  and security checks; separate archived regressions passed 53 cases.
- Staging `61febfe5a02b398db4dbae4922936283aa869378`, Render
  `dep-dbanchk9v7es7396s5rg`, live 2026-10-19 01:46:54 UTC.
  [Hosted acceptance 39187139290](https://github.com/lupu-spec/Landwolf/actions/runs/39187139290)
  passed four customer journeys, linked source/state controls, owner/privacy/CSRF,
  research, persistent sessions and all 48 public browser samples. Maximum sampled
  load was 639 ms; maximum supported Chromium CLS was 0.001112 (WebKit unsupported).
- Production `b5fa49aa57cd7461ea753833dd82cc81517e4ef9`, Render
  `dep-dbangsks728c738rn9f0`, live 2026-10-19 01:55:51 UTC. Native Git tree lookup
  proves its complete tree equals the staging-tested source tree. Production
  hosted verification remains pending; a pushed documentation head is not runtime.
- The CSS refactor remains separate; no v0.18 deployment is claimed. See
  [scope](app/docs/COMMERCIAL_SOURCES.md) and [verification](app/docs/VERIFICATION.md).

## v0.17.0 — publisher search links, staging event (October 19, 2026)

**Staging deployment observed; hosted acceptance pending.** Production remains
v0.16.0. [PR #42](https://github.com/lupu-spec/Landwolf/pull/42) connects main-screen
state/category/source choices to Zillow and Compass Texas searches and all 50
Craigslist states (412 reviewed regional markets). Numeric filters must be applied
on publisher sites. Automated imports from these publishers remain disabled pending
scoped provider agreements. The original eight government feeds remain enabled.
No Apify, paid service, schema migration, account reset or billing/CRM change.

- Source commit `61febfe5a02b398db4dbae4922936283aa869378` passed
  [application gates 39182934783](https://github.com/lupu-spec/Landwolf/actions/runs/39182934783):
  27 frontend, 679 backend/API, eight focused source/browser and all 140 full
  browser cases; PostgreSQL/exact 36-table restore, build/package and security.
  Separate archived regressions passed 53 cases.
- A fresh disposable CLI sync exited 0: all eight original feeds ready, 282 records,
  zero publisher imports enabled. Earlier USDA HTTP502/timeout failures were
  retained; upstream recovery was verified before staging.
- Staging runtime: `61febfe5a02b398db4dbae4922936283aa869378`, Render
  `dep-dbanchk9v7es7396s5rg`, live 2026-10-19 01:46:54 UTC. The existing default
  workspace, service, isolated database and manual deployment setting were retained.
- Exact HTTPS version/commit and healthy database/billing-disabled state were observed.
- The CSS-only follow-up remains separate and is not part of this deployment.
  See [source scope](app/docs/COMMERCIAL_SOURCES.md) and
  [verification](app/docs/VERIFICATION.md).

## v0.16.0 — public SEO and stable initial HTML

**Live in staging and production.** [PR #41](https://github.com/lupu-spec/Landwolf/pull/41)
adds server-rendered public land research, FAQ and company pages; production sitemap
and crawl policy; canonical/description/H1 metadata; breadcrumbs and FAQ schema;
connected public navigation; direct relative 308 slash redirects; and WebP delivery.
The public trial disclosure renders from the existing availability computation in
the initial home response. Approved application appearance, Light/Dark/Auto,
keyboard/accessibility behavior, authentication, billing policy and private data
boundaries are retained. Source schema remains 13; no hosted database migration/reset,
configuration change, customer-data export or restore was performed.

- Source [application gates 39160300781](https://github.com/lupu-spec/Landwolf/actions/runs/39160300781)
  passed 26 frontend, 592 backend/API and all 132 full browser cases, focused
  public/theme/source/mobile checks, PostgreSQL/36-table exact restore, package
  and security scans. Separate archived regressions passed 53 cases.
- Staging: `bb7891856f5e48b683664c88ae73a9f33c6d2ae7`, Render
  `dep-dbaicn49v7es738kpiag`, live 2026-10-18 20:05:56 UTC. Hosted
  [acceptance 39162087913](https://github.com/lupu-spec/Landwolf/actions/runs/39162087913)
  passed customer/session/privacy checks and all 48 public browser samples;
  maximum load 977 ms, Chromium CLS 0 (WebKit CLS unsupported).
- Production: `168eb749ae4a2396b98b7b1e48a9862fc915ebb3`, Render `dep-dbaij9dg1s2s73c896l0`,
  live 2026-10-18 20:19:46 UTC. Native Git lookup proves its complete source tree equals
  the staging-tested tree. [Independent observation 39163023226](https://github.com/lupu-spec/Landwolf/actions/runs/39163023226)
  confirmed exact version/commit, healthy database and expected billing mode;
  anonymous home samples were 1367.2 ms / CLS 0 (phone) and 970.6 ms /
  CLS 0.001014 (desktop). These are lab samples, not universal field guarantees.
- Production hosted acceptance and observed details are recorded in
  [verification](app/docs/VERIFICATION.md). See [public SEO scope](app/docs/PUBLIC_SEO.md).
  Search Console submission is unconfirmed after a sign-in timeout, author bio
  text is pending, and no earned backlinks or top-ranking guarantee is claimed.

## v0.16.0 — staging public SEO event (October 18, 2026)

**Staging deployment observed; hosted acceptance pending.** Production remains
v0.15.0 at this staging event. [PR #41](https://github.com/lupu-spec/Landwolf/pull/41)
adds public server-rendered research information, sitemap/robots policy, canonical
metadata, breadcrumbs/FAQ schema, direct relative slash redirects and WebP delivery.
The initial home disclosure uses the existing public availability computation;
authentication, trial consent, billing, accounts, CRM and schema 13 are retained.

- Required source gates passed in [application run 39160300781](https://github.com/lupu-spec/Landwolf/actions/runs/39160300781):
  26 frontend, 592 backend/API and 132 full browser cases, six focused public,
  eight appearance, four source-list and 18 mobile cases; PostgreSQL/exact restore,
  package and security checks. Archived regressions passed separately (53 cases).
- Staging: `bb7891856f5e48b683664c88ae73a9f33c6d2ae7`, Render `dep-dbaicn49v7es738kpiag`,
  live 2026-10-18 20:05:56 UTC. `/api/version` and `/api/health` returned the exact version,
  environment, commit and healthy database/billing-disabled state.
- Existing default Render workspace and isolated service/database retained;
  automatic deploys remain off. No hosted database migration, export or restore was run.
- See [public SEO scope](app/docs/PUBLIC_SEO.md) and [verification](app/docs/VERIFICATION.md).
  Search Console submission, a factual personal bio and earned backlinks remain outstanding;
  no indexing, ranking or universal field-speed guarantee is made.

## v0.15.0 — complete silver/glass appearance and light/dark modes

**Live in staging and production; hosted acceptance complete.**
[PR #39](https://github.com/lupu-spec/Landwolf/pull/39) applies shared silver/glass
surfaces, rounded outlines, inset fields and readable text throughout the app.
Appearance offers Auto, Light and Dark, with browser persistence, first-paint
initialization and live device/cross-tab updates. Mobile fonts, keyboard controls,
zoom, branding, source-age rules and existing business behavior are preserved.
See [Appearance](app/docs/APPEARANCE.md).

- [Required CI](https://github.com/lupu-spec/Landwolf/actions/runs/38963112491)
  passed 26 frontend, 572 backend/API, 126 full browser, 8 appearance, 4 source-list
  and 18 mobile/dock/chat cases, PostgreSQL/36-table exact restore, package and
  security gates. Separate archived regression CI passed 53 tests.
- Staging: `29d4d465498feb60972c26b6f570aed5dce40105`, Render
  `dep-db98ukmq1p3s739krerg`, live 2026-10-16 20:56:57 UTC.
- Production: `55a35648140ffb3d3dead8c2e09a54d55dfc0e63`, Render
  `dep-db990vrbc2fs73eqpo2g`, live 2026-10-16 21:02:02 UTC.
- Native Git-object lookup proved both runtime source trees are exactly
  `770b1ae8c75c7488d6641dc6b017558413378b0c`, the verified candidate tree.
- [Hosted staging acceptance](https://github.com/lupu-spec/Landwolf/actions/runs/38965980741)
  passed exact identity/health, deployed stylesheet hash, both appearance modes
  and persistence, four Chromium/WebKit customer/research journeys, CSRF/private
  boundaries, and actual persistent browser-profile/cache-clear/restart/logout.
- [Staging release live smoke](https://github.com/lupu-spec/Landwolf/actions/runs/38965980738)
  passed both then-current environments, HTTPS and supplied branding assets.

[Production hosted acceptance](https://github.com/lupu-spec/Landwolf/actions/runs/38966641513)
passed exact v0.15.0/55a3564 identity, health, deployed stylesheet hash, both
appearance modes and reload persistence, Chromium/WebKit phone/desktop
login/paywall/logout and actual persistent-profile/cache-clear/restart/logout.
[Final live smoke](https://github.com/lupu-spec/Landwolf/actions/runs/38966641453)
passed both current environments, HTTPS, supplied branding assets and www.
Initial source-push checks with the previous ledger are not v0.15.0 acceptance. Automatic deploys remain off; subsequent evidence/doc changes
do not redeploy the app. No database reset, billing/provider configuration change,
account grant or payment is part of this presentation release. One disposable
standard non-cohort smoke account is retained in each environment under existing
smoke filtering.
All three PDF guides and both HTML guides were updated in place with the current
appearance controls and verified release notes. Earlier screenshots remain
explicitly labeled reference illustrations. In-app help and the technical change
guide are updated too.
Physical iOS keyboard behavior, real payment conversion and email inbox delivery
are not established by these automated checks.

## v0.14.0 — graphite source diagnostics live (October 16, 2026)

**Live in staging and production; hosted acceptance complete.**
[PR #38](https://github.com/lupu-spec/Landwolf/pull/38) adds a compact expandable
source-name / health / last-updated list, exact 24/36-hour age boundaries,
graphite/silver styling and focused frontend module extractions. Source data,
accounts, schema, payment/trial runtime and research behavior are retained.

- Staging: `612b737fa28cef71ad3c16d379fb33fe03f3fa1b`, Render
  `dep-db931eeq1p3s739sq6bg`, live 2026-10-16 14:13:26 UTC.
- Production: squash merge `3679070c575591873d556bab8504c7d55b5635d7`, Render
  `dep-db935gajnfac739mv6s0`, live 2026-10-16 14:21:53 UTC.
- GitHub Git-tree verification proved both runtime source trees are exactly
  `f4fadb9a2467f0009200fffba4e45bad39509212`.
- [Candidate CI](https://github.com/lupu-spec/Landwolf/actions/runs/38911250054)
  passed 24 frontend, 572 backend/API, 4 focused source-view, 18 existing focused
  browser, 118 full browser, disposable PostgreSQL/36-table restore, build/package,
  format/lint/types and security. Separate archived CI passed 53 tests.
- [Staging acceptance](https://github.com/lupu-spec/Landwolf/actions/runs/38914439829)
  passed exact release/health, stylesheet hash and computed theme, four Chromium/
  WebKit journeys, actual research response, source-access restrictions and
  persistent sign-in/cache-clear/restart/logout. One disposable non-cohort staging
  verification account is retained under existing smoke-test categorization.
- [Live smoke](https://github.com/lupu-spec/Landwolf/actions/runs/38914439897)
  verified both then-current environment identities, HTTPS, supplied logo and
  fallback image. This ledger update triggers final checks against the new
  production identity above. Production owner controls are tested in isolated CI;
  hosted customer checks do not impersonate the owner or create a payment.

[Production acceptance](https://github.com/lupu-spec/Landwolf/actions/runs/38915826912)
passed exact v0.14.0/3679070 identity, health, deployed stylesheet hash/computed
theme, production billing/email configuration, Chromium/WebKit phone/desktop
login/paywall/logout and actual browser-profile persistence/cache-clear checks.
[Final live smoke](https://github.com/lupu-spec/Landwolf/actions/runs/38915826834)
passed both current environments, HTTPS, branding assets and www redirect.
The three current PDF guides and two HTML guides were updated in place with
verified release notes; earlier screenshots remain labeled reference illustrations.
One disposable non-cohort production smoke account is retained; no checkout,
subscription, charge, owner grant or billing configuration change was created.

Automatic deploys remain off. This ledger/verification-script update is not a
new application deployment. The existing source tree and database remain in use.
Physical iOS keyboards, real payment conversion and email inbox delivery are
outside this release's live acceptance checks. See
[full command results](app/docs/VERIFICATION.md),
[repository review](app/docs/CODE_REVIEW_2026_10_16.md) and
[AI change guide](app/docs/AI_CHANGE_GUIDE.md).

## v0.14.0 — staging rollout (October 16, 2026)

**Staging live; production promotion pending at this checkpoint.** Existing staging
service deployed `612b737fa28cef71ad3c16d379fb33fe03f3fa1b` as
`dep-db931eeq1p3s739sq6bg`, live at 2026-10-16 14:13:26 UTC.
[Candidate application gates](https://github.com/lupu-spec/Landwolf/actions/runs/38911250054)
passed 24 frontend, 572 backend/API, 4 focused source-list, 18 existing focused
browser and 118 full browser tests, disposable PostgreSQL and 36-table restore,
format/lint/types, build/package and security checks.
[Archived regressions](https://github.com/lupu-spec/Landwolf/actions/runs/38911250076)
passed separately. Hosted acceptance is triggered by this observed staging ledger
update. No production deploy, account grant, price change, database reset or
billing-runtime change is made at this checkpoint.

## v0.14.0 — graphite interface and compact source diagnostics (candidate)

Prepared October 16, 2026 from main `34649586357702f12ed0d183392faff896658476`.
Preparation record: not deployed at preparation time. Adds expandable source/health/last-updated rows, exact 24/36-hour
import-age colors, a graphite/silver appearance and focused frontend module
extractions. Preserves original source links, owner authorization, billing,
accounts, schema, research and source-refresh behavior. Includes a repository-wide
review inventory and [AI change guidance](app/docs/AI_CHANGE_GUIDE.md).

Local command results and unresolved hosted gates are in
[VERIFICATION.md](app/docs/VERIFICATION.md) and
[the review](app/docs/CODE_REVIEW_2026_10_16.md). The live environment rows below
remain unchanged until staging and production are observed at the new release.

## v0.13.1 — transparent feedback-trial signup (October 13, 2026)

**Live in staging and production; hosted acceptance complete.**
[PR #37](https://github.com/lupu-spec/Landwolf/pull/37) updates the public
signup explanation of the pre-existing self-service feedback offer: up to 90
days without an initial charge, surveys due on days 30/60/90, and a possible
$29/month subscription only after missing feedback and an emailed notice at
least seven days ahead. Feedback or online cancellation prevents conversion,
and completion of all three check-ins ends with no automatic billing. The
full terms, recorded consent, Stripe setup-mode Checkout, and existing
server-side payment guards are unchanged. No price changes, schema changes,
owner/CRM exemption changes or invited-pilot conversion changes were made.

**Verified release identity.** Staging at
`64df5f89aa01f143c397f74d218006bc32f2bf52` deployed as
`dep-db7057om7kps73bjcun0`, live October 13 at 10:07:35 UTC.
Production merged PR #37 at
`7f240b33d868d44cf717d35458e18d50fd1cff99`, deployed as
`dep-db70bhrrjlhs739go14g`, live at 10:21:02 UTC.
GitHub comparison verified **zero changed files** between the staged and
merged production source trees. Both hosted `/api/version` responses matched
these exact commits and v0.13.1; both `/api/health` checks returned OK.
Staging remained payments-disabled; production confirmed payments,
mail delivery and feedback-trial enrollment enabled. The deployed
production homepage and `/trial-terms` were checked for the promised
feedback dates, notice, pricing, cancellation and no automatic billing;
`www.landwolf.ai` redirected to the apex.

**Verification Passed:** application gates
[run 38380735522](https://github.com/lupu-spec/Landwolf/actions/runs/38380735522)
reported 572 backend/API, 18 focused browser, and 114 full browser passes,
with formatting, lint, types, disposable PostgreSQL integration and
backup/restore, build, package, security and diff checks all successful.
Archived legacy [run 38380735540](https://github.com/lupu-spec/Landwolf/actions/runs/38380735540)
passed 53 tests. Read-only live Stripe checks found active $29/month and
$299/year prices unchanged, and the same one expired verification
subscription before and after promotion; no real checkout, subscription or
payment was created during this release.

**Limits:** no authenticated production purchase, real-card conversion,
physical mobile keyboard or email-delivery-to-inbox test was performed.
Production database before/after row digests were not accessible through the
external Render API because the database's IP allowlist is empty. Its
network restrictions were preserved; this release has no database-schema
or billing-runtime code changes. Render automatic deploys remain disabled.
This subsequent release-ledger entry is documentation only and does not
trigger another application deployment.

## Repository maintenance — October 11, 2026; no changed runtime deployed

Production source is now `main` / `app/`; isolated staging source is `staging` /
`app/`. The production service and Blueprint display names are `landwolf-production`.
Retired code/configuration is under `archive/legacy/`, and dated recovery branches
preserve every original branch tip. Active package names and build/workflow paths
use LandWolf production naming. The consolidated staging configuration retains its
existing paid database plan and storage. Automatic deployments are off and both
Blueprints are paused; generated sync proposals remain unapplied.

Both images remain v0.13.0 at the immutable commits and deployment IDs below.
Staging's existing build was restarted to recover its stalled free-instance wake-up;
no new application source was deployed. Exact HTTPS identity/health/assets checks
passed afterward. Existing customer accounts, billing and CRM were not edited by
repository cleanup. The command results, archives, configuration comparison and
verification limitations are recorded in [the cleanup report](app/docs/REPOSITORY_CLEANUP.md).

## v0.13.0 — private owner finances, live; hosted acceptance complete

Adds owner-only subscription collections, Stripe cash/fee reporting, business expense
records and confirmed Amex CSV imports, accessible graphs, three-month editable
scenarios and an evidence-linked growth playbook. Schema 13 is additive. Existing
accounts, billing, CRM, research and accepted trial terms are preserved. No bank
connection or guessed vendor cost is presented as verified. Candidate runtime
`69872762ddd7690f44663e326e0c7238def18f38` passed
571 backend, 20 frontend, 114 browser, 53 legacy, PostgreSQL/36-table restore,
build/package/security and static gates. Final head also passed all gates; all six
focused staging research journeys and standard exact staged/production checks
passed. PR #36 merged as `3977a9aeced1dde09fb6d165726535b4ebc5aab1`, whose
complete tree equals staging `3a755fd3e1c65a82e1836c67d1cabca12a49f2f3`.
Authenticated internal checks matched 25 customer-table digests and verified live
finance generation/GET-only Stripe reads. Schema 13 adds four tables; public-source
tables refreshed normally. All six focused production research journeys passed in
`38097925640` attempt 2 after explicit approval of one disposable one-hour test grant.
The grant was revoked within two minutes and its sessions invalidated; zero active
grants/sessions/Stripe customers were confirmed. All 25 original customer-table
digests still matched after the test additions were excluded. The initial approval
rejection and timeout are retained in the guide. Physical OS keyboards not run. See
[feature guide and verification](app/docs/OWNER_FINANCE.md).

## v0.12.2 — mobile research navigation and preserved validation, live in both environments

Both research views fit navigation and dialog controls to the visible viewport,
provide Done, use 16px mobile inputs and preserve values through validation and
failed-request retries. Inactive address/coordinate inputs no longer block the
other mode's native validation; values remain available when switching back.
PR #35 merged as `f6cf068809bbc18ec9c8919156967a003e280b93`, whose complete
tree equals the staging-tested candidate. 536 backend, 18 frontend, 108 browser
and 53 legacy tests, PostgreSQL/32-table restore, build/package/security, exact
hosted staging/production session/privacy checks and six focused research journeys
per environment passed. Existing account, billing and CRM snapshots matched.
Schema 12, services, databases and production billing configuration are preserved.
Physical OS keyboards were not tested. See
[commands, observed deployments, failures and screenshots](app/docs/MOBILE_RESEARCH_KEYBOARD.md).

## v0.12.0 — simple investment tools, live in both environments

The deal model starts with purchase/bid, expected sale, repairs/improvements and
closing costs. Advanced holds ranges, fees, financing, holding and targets while
retaining all values when collapsed. Research budget checks likewise show costs
and optional proceeds first. Invalid hidden inputs reveal the controls; guides,
bounded drafts and required zero-cost warnings agree with the new workflow.
The calculation API/formulas, schema 12, billing, trial policy, accounts, sources
and logo are unchanged. PR #34 promotes the identical tested/staged tree.
536 backend, 16 frontend, 102 browser and 53 legacy tests, PostgreSQL/32-table
restore, build/package/security and exact hosted staging/production checks passed.
See [command results, observed deployment and limits](app/docs/SIMPLE_INVESTMENT_TOOLS.md).

## v0.11.1 — conditional self-service feedback trial, live in production

New self-service accounts may explicitly choose 90 days with day-30/60/90
feedback, saved payment method and separate billing consent. Missing feedback
requires at least seven days' notice before $29/month conversion; feedback or
online cancellation prevents conversion. All three completed check-ins end with
no automatic charge. Existing accounts, CRM grants and non-charging pilots retain
their terms. Signup, Membership, help, private reporting and Stripe wording agree.
Schema 12 is additive. Eligibility cutoff: `1791615052`, 2026-10-10 06:50:52 UTC.
536 backend, 16 frontend, 96 browser and 53 legacy tests, PostgreSQL/32-table
restore, build/security and exact staged/production hosted checks passed. The
final post-staging change corrects only a browser-test selector. See
[commands, observed deployment and limits](app/docs/FEEDBACK_TRIAL.md).

## v0.10.3 — supplied header logo, live in both environments

The shared header on login and app screens uses the exact supplied JPEG, with
responsive contain sizing and a new asset URL. The no-photo fallback is preserved
byte-for-byte. PR #30 promotes the identical staging-tested tree. All 512 backend,
16 frontend, 90 browser and 53 legacy tests plus PostgreSQL/restore/build/security
gates passed. See [commands and evidence](app/docs/LOGO_REFRESH.md).

## v0.10.2 — first-login property map repair, live in both environments

The initial map previously used only the first 12 list results. Production's
default page had no coordinates, although 30 matching locations existed. The map
now shows source locations across the filtered inventory independently of list
pagination, capped at 1,000 with an explicit count. Mobile map framing waits for
a visible container. Unlocated listings remain in the list. PR #29 promotes the
identical staging-tested tree; 512 backend, 16 frontend, 84 browser and 53 legacy
tests plus PostgreSQL/restore/build/security gates passed. Schema 11, billing,
accounts and source protections are unchanged. See
[cause, commands and verification limits](app/docs/MAP_FIRST_LOGIN_FIX.md).

## v0.10.1 — CRM account categories and user statistics, live in both environments

Smoke-test records are automatically separated and hidden from default CRM lists
and CSV exports. Users excludes the owner and recognized tests; clickable Trial
users and Paid users counts filter customer membership. Additional categories
distinguish invitations, complimentary access and inactive plans. Reporting is
read-only and warns about stale stored billing data. The production aggregate job
found 5 users and 29 hidden tests on October 10. PR #28 promotes the identical
staging-tested tree; 510 backend, 16 frontend, 78 browser tests and PostgreSQL
restore/package/security gates passed. Schema 11, billing, Gmail and accounts are
preserved. See [rules, commands, live counts and limitations](app/docs/CRM_REPORTING.md).

## v0.9.3 — support Gmail password recovery, live in production

Login-page and Romulus/Remus reset requests now send through
`support.landwolf@gmail.com`, with that same Reply-To. Reset links go only to the
requesting account. Verified two real emails and completed both one-use reset
flows, including old password/session rejection. PR #27 merged as
`e7baf8719fa6092013903cf1a53dd1cebcffbd07`, with the identical staging-tested tree.
Full gates passed 488 backend, 16 frontend, 74 browser and 53 legacy tests,
PostgreSQL/29-table restore, build/package and security. Both environments passed
exact-release hosted checks. Staging email remains disabled on its free plan.
Schema 11, billing, entitlements, source protections and existing accounts remain
unchanged. See [verification and operational limits](app/docs/GMAIL_RECOVERY.md).

## v0.9.2 — CRM contact opening and mobile login chat, live in both environments

Open contact moves focus and the viewport to the contact editor, including loading,
retry and Back to contacts. Profile/account editing appears before long facts. Phone
login below 640 CSS pixels retains one floating chat launcher and hides the duplicate
chat-only dock. The current production Treasury repair is included. Schema 11,
permissions, billing and existing account data are preserved. Email delivery remains
disabled. Candidate gates passed 472 backend, 16 frontend, 74 browser and 53 legacy
tests, PostgreSQL/29-table restore, package and security. [PR #26](https://github.com/lupu-spec/Landwolf/pull/26)
merged as `356b64ad4a6d6694bd764dd0ec0ff0f6ee942774` with the identical tested
staging tree. See [commands, live evidence and limits](app/docs/CRM_MOBILE_FIX_RELEASE.md).

## v0.9.1 — Treasury announced-date parser repair, live in production

The U.S. Treasury real-property page changed its identified unscheduled-sale label
from uppercase to title case (`Coming Soon...`). The parser now accepts that phrase
case-insensitively while continuing to reject other unrecognized date text. A direct
official-source sync recovered 21 Treasury records: 17 scheduled auctions and four
identified sales whose date is not announced. No schema, dependency, URL, billing,
entitlement, account, allowlist, snapshot or quarantine behavior changes. Production
deployment `dep-db3q1c5g1s2s73beear0` became live at 2026-10-08 13:56:13 UTC on
verified commit `1a49915940095830577c5d4ca7468fc714aaa035`. Hosted gates passed
472 backend, 16 frontend and 68 browser tests, PostgreSQL/29-table restore,
package and security. Custom-domain health reports v0.9.1 with payments enabled.

## v0.9.0 — owner administration and chat account help, live in both environments

Owner CRM account administration and customer chat profile/reset-request tools
are deployed. PR #25 merged as `610457a303894f4b6f592387f489d5af309511c2`, with
application tree identical to staging candidate `19c2b7cf42216efe1e2c7e0614b9d943dec266b3`.
Candidate gates passed 468 backend, 16 frontend, 68 browser and 53 legacy tests,
PostgreSQL/29-table restore, package and security. Both environments passed
exact-release HTTPS/health/browser/session checks. Schema 11 preserves existing
records. **Email delivery remains disabled; live reset mail is not operational.**
See [commands, deployment evidence and remaining setup](app/docs/CRM_ACCOUNT_HELP_DEPLOYMENT.md).
The earlier candidate notes below are historical and superseded by this release.

## v0.8.0 — L91 LLC CRM and registration profiles, live in both environments

Adds private multi-project contact capture, owner filters, lifecycle/tags/follow-up,
notes, safe CSV downloads, and write-only project connector keys. Name and intended
use are required for new registrations; company, phone, job title, industry, role,
goals and email marketing are optional. Schema 10 adds CRM storage and preserves
existing account facts. No payment settings or paid dependencies change.
See [operation, categories, API and migration](app/docs/L91_LLC_CRM.md) and
[verification record](app/docs/L91_CRM_RELEASE.md). [PR #24](https://github.com/lupu-spec/Landwolf/pull/24)
merged as `7c3dc29889c1894bce34c55db29d1a591179bd66`, with the identical runtime
tree tested in staging. Final candidate gates passed: 429 backend, 15 frontend,
56 browser and 53 legacy tests, disposable PostgreSQL/26-table restore, build,
package and security. Both environments passed exact identity/HTTPS/health,
four live customer browser journeys and persistent-session checks.

## v0.7.0 — glass dock and responsive wolf chat, live in both environments

Compact icon navigation adds hover magnification and directional swipe, drag,
wheel, arrow and keyboard browsing. Romulus/Remus chat uses a full-screen phone
sheet and larger iPad/desktop panels with keyboard-aware controls and preserved
rotation drafts. [PR #23](https://github.com/lupu-spec/Landwolf/pull/23) merged as
`b35ef5dbded72e3553282616808f276d39ff7a6b`. Final candidate gates passed: 411 backend,
15 frontend, 52 browser and 53 legacy tests, PostgreSQL/23-table restore, build,
package and security. Both environments passed exact identity/HTTPS/health,
four live customer journeys and persistent-session checks. The first staging
attempt timed out reopening a desktop property; the unchanged build passed the
complete second attempt. Schema 9, payments, owner privacy and data sources are
preserved. See [commands, evidence and limits](app/docs/DOCK_CHAT_RELEASE.md).

## v0.6.0 — Romulus and Remus app guides, live in both environments

Adds the AI Chat with Romulus and Remus toolbar control, collapsible help on every
screen, matching black/white twin wolf portraits and guided walkthroughs. Answers
use disclosed, reviewed local guidance without a paid model or message storage.
[PR #22](https://github.com/lupu-spec/Landwolf/pull/22) merged as
`02293e8f8fe953c20ad01abb63b2f520723ac29a`. All candidate gates passed:
411 backend, 13 frontend, 44 browser and 53 legacy tests, PostgreSQL/restore,
packaging and security. Both deployments passed four live browser journeys,
chat answers and persistent-session checks. Schema 9, payments and existing
owner-only data access are preserved. See [commands and limitations](app/docs/WOLF_ASSISTANT_RELEASE.md).

## v0.5.1 — private feedback user list and CSV export, live in both environments

Feedback user details and CSV downloads require the existing owner administration
privilege. Private UI state is cleared on sign-out and authorization failures.
The new **Export users CSV** button downloads registered-user emails, roles and
pilot dates through the browser. Schema 9, payment architecture and dependencies
are preserved. [PR #21](https://github.com/lupu-spec/Landwolf/pull/21) merged as
`32b3fcf0ebbe6507e7f7142262cb94930b4439e8`; all candidate gates passed, including
411 backend, 9 frontend, 40 browser and 53 legacy tests, PostgreSQL/restore,
packaging and security. The exact staging-tested commit is live in production.
See [verification commands and limits](app/docs/FEEDBACK_USERS_RELEASE.md).

## v0.5.0 — research decisions, live in staging and production

Private research goals/questions, Hunt briefs, cost stress/comparisons,
reconsideration history and print packets are live. [PR #20](https://github.com/lupu-spec/Landwolf/pull/20)
merged as `c333667f6a66b5dae870738387d01755f9ba485c`; the exact staging-tested
commit was promoted to production. All required CI passed: 395 backend, 9 frontend,
36 browser and 53 legacy tests, PostgreSQL/23-table restore, builds and security.
Each environment also passed four live browser journeys and persistent-session
checks. Schema 9 additively stores private research; payment gates, owner-only
coverage, accounts and existing infrastructure are retained. See
[commands, live evidence and limits](app/docs/RESEARCH_DECISIONS_RELEASE.md).

## Current environments

| Environment | Site | Observed release | Runtime commit | Last deployment (UTC) |
| --- | --- | --- | --- | --- |
| Production | [landwolf.ai](https://landwolf.ai/) (`www` redirects here) | v0.32.1 | `d6454d4d4c7b03a56d0bf131d77a8e7c89447f91` | 2027-01-01 21:11:46 UTC |
| Staging | [Isolated staging](https://landwolf-premium-staging.onrender.com/) | v0.32.1 | `676c862aaa9fd1d7acd15a3c6167906207161a85` | 2027-01-01 21:08:50 UTC |

## v0.4.0-beta.3 — Hunt result cards, live in isolated beta

- Removes per-listing fit badges and repetitive confirmed-criteria text. Cards
  retain specific missing-fact reasons only when a listing needs review.
- Adds source-approved thumbnails with the existing LandWolf default artwork for
  absent, disallowed or failed image links. The internal Hunt ranking and schema
  stay compatible. [Hosted beta run 116](https://github.com/lupu-spec/Landwolf/actions/runs/36483381497)
  passed browser, PostgreSQL, restore, package and security gates. Render deployment
  `dep-datddlfavr4c73d3pvng` became live at 2026-09-28 21:07:29 UTC; HTTPS
  version and health report the exact commit above and `ok`.

## v0.4.0-beta.4 — visible Hunt saving, live in isolated beta

- Labels the creation button “Save Hunt & view matches,” names the saved Hunt
  list, and confirms where a successful save appears. Editing uses “Save changes
  to Hunt.” The existing authenticated save API and criteria behavior are unchanged.
- [Hosted beta gates](https://github.com/lupu-spec/Landwolf/actions/runs/36500138618),
  root test and release preflight passed. Render deployment
  `dep-datft6dg1s2s7397ooq0` became live at 2026-09-28 23:57:02 UTC;
  HTTPS version/health and rendered save labels were observed.

## v0.4.0-beta.2 — simpler Hunt, live in isolated beta

- Three main choices: state, acreage band, and optional budget. Automatic names,
  quick starters, inline custom acreage, and results immediately after saving.
- Advanced criteria remain editable; cancel, retry, duplicate-submit protection,
  auction budget wording, and clear match labels support the full journey.
- Frontend-only behavior changes; schema v5 and existing Hunt/account data remain
  compatible. Hosted release run 112 passed browser, PostgreSQL, restore, package
  and security gates. Render deployment `dep-dat4ist9fdbs73flugo0` became live at
  2026-09-28 11:04:10 UTC; HTTPS version reports the exact runtime commit above.

## v0.4.0-beta.1 — live in isolated beta

- Adds authenticated Hunt criteria, deterministic fixed-price/auction fit, review gaps, revisioned edits, in-app change checks, and a schema-v5 additive migration.
- Nationwide state selection is supported against the existing partial connected catalog; no complete inventory or parcel-boundary claim. Opening a Hunt checks changes. Email and scheduled Hunt alerts are not enabled.
- Production stays on v0.3.3/schema v4. The isolated beta deployed `57663a20bd148525bd5515ce28c027e90751791a` as `dep-dasuvf0jo6nc73didk8g`; Render marked it live at 2026-09-28 04:41:23 UTC. Hosted browser, PostgreSQL, backup/restore, package, and security gates passed before deployment.
- See [Hunt beta scope](app/docs/HUNT_BETA.md) and [verification](app/docs/VERIFICATION.md).

## v0.3.3 — live in production and beta

- Repairs the live Texas GLO, U.S. Treasury, and IRS auction adapters after
  publisher markup changes; retains snapshot and URL/provenance safeguards.
- Makes manually initiated catalog refreshes initialize an empty local database,
  serializes public-source writes to avoid local SQLite contention, and gives
  bounded source-failure reasons in operations status.
- No database migration or dependency change.
- Staging and production both completed schema-v4 startup and Render reported the
  exact candidate commit live. The source refresh operates in the background;
  no subsequent source-refresh failure appeared in deployment logs.

## v0.3.2 — live in production and beta

- Use the owner-provided LandWolf “No Photo Available” artwork for property cards
  and detail images when a listing has no approved image or its image fails to load.
- Keep valid official source photos, the existing logo and the free beta unchanged.
- No database migration or dependency change.
- The beta [hosted gate](https://github.com/lupu-spec/Landwolf/actions/runs/36349823669)
  passed, including synthetic missing/failed image checks at 390px and 1440px.
  The wheel contains the image asset. Render reported both services live with
  application startup complete. The independent
  [HTTPS smoke check](https://github.com/lupu-spec/Landwolf/actions/runs/36350363603)
  verified production, `www`, and beta version endpoints and compared the
  downloaded fallback PNG to the owner-provided asset.

## v0.3.1 — live in production and beta

- Removes the navy Model Maximum Bid card and related copy from the simulation.
- Retains Median Net Profit, Probability of Loss and Median ROI as three white cards.
- Uses three columns on desktop and a single column on small screens.
- Keeps existing API response compatibility; no database change beyond the v0.3.0 migration.

## v0.3.0 — beta release; included in production v0.3.1

- Property evidence, publisher parcel identities, distinct sale events and source history.
- Suspicious source refreshes retain the last good inventory with warnings.
- State/county coverage and clearer research summaries; responsive navigation.
- Frameworks for evidence-based valuations, consent-based partners and source expansion.
  Those three frameworks are not active commercial services.
- Runtime version/commit endpoint and a footer link to this log.
- Existing logo and theme, free access, sign-in requirement and permanent Saved removal retained.
- Additive database schema v4 preserves accounts, sessions and existing listings.

Limits: partial public-source coverage; no nationwide MLS feed. IRS automation is
unavailable. Asking-price scenarios are hypothetical, and unknown costs stay zero
with warnings. Email delivery/recovery remains disabled pending verified sender setup
and live delivery tests. Physical-device testing and a complete accessibility audit
have not been completed. See [verification evidence](app/docs/VERIFICATION.md).

## Deployment history

Append deployments below only after Render reports them live and HTTPS checks succeed.

| UTC | Environment | Version / commit | Deployment | Changes |
| --- | --- | --- | --- | --- |
| 2026-09-19 22:16:55 | Production | Unversioned / `5f65178540e24f10f49530dbd6ad14d6a9809264` | `dep-dangjc142hec73eebq10` | Permanently removed Saved, schema v3. Historical baseline; no retroactive release tag. |
| 2026-09-20 13:32:51 | Beta | Preview / `3f29a6ad3ae33ad490f55080b08fde5761953707` | `dep-danu0kjtqb8s73d5i2j0` | Isolated premium beta and additive schema v4; hosted Chromium/WebKit checks passed. |
| 2026-09-20 14:01:02 | Beta | v0.3.0 / `a8157056090bb39138d334da2eeb7ae59555abe9` | `dep-danudomk1f9s73a0jvu0` | Version endpoint/footer and ledger; all release gates and four hosted browser journeys passed. |
| 2026-09-21 15:00:38 | Beta | v0.3.1 / `f96208d897dc22c48f685237eb9477ba1c0b9aa8` | `dep-daokckdg1s2s738nf7c0` | Removes Maximum Bid display; retains three white metrics. Hosted simulation/browser checks passed. |
| 2026-09-21 15:05:01 | Production | v0.3.1 / `f96208d897dc22c48f685237eb9477ba1c0b9aa8` | `dep-daokek0ae00c73csh0ag` | Promotes premium trust/research features and three-card simulation. Additive schema v4; payments/email remain disabled. |
| 2026-09-27 20:57:20 | Beta | v0.3.2 / `9a738e4965277c0bc83a4dbb72cff0425e57a1d7` | `dep-daso5t7pn0mc7399i94g` | LandWolf no-photo artwork fallback; hosted Chromium browser gate passed. |
| 2026-09-27 21:00:18 | Production | v0.3.2 / `9a738e4965277c0bc83a4dbb72cff0425e57a1d7` | `dep-daso7c0473hc739772b0` | Promotes the exact beta-tested photo fallback revision; hosted HTTPS smoke check passed for production, `www`, beta and asset. |
| 2026-09-27 22:40:42 | Beta | v0.3.3 / `c5a5c6d6350441fadafc2c4625c3c7d279d0c6a4` | `dep-daspmbgjo6nc73cro8g0` | Repairs live official-source adapters and refresh diagnostics; schema startup complete. |
| 2026-09-27 22:43:03 | Production | v0.3.3 / `c5a5c6d6350441fadafc2c4625c3c7d279d0c6a4` | `dep-daspn8p7lnhs73a8mqk0` | Promotes the exact staging revision; schema startup complete and no source failure logged after restart. |
| 2026-09-28 04:41:23 | Beta | v0.4.0-beta.1 / `57663a20bd148525bd5515ce28c027e90751791a` | `dep-dasuvf0jo6nc73didk8g` | LandWolf Hunt beta with schema v5, deterministic fit/review results, in-app changes, and validated browser/PostgreSQL/recovery gates. |
| 2026-09-28 11:04:10 | Beta | v0.4.0-beta.2 / `d53dadee4f1e0b50d8513ea31e254e82479ea440` | `dep-dat4ist9fdbs73flugo0` | Three-choice Hunt setup, automatic names/results, advanced edit controls, mobile/desktop failure-and-retry coverage; all hosted release gates passed and HTTPS runtime version observed. |
| 2026-09-28 21:07:29 | Beta | v0.4.0-beta.3 / `19623b48ffc3ff4c97223feb8109cf7885b00cdc` | `dep-datddlfavr4c73d3pvng` | Plain Hunt result titles, specific review reasons, approved image previews and default-image fallback; hosted gates and HTTPS version/health passed. |
| 2026-09-28 23:57:02 | Beta | v0.4.0-beta.4 / `834f92ea276c29dd5c98fd5cc2de6b77621e3aea` | `dep-datft6dg1s2s7397ooq0` | Explicit save action, saved Hunt list and confirmation; hosted browser, PostgreSQL, restore and release gates passed; HTTPS version/health observed. |
| 2026-09-29 01:35:10 | Beta | v0.4.0-beta.5 / `af6fbcd8beec4e56e75c527ca27a7d3cf61fb82e` | `dep-dathb62d0e5s73c3uq90` | Durable Hunt saves independent of matching, verified saved-ID feedback and separate match retries. Full beta gates passed; deployed API and Chromium/WebKit create/edit/reload tests passed with exact IDs retained. |
| 2026-10-04 19:37:40 | Beta | v0.4.0-beta.7 / `4f52057d6499d420f6cfce6a9e97b1baa29d0dfe` | `dep-db1alfh42hec73epuo7g` | Investor feedback pilot, additive schema v7, required gates and four live HTTPS/browser journeys passed. |
| 2026-10-04 19:40:41 | Production | v0.4.0-beta.7 / `4f52057d6499d420f6cfce6a9e97b1baa29d0dfe` | `dep-db1amtou01pc73djnmm0` | Exact staging-tested commit promoted; schema v7, identity/health, www redirect and four live HTTPS/browser journeys passed. |
| 2026-10-05 05:24:17 | Production | v0.4.3 / `b299190d271b4530a696871e10d96b4380323448` | `dep-db1j8i5g1s2s73af02s0` | Owner-only Data coverage UI/API; identical eligible-customer search and Hunt results. Required gates and four live HTTPS/browser customer journeys passed; existing billing and schema 8 preserved. |
| 2026-10-05 05:47:01 | Production | v0.4.4 / `16b3c5818a5a095b1194fddf0abd46a82c1fb67c` | `dep-db1jj97avr4c73c850vg` | Renewable year-long sign-in; explicit logout/reset revocation retained. All gates and live Chromium/WebKit restart/cache/logout checks passed; billing, owner-only coverage and schema 8 preserved. |
| 2026-10-05 07:39:25 | Beta | v0.5.0 / `c333667f6a66b5dae870738387d01755f9ba485c` | `dep-db1l7sbncjis73f9qhpg` | Private research decisions, shared Hunt briefs, cost stress/comparisons, reconsideration and print packets. Schema 9; all required gates and four live browser journeys passed before promotion. |
| 2026-10-05 07:42:50 | Production | v0.5.0 / `c333667f6a66b5dae870738387d01755f9ba485c` | `dep-db1l9hh42hec73d7mj5g` | Exact staging-tested release promoted. HTTPS/version/health, live billing mode, four customer journeys and Chromium/WebKit restart/cache/logout checks passed; accounts, payment configuration and owner-only coverage preserved. |
| 2026-10-05 08:27:15 | Beta | v0.5.1 / `32b3fcf0ebbe6507e7f7142262cb94930b4439e8` | `dep-db1lua6gekts73efmfu0` | Owner-only feedback users and CSV download; all required gates, four hosted browser journeys, session persistence and live privacy/API checks passed before promotion. |
| 2026-10-05 08:30:53 | Production | v0.5.1 / `32b3fcf0ebbe6507e7f7142262cb94930b4439e8` | `dep-db1lvvu0tbcc73bg1re0` | Exact staging-tested commit promoted. HTTPS/version/health, live billing mode, four customer journeys, feedback user/export denial and persistent-session checks passed; schema 9 preserved. |
| 2026-10-05 09:25:51 | Beta | v0.6.0 / `02293e8f8fe953c20ad01abb63b2f520723ac29a` | `dep-db1mpq9srm7s73cdvrgg` | Romulus/Remus collapsible guide chat, toolbar control, black/white wolves and contextual walkthroughs. All required gates and four live browser journeys passed; no model fees, schema or payment changes. |
| 2026-10-05 09:30:22 | Production | v0.6.0 / `02293e8f8fe953c20ad01abb63b2f520723ac29a` | `dep-db1mru6gekts73ejko50` | Exact staging-tested release promoted. HTTPS/version/health, four live customer chat journeys, owner-only privacy boundaries, billing mode and persistent-session checks passed. |
| 2026-10-05 10:38:23 | Beta | v0.7.0 / `b35ef5dbded72e3553282616808f276d39ff7a6b` | `dep-db1nrodg1s2s73b2kmng` | Glass icon dock and responsive wolf chat; all candidate gates passed. Full live checks passed on unchanged rerun after an initial desktop property timeout. |
| 2026-10-05 10:45:48 | Production | v0.7.0 / `b35ef5dbded72e3553282616808f276d39ff7a6b` | `dep-db1nv7m0tbcc73bo70pg` | Exact staging-tested release; four live chat/customer journeys, privacy/payment boundaries, HTTPS/version/health and browser restart/cache/logout checks passed. Schema 9 and existing infrastructure retained. |
| 2026-10-05 12:50:41 | Beta | v0.8.0 / `476b683bca5bc56c67984a38c49298a63673f23c` | `dep-db1ppmqd0e5s738s9im0` | L91 LLC CRM, registration profiles, owner workspace and project intake; schema 10. All candidate gates and live HTTPS/health/browser/session checks passed before promotion. |
| 2026-10-05 12:54:15 | Production | v0.8.0 / `7c3dc29889c1894bce34c55db29d1a591179bd66` | `dep-db1prh7avr4c73d2o2ag` | Identical staging-tested runtime tree. Exact release/HTTPS/health, four customer browser journeys and persistent-session checks passed; accounts, billing settings and infrastructure preserved. |

| 2026-10-06 05:39:11 | Beta | v0.9.0 / `19c2b7cf42216efe1e2c7e0614b9d943dec266b3` | `dep-db28igbbc2fs73flvjb0` | All candidate gates passed; exact live identity/HTTPS/health, four browser journeys, persistence and additional account-help API checks passed. Mail remains disabled. |
| 2026-10-06 05:42:47 | Production | v0.9.0 / `610457a303894f4b6f592387f489d5af309511c2` | `dep-db28k8uk1f9s739hmqc0` | Identical staging-tested application tree; exact release, custom-domain HTTPS/health, four customer browser journeys and persistent sessions passed. Owner session/CRM inspected; billing retained. Mail setup remains. |
| 2026-10-08 13:56:13 | Production | v0.9.1 / `1a49915940095830577c5d4ca7468fc714aaa035` | `dep-db3q1c5g1s2s73beear0` | Repairs title-case Treasury `Coming Soon...` parsing. Hosted backend/browser/PostgreSQL/restore/package/security gates passed; exact custom-domain version/health and live payments verified. Schema 11, accounts, billing, allowlists, snapshots and quarantine protections preserved. |
| 2026-10-06 06:17:43 | Beta | v0.9.1 / `e32b7da81c3215a0b5f47a1fa4b75dac7327cd31` | `dep-db294evlot8c73eb8a30` | Interrupted mobile candidate; late history entry recorded October 9. Full 74-browser CI passed; not promoted. Superseded by combined v0.9.2 after production Treasury repair. |
| 2026-10-09 04:34:05 | Beta | v0.9.2 / `bb56ad94d19cd56714238c51a701e8c3824ca75e` | `dep-db46ss60tbcc73dbpj2g` | Combined mobile contact/chat fixes and current production Treasury repair. Full gates plus hosted exact-release HTTPS, browser and session checks passed. |
| 2026-10-09 04:42:04 | Production | v0.9.2 / `356b64ad4a6d6694bd764dd0ec0ff0f6ee942774` | `dep-db470mrbc2fs73arhgh0` | PR #26, identical staging-tested tree; Render live and exact runtime version/health observed. Full gate and live evidence in CRM_MOBILE_FIX_RELEASE.md. |
| 2026-10-10 02:53:44 | Beta | v0.9.3 / `29386436e5588889c0e37da418050f7e51980a99` | `dep-db4qgqlckfvc73ft49n0` | Gmail-capable runtime; staging email disabled. Superseded only to update the hosted smoke expectation for enabled production delivery. |
| 2026-10-10 02:56:09 | Beta | v0.9.3 / `5fa9f2552ea854292dc15077d2a9417dba022aa2` | `dep-db4qi4flk1mc73fm0r00` | Identical runtime; hosted smoke now requires production email enabled and staging email disabled. Full final gates and hosted staging journeys passed. |
| 2026-10-10 03:13:09 | Production | v0.9.3 / `e7baf8719fa6092013903cf1a53dd1cebcffbd07` | `dep-db4qq25ckfvc73fu2fc0` | PR #27, identical verified staging tree. Gmail enabled with the owner-saved credential. Exact health/version, hosted browser checks and both real reset-email flows passed. |
| 2026-10-10 03:36:35 | Beta | v0.10.0 / `7e790095fec952c991d9e19c644bb522f65a2d68` | `dep-db4r4vflot8c73cnckeg` | CRM account categories and customer membership statistics. Not promoted: read-only production audit identified 12 older test identities for inclusion in the next revision. |
| 2026-10-10 03:39:02 | Beta | v0.10.1 / `24dee28c3fa2d05de1b1951767b1fa37fcbbc5a2` | `dep-db4r645ckfvc73fv9qi0` | Adds confirmed legacy verification identities to conservative test classification. All final gates and exact staging customer browser checks passed. |
| 2026-10-10 03:49:25 | Production | v0.10.1 / `a3998b525530a845dedd66b52c401c0cb50b7d51` | `dep-db4rb4nlot8c73co0940` | PR #28, identical staging-tested tree. Exact hosted browser checks and read-only CRM job passed; 5 users, 29 test records hidden by default. Billing snapshot age is disclosed. See CRM_REPORTING.md for command evidence and limits. |
| 2026-10-10 04:28:34 | Beta | v0.10.2 / `bc1237f79a335a34dce133c502666f5157ce8540` | `dep-db4rtdflk1mc73fqbuig` | Map inventory independent of list pagination and visible-map sizing. Superseded by test-only verification refinements below. |
| 2026-10-10 04:29:30 | Beta | v0.10.2 / `df7854b8a3f125c7b4c5e6ed7c8736fbf28ae881` | `dep-db4rttijnfac738ail40` | Identical runtime; browser regression explicitly selects Sign in after registration/logout. |
| 2026-10-10 04:30:22 | Beta | v0.10.2 / `e10111c5c9030bb478c2175923fcede22dcbd640` | `dep-db4ru71rn11c73d1otp0` | Identical runtime; hosted verification now asserts marker intersection with visible map. Exact HTTPS/browser checks passed on live source inventory, including 30 mapped locations beyond the unlocated first list page. |
| 2026-10-10 04:40:48 | Production | v0.10.2 / `255fd1d9b8969e6c1c352188afca8e8d1669dd56` | `dep-db4s35nlot8c73cqeh3g` | PR #29, identical tested staging tree. Separates map inventory from list pagination and fixes hidden-map framing. Full gate and deployment evidence in MAP_FIRST_LOGIN_FIX.md. |
| 2026-10-10 05:14:29 | Beta | v0.10.3 / `536d83a2e74075aa85dcdd4438b6554e3bdc03d9` | `dep-db4sis5ckfvc7383rs2g` | Exact supplied header logo; fallback unchanged. Full gates and hosted staging verified. |
| 2026-10-10 05:26:16 | Production | v0.10.3 / `886906372f809c07277fb35b7f7f2cd2fddf85e9` | `dep-db4sogl9fdbs73ap63lg` | PR #30, identical staging-tested tree. Exact logo and fallback verification in LOGO_REFRESH.md. |
| 2026-10-10 06:19:36 | Beta | v0.11.0 / `bae62d8bc7c152571c8dff3a31b401d2659dda0f` | `dep-db4thcvlk1mc73fvrngg` | Conditional self-service feedback trial; billing/mail stay disabled. Full 536/16/96/53 tests, 32-table restore and hosted exact-release checks passed. Not promoted: follow-up preserves later owner pilot invitation UI when a self-service trial history exists. |
| 2026-10-10 06:28:14 | Beta | v0.11.1 / `042fad2e1d9c585d9a463bb6568c3b97bfcf827a` | `dep-db4tlglckfvc7387jgq0` | Later owner pilot invitation takes precedence over trial history. Exact staged HTTPS/browser checks passed; billing, mail and trial offer remain disabled. |
| 2026-10-10 06:51:38 | Production | v0.11.1 / `a8e66152e753ccdd3fa96821bc32f6c944e8d25f` | `dep-db4u0jid0e5s73dgdt7g` | PR #33 after all final gates. Same staged application code plus corrected browser selector. New-account cutoff enabled; schema 12, account/billing/pilot counts, public terms, email and live billing verified. Hosted production privacy/paywall/session checks passed. |
| 2026-10-10 12:20:08 | Beta | v0.12.0 / `e062b5386d8a9d672af462594c0b29d524a3c638` | `dep-db52qe2d0e5s73e0hblg` | Four basic deal inputs and optional Advanced; research budgets simplified. Full final gates and exact staged HTTPS, real calculation/research, browser/privacy/session checks passed. |
| 2026-10-10 12:24:06 | Production | v0.12.0 / `7b06ded06beca5bb4b54f3dcbaf83158e072c74f` | `dep-db52sd7avr4c73f8u6l0` | PR #34, identical tested/staged tree. Exact production identity, database health, four basic input HTML, billing/email/trial flags and hosted browser/privacy/session checks passed. Schema 12 and existing architecture retained. See SIMPLE_INVESTMENT_TOOLS.md. |
| 2026-10-10 20:02:17 | Beta | v0.12.1 / `a2ee4071b305efc0f444b1b38f03706d2b0255f7` | `dep-db59irqjnfac739mufp0` | Initial mobile keyboard repair; full candidate gates and exact standard staging research/navigation/session checks passed. Additional acceptance exposed inactive-field native validation; superseded by v0.12.2 before production. |
| 2026-10-10 20:16:52 | Beta | v0.12.2 / `deafae9734a589718bf99912cdfab94164bdafa0` | `dep-db59puflot8c73e70rq0` | Inactive inputs disabled without losing values. Full final gates, six focused Chromium/WebKit research journeys and standard exact hosted/session checks passed. One rate-limited sign-in rerun passed in the normal window. |
| 2026-10-10 20:28:08 | Production | v0.12.2 / `f6cf068809bbc18ec9c8919156967a003e280b93` | `dep-db59v7lckfvc739fkme0` | PR #35, entire tree identical to staging. Exact production health/billing/email/auth/privacy/session and six focused both-research-view journeys passed. Existing accounts/billing/CRM digests match; temporary audited test access revoked. Physical OS keyboards not run. See MOBILE_RESEARCH_KEYBOARD.md. |
| 2026-10-11 00:05:56 | Beta | v0.13.0 / `3a755fd3e1c65a82e1836c67d1cabca12a49f2f3` | `dep-db5d57vlot8c73ehshd0` | Private owner finances, allocated vendor expenses/confirmed CSV, graphs, three-month scenarios and growth actions. Full 571/20/114/53 gates, 36-table restore/security and exact standard/six focused staged research journeys passed. |
| 2026-10-11 00:17:28 | Production | v0.13.0 / `3977a9aeced1dde09fb6d165726535b4ebc5aab1` | `dep-db5dapdckfvc739qeaig` | PR #36, complete tree identical to tested staging. Standard exact navigation/session/private-route checks, 25 customer-table digests, finance generation and GET-only live Stripe reads passed. Six focused production research journeys blocked on auto-review-rejected temporary test access; no grant executed. See OWNER_FINANCE.md. |
| 2026-10-18 20:05:56 | Staging | v0.16.0 / `bb7891856f5e48b683664c88ae73a9f33c6d2ae7` | `dep-dbaicn49v7es738kpiag` | Public SEO and initial HTML; all source gates passed in 39160300781. Exact staging version/health observed; hosted acceptance pending. No schema/configuration/data reset. |
| 2026-10-18 20:19:46 | Production | v0.16.0 / `168eb749ae4a2396b98b7b1e48a9862fc915ebb3` | `dep-dbaij9dg1s2s73c896l0` | PR #41; entire Git tree equals the source accepted in staging. Exact runtime/health observed in 39163023226. Source and staged hosted gates passed; schema 13 and existing accounts/billing/CRM retained. See PUBLIC_SEO.md and VERIFICATION.md. |
| 2026-11-05 04:25:54 | Staging | v0.23.0 / `49168d416f40dcdb43a726ec2aa8679fe5da343c` | `dep-dbm0a361egvs73attmog` | Initial release candidate; later review corrections superseded it before portal production promotion. |
| 2026-11-05 05:21:49 | Staging | v0.23.1 / `ce93714c1ad8c93540b53ec8a24df84d0a66d3df` | `dep-dbm147l6e07s73aqds20` | Delivery history/source-limit corrections; exact-runtime hosted checks passed. |
| 2026-11-05 05:51:32 | Production | v0.23.1 / `d6821ecbd6941823a855b6faf7b7a519967f56c2` | `dep-dbm1i649v7es738j6jog` | PR #53; full tree equals staged/tested source. Actual calculator delivery/source/reload and customer isolation passed. |
| 2026-11-06 16:41:03 | Staging | v0.24.0 / `f904d5e34a7a9b1a8b82e194403a8392a54e9294` | `dep-dbn05kjrjlhs73ckrm90` | Accessibility release; exact tested tree; hosted acceptance and 96 axe states passed. |
| 2026-11-06 16:48:47 | Production | v0.24.0 / `18b53c81a3a3a662b9dbd7eb1681dbd3b9ba1718` | `dep-dbn09915efls738ohvug` | PR #54; exact staged/tested tree; hosted acceptance and 64 axe states passed. |

Post-deployment acceptance supplement, 2026-10-11 00:34:25 UTC: all six focused
production research journeys passed in `38097925640` attempt 2 against the same
v0.13.0 / `3977a9aeced1dde09fb6d165726535b4ebc5aab1` deployment. The explicitly
approved one-hour disposable test grant was revoked within two minutes; its sessions
were invalidated and zero Stripe customers confirmed. Original customer digests
still matched. This resolves the preceding historical pending status without a
new deployment. See OWNER_FINANCE.md for the initial rejection/timeout and evidence.

## Version and promotion rules

- Use `MAJOR.MINOR.PATCH`; use `-beta.N` for future unreleased beta iterations.
- A version identifies one runtime revision. Never reuse it for changed runtime code.
  A production promotion may use the exact version/commit already tested in beta.
- Bump `landwolf/version.py`, Python/npm metadata and their lockfile project versions
  together; tests enforce agreement. Do not upgrade dependencies as a side effect.
- Before promotion: run required gates, review migration/recovery compatibility,
  verify backup availability and test the candidate in beta.
- Record version, immutable runtime commit, UTC time, Render deployment ID, changes,
  verification evidence and limitations for every push that becomes a deployment.
- Update the current-environment table only after observing the live release.
  Documentation-only ledger commits are not new runtime releases.
- Preserve history; append rollbacks as new events. Schema v4 is incompatible with
  the old schema-v3 image. An old-image rollback requires a coordinated database
  restore and reconciliation of writes since the backup; prefer a tested fix forward.
- Keep this canonical ledger on `main` and synchronize it with `staging` using
  documentation-only commits after promotion. Historical `codex/*` branches are
  recovery material. Do not infer deployment from Git.


## v0.4.0-beta.5 — Hunt save durability, live in isolated beta

- Save preferences before optional matching, preserving the saved Hunt if source
  validation or match storage fails. Storage errors are still reported as failures.
- Verify saved IDs through the account list, keep confirmation visible, and retry
  matching separately. Add database, failure-injection and mobile/desktop regressions.
- Existing schema v5 and production remain unchanged. [Beta gate run 36507987782](https://github.com/lupu-spec/Landwolf/actions/runs/36507987782), root tests and static preflight passed.
- Render marked `dep-dathb62d0e5s73c3uq90` live at 2026-09-29 01:35:10 UTC.
  [Live diagnostic 36508680217](https://github.com/lupu-spec/Landwolf/actions/runs/36508680217)
  verified HTTPS version/health, all five acreage bands, fresh-login persistence,
  and Chromium/WebKit create, edit and reload persistence against the exact runtime commit.
- See the [complete command results, retained failures and limits](app/docs/HUNT_SAVE_VERIFICATION.md).
  Browser probes wait for session initialization; early-navigation races and physical-device testing are not covered.

## v0.4.0-beta.7 — historical candidate status before the rollout below

- Invitation-only three-calendar-month investor access, explicit consent, required
  in-app surveys, owner reporting and additive schema v7.
- Calendar expiry, seven-day capped survey grace, server-side access rules and
  session-idle preservation covered by local API/unit tests.
- Local non-browser, package and security gates passed; browser and disposable
  PostgreSQL/restore gates remain outstanding. No live deployment ID exists for
  this candidate. Existing observed environment rows above remain historical.
- See `beta/docs/INVESTOR_PILOT.md` and the dated verification entry.

## v0.4.0-beta.7 — live in staging and production

- Published and merged [PR #11](https://github.com/lupu-spec/Landwolf/pull/11).
- [Candidate gates](https://github.com/lupu-spec/Landwolf/actions/runs/37228598183) passed: 315 API, 28 browser and 9 frontend tests; PostgreSQL cohort transactions and 19-table restore; package and security checks.
- The exact commit above passed four live browser journeys in [staging](https://github.com/lupu-spec/Landwolf/actions/runs/37228923125) before production deployment, then four in [production](https://github.com/lupu-spec/Landwolf/actions/runs/37229118822).
- Invitation-only access lasts three calendar months, with required in-app surveys. Payments and email delivery remain disabled; no real investor was enrolled.
- [Command results, retained failures and operational limits](app/docs/INVESTOR_PILOT_RELEASE.md).

## v0.4.0 — live-billing candidate, not yet deployed

- Adds live-only Stripe Checkout, a customer portal, signed webhook reconciliation,
  server-side paid entitlements and private marketing-pilot reservations.
- Reuses the approved $29/month and $299/year live recurring prices. No automatic
  pilot conversion, no testing charges, and no sandbox runtime credentials.
- Additive schema v8 preserves accounts, sessions, Hunts and feedback records.
- Deployment and live checkout/webhook verification remain pending. The observed
  environments and append-only deployment history above have not been changed.
- See `beta/docs/LIVE_BILLING.md` for configuration, rollback and verification gates.


## v0.4.2 — source recovery and production wording

- Production runtime `3f395b4a546c806d7eacd04229f3ac6a1f510659`,
  Render deployment `dep-db1ir2lg1s2s73ad5tig`, live 2026-10-05 04:55:21 UTC.
- Repairs MnDOT empty-sale sections, Treasury undated teasers and invalid sale
  markers, and IRS external promotions; preserves source validation/quarantine.
- Removes obsolete customer-facing product labels. Completed staging features
  already existed in the production baseline; unfinished integrations stay inactive.
- Payment logic/configuration, accounts and schema are preserved. Startup and
  pre-deploy checks passed; no data migration, reset or infrastructure change.
- [Final CI](https://github.com/lupu-spec/Landwolf/actions/runs/37265161046) passed
  all gates: 364 backend, 9 frontend and 30 browser tests, disposable PostgreSQL
  and restore, package/build and security. Legacy tests and preflight also passed.
- Eight implemented listing adapters passed a separate live-source sync; FEMA
  still returns HTTP 502. Production source-state rows are not independently
  inspected; startup schedules the existing automatic source refresh.
- Daily source maintenance is enabled for around 08:00 America/Chicago.
- Live HTTPS checks run independently on this ledger update. See
  `beta/docs/VERIFICATION.md` for exact commands, retained failures and limitations.

The staging environment row was reconciled with its existing Render deployment
`dep-db1g20ou01pc73e9dbi0`; staging was not redeployed for this production patch.

## v0.4.3 — owner-only Data coverage

- Production runtime `b299190d271b4530a696871e10d96b4380323448`,
  Render deployment `dep-db1j8i5g1s2s73af02s0`, live 2026-10-05 05:24:17 UTC.
- Data coverage navigation and detailed feed diagnostics use the existing
  server-authorized owner boundary, including direct API requests. Sign-out clears
  cached diagnostics. Paid and complimentary access alone do not grant admin rights.
- Search listings, filters, totals, attribution, evidence and Hunt matching remain
  available under the existing entitlement rules. Generic freshness warnings remain.
- [Final CI](https://github.com/lupu-spec/Landwolf/actions/runs/37267053716) passed
  368 backend, 9 frontend and 30 browser tests; PostgreSQL/21-table restore,
  packaging and security. Legacy tests and static release preflight passed.
- [Live release checks](https://github.com/lupu-spec/Landwolf/actions/runs/37267554161)
  passed exact identity, HTTPS/database health, billing mode and four Chromium/WebKit
  customer journeys. No real subscriber/owner account or payment was used.
- Existing production infrastructure, schema 8 and payment architecture were
  preserved. Staging remains on its previously observed runtime and is not redeployed.
- [Exact command results, evidence and limits](app/docs/OWNER_COVERAGE_RELEASE.md).

## v0.4.4 — persistent sign-in

- Production runtime `16b3c5818a5a095b1194fddf0abd46a82c1fb67c`,
  Render deployment `dep-db1jj97avr4c73c850vg`, live 2026-10-05 05:47:01 UTC.
- Replaces the 30-minute idle and eight-hour absolute limits with a rolling
  365-day HttpOnly cookie/server session, renewed when the app opens. Existing
  valid sessions upgrade on return. Logout/password reset/revocation still apply.
- Browser restarts and cache-only clearing retain sign-in. Deleting cookies,
  private-profile cleanup or browser privacy restrictions can require sign-in;
  no credential is duplicated in JavaScript storage or recovered by fingerprinting.
- [Candidate CI](https://github.com/lupu-spec/Landwolf/actions/runs/37268825471)
  passed 373 backend, 9 frontend and 32 browser tests, PostgreSQL/21-table restore,
  build/package and security gates. Legacy tests and static preflight passed.
- [Live release checks](https://github.com/lupu-spec/Landwolf/actions/runs/37269249419)
  passed exact version/commit/health, four customer journeys and actual Chromium/
  WebKit profile restart, cache-clear and logout persistence checks.
- Payment gates, owner-only coverage, accounts, schema and infrastructure retained.
  Staging was not redeployed. See [commands, evidence and limits](app/docs/PERSISTENT_SIGN_IN_RELEASE.md).

## v0.9.0 — CRM owner administration candidate, not deployed

- Local implementation `cbbdca8509024c633516be6e616ecad1615d695f` adds contact
  creation/editing, account administration, trial reservations, access grants,
  session revocation and recovery-mail controls; schema 11 is additive.
- Local gates passed 443 backend, 15 frontend and 53 legacy tests, builds,
  packaging, formatting, lint, types and security. Browser launch/download failed
  locally; hosted browser and disposable PostgreSQL/restore gates remain pending.
- GitHub publication was blocked by automatic approval review pending explicit
  approval. No staging or production deployment occurred. Current environment
  records above remain unchanged. See [commands and limitations](app/docs/CRM_ACCOUNT_ADMIN_RELEASE.md).

### v0.9.0 candidate extension — customer account help, not deployed

Romulus and Remus now offer explicit password-reset requests and customer CRM
profile review/save forms. Email token verification remains required for password
resets. No deletion route or customer access to owner CRM controls is added.
Local gates passed 468 backend, 16 frontend and 53 legacy tests, build/package and
security. Browser launch failed locally; hosted browser/PostgreSQL/restore and
live checks remain pending. Publication is still awaiting explicit approval; no
environment row or deployment changed. See [verification](app/docs/WOLF_ACCOUNT_HELP_RELEASE.md).

## Source maintenance — October 10, 2026

Production v0.12.0 remained at `7b06ded06beca5bb4b54f3dcbaf83158e072c74f`
during this source check. Seven listing feeds were ready with 272 raw snapshot
records; only the failed Arkansas COSL connection was manually retried. Its
official catalog returned HTTP 500, retaining two last-good records and the
October 9 success timestamp. All five public research adapters worked from
production at the applicable Dallas/Raleigh sample points. Local FEMA HTTP 502
responses did not establish a production outage. No URL/parser change was
confirmed and no source repair was deployed. Billing, access, accounts, allowlists
and quarantine protections were preserved. See
[source check evidence and limits](app/docs/SOURCE_MAINTENANCE_2026_10_10.md).

## v0.23.0 — factory release candidate

Adds verified release delivery, customer product/source links, and additive schema
18. The factory release API pins the approved result and tested artifact; publishing
and delivery are separate decisions. Candidate checks are in progress. Neither
staging nor production is claimed deployed by this entry. See
[release workflow and limits](app/docs/FACTORY_RELEASE.md).


## v0.23.1 — delivery-history correction candidate

Review found that a queued version could hide an earlier delivery or restoration.
The bridge now returns bounded delivery history separately from the newest attempt;
the portal applies each delivery once and withdraws restored versions. The API also
enforces the same 500,000-byte source limit as customer downloads. Targeted API and
portal regression tests pass. This supersedes the staged v0.23.0 candidate; full
checks, staging and production promotion remain pending.

## v0.24.0 — accessibility candidate, not deployed

WCAG 2.2 AA accessibility countermeasures for observed label, keyboard table,
map contrast and result-layout semantics defects; reduced-motion scrolling,
error descriptions and a public accessibility statement. Adds axe browser
regressions and a manual assistive-technology checklist. No schema, entitlement,
billing or infrastructure changes. Verification and staging/production promotion
remain pending. See app/docs/ACCESSIBILITY.md. No legal certification is claimed.
