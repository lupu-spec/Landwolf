# Browse from a prompt

Sign in with the L91 owner account, open Chat and paste a public GitHub URL
with your request. **Browse a repo** provides a starting prompt. For example,

> Use the repo https://github.com/dumblob/benchup-editor to find the browser
> editor and the steps to draw a 12 × 4 × 2 inch block marked DAN. Check
> whether the editor is available before you try to draw.

1. Press Send and check the address. **Open and send** reads that public
   address without your account cookies, then sends the result with your
   request to the selected model. **Cancel** keeps the draft. **Send text only**
   skips opening the link. No site is fetched as you type. Avoid signed links,
   private repositories, credentials and confidential content.
2. A repository root opens a bounded README and directory listing in Browser.
   Chat can propose the next public file, folder, page or search. Use
   **Approve step** to review it yourself. **Approve and continue** shares
   the result with the same model for one more billable reply. The next
   action needs its own approval. The public search sends only the displayed
   terms. Navigation failures stop before model generation.
3. On narrow screens, open Browser to inspect the result. On desktop the
   pane opens next to chat. After an interrupted model response, review
   the restored draft and attachments before resending.
4. For other sites, try “Open https://example.org/” or start a prompt with
   “Drive the browser” to request a proposed next step without a URL.
   For signed-in desktop tab control, see the
   [helper instructions](BRUTAL_STUDIO.md#connect-one-tab). With a paired tab,
   write “Use the browser” and your instruction. Review the exact snapshot in
   chat, then choose **Share and send**. A changed view requires fresh review.
   iPad Chrome cannot run a desktop Chrome extension or expose its other tabs to Studio.

GitHub requests use the public Contents and README endpoints. Root reads can
use two requests. Public rate limits, unavailable repos, unsupported media
and oversized responses can stop a read. A listing includes up to 100
entries. The combined extract is limited to 30,000 characters. Use a direct
blob or tree URL for a specific file or folder with a single-segment branch,
tag or commit. GitHub query strings, encoded path separators and traversal
are rejected. Repo text is untrusted. Check the actual destination of every
proposed step. Studio does not clone repositories, execute repository commands,
build arbitrary code or obtain a GitHub token.

## Interactive canvas apps

Reading the repo and operating an app are separate capabilities. For a
configured static canvas app, choose a vision model such as Kimi. Ask to
open its exact URL, or let the model propose it after inspecting the README.
The review card identifies the configured app. One approval launches a
clean 1280 × 800 Chromium session and sends its screenshot. Inspect the blue
point or drag path and the proposed action before approving the next step.
A click or drag must target the canvas. Short typed text and directional
keys, Enter and Escape require canvas focus. No arbitrary JavaScript, DOM
selectors, clipboard, file upload, external navigation or model downloads.

Use **Refresh and send** to share the current screen with another instruction.
It sends your draft and one fresh image for a reply. **Save screenshot**
downloads the latest view as JPEG. A screenshot is evidence of what was
visible, not an exported CAD project. The screen and session IDs stay out of
local chat history and handoffs. Your prompt and assistant response can
describe the screen and are part of history. Use **End session** when done.
Changing chat ends control. Reload and sign-out discard control, and an
abandoned worker closes after 10 minutes of inactivity.

## Operator setup for visual control

The web service can run Reader, repository browsing and the tab helper with
no new settings. Interactive Chromium is disabled unless separately configured.
One worker supports one reviewed static canvas app and one active session at
a time. Use a dedicated, non-root, sandbox-capable Linux host, separate from
the CRM and its database. Do not supply any LandWolf account, payment, model
or database credentials to that host. Do not expose its port publicly.

Build and test from `app/` with the existing lockfile and Playwright release.
The container check below uses the reviewed
[Playwright 1.62 seccomp profile](https://github.com/microsoft/playwright/blob/v1.62.0/utils/docker/seccomp_profile.json)
saved outside the build context as `../seccomp_profile.json`. Use the same
profile when starting the worker on hosts that require it.

```sh
docker build -f Dockerfile.browser -t landwolf-studio-browser:review .
docker run --rm --network none --shm-size=512m --security-opt seccomp=../seccomp_profile.json landwolf-studio-browser:review .venv/bin/python -m scripts.check_studio_worker
```

Chromium must be able to create an OS sandbox as the unprivileged user. Check
the [Playwright container guidance](https://playwright.dev/python/docs/docker)
for a compatible host and seccomp profile. Keep the sandbox enabled.
Alternatively use the locked Python environment with Chromium on an isolated
host. Test it with `.venv/bin/python -m scripts.check_studio_worker` and start
it with `.venv/bin/python -m uvicorn scripts.studio_browser_worker:create_worker --factory --host 127.0.0.1 --port 8000 --no-access-log --workers 1 --limit-concurrency 8`
behind a private TLS endpoint. The worker receives only approved action
parameters, a session-bound channel and a dedicated authentication header.
Keep request bodies, headers and screenshots out of logs.

| Variable | Scope | How to choose it |
| --- | --- | --- |
| `LANDWOLF_BROWSER_APP` | Both services | Exact public HTTPS entry URL with a path, no query, fragment or custom port. Studio discloses this URL to the model. |
| `LANDWOLF_BROWSER_SECRET` | Both services | Same randomly generated secret, at least 32 ASCII characters. Keep this in service secret settings and separate staging from production. |
| `LANDWOLF_BROWSER_WORKER` | LandWolf web service only | Operator-controlled HTTPS origin without trailing slash, or a private `http://name.internal:8000` endpoint on an isolated network. |
| `LANDWOLF_BROWSER_BUNDLE` | Worker only, optional | Read-only directory containing a reviewed static build. A trailing-slash entry URL maps to `index.html`. Only publish assets may be present. |

Prefer the read-only bundle and block network egress. Without a bundle the
worker fetches public GET assets below the configured entry directory through
the pinned Reader transport. Permit egress only to the reviewed asset origin.
Redirects, cookies, query strings, forms, WebSockets, service workers and
cross-site dependencies are unsupported. Limit CPU, memory and process counts
on the host. Test loading the actual app and its rendering backend before use.
The worker rejects browser commands on a stale view, session mismatch,
unavailable canvas or unconfigured target.

BenchUp's README linked to `https://benchup3d.github.io/editor/play/` during
development. That endpoint returned HTTP 404. Use a verified deployment or a
reviewed static build before claiming BenchUp is available. No BenchUp code,
assets or credentials are bundled here.
