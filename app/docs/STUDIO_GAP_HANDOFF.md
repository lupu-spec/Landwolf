# LandWolf AI Studio gap-closing handoff for Codex

Hand this file to Codex as the implementation brief. After the coding work,
return the branch, pull request, and the **Audit return packet** at the end of
this file so the comparison can be re-audited.

Date of baseline review: 31 December 2026.
Baseline identity: LandWolf `main` at v0.29.1, production commit
`e14d664a6dcaa3edae326a11ccc1c3ce6eab9aae`.
Studio URL: https://landwolf.ai/studio
Current access: L91 owner only.

This brief covers the usability, function, and capability gaps versus ChatGPT
with Codex and Claude with Claude Code. It is a coding assignment for the
current owner Studio. Paid multi-user seats, vendor markup billing, and
ChatGPT / Claude / Grok provider routes are specified later as a separate
program. Do not start that program in the same change set.

## How to use this brief

1. Read `/AGENTS.md`, `/app/AGENTS.md`, `app/docs/AI_CHANGE_GUIDE.md`,
   `app/docs/BRUTAL_STUDIO.md`, and the Studio tests before editing.
2. Work one wave at a time. Open one pull request per wave unless a later
   instruction says otherwise.
3. Preserve every protected behavior listed below.
4. Add tests for normal, boundary, invalid, and failure cases.
5. Run the gates in `app/AGENTS.md` in order. Report Passed, Failed, and
   Not run with the exact commands.
6. Fill the audit return packet. Leave unrun hosted or paid checks marked
   Not run.

## Product goal

Make the owner Studio session feel continuous and interactive in the same
way ChatGPT and Claude do:

- a reply stays readable while it streams
- a document or source can be worked beside the chat and revised in place
- the Browser pane can show a readable page when a site refuses to be framed
- the owner can send a selection from that page into chat without a paste ritual
- chats, drafts, and pane state survive reload on the same browser profile
- reasoning models are not silently capped at 1,024 output tokens

Keep the current security model: owner check, CSRF, fixed XField origin,
no provider-host choice in the browser, no stored XField key in web storage,
and no automatic model tool execution without a human approval step.

## Current baseline

Studio already has a chat shell, model library, Chat / Image / Video modes,
attachments, local PDF and Office text extraction, optional one-message Bing
or News search with citations, Files and Browser panes, pop-out windows, a
reviewed Drive browser loop, and handoff export to ChatGPT or Codex.

The working loop still stops at a streamed reply:

- chats, drafts, the tab XField key, and pane state live in memory and clear
  on reload
- streaming appends raw text and formats Markdown only after the turn ends
- default `max_tokens` is 1,024, including reasoning
- Edit and Retry always fork a new chat
- the Browser iframe uses `sandbox="allow-scripts"` and cannot read page text
- many sites refuse framing; the pane then tells the owner to open Chrome,
  Edge, or Safari
- the model sees pasted text, six search excerpts, or a helper snapshot
- click, fill, and scroll need the unpacked Chrome or Edge helper and one
  approval per step
- LandWolf stores no Studio transcripts
- `/studio` and every Studio API deny anyone who is not the configured owner
- the only model provider is XField

Primary files:

| Area | Files |
| --- | --- |
| Page and layout | `app/web/studio.html`, `app/web/studio.css` |
| Chat session | `app/web/studio.ts`, `app/web/studio-ui.ts` |
| Markdown and citations | `app/web/studio-markdown.ts` |
| Documents and Files pane | `app/web/studio-documents.ts`, `app/web/studio-reader.ts`, `app/web/studio-sheets.ts` |
| Panes | `app/web/studio-pane.ts` |
| Browser pane | `app/web/studio-browser.ts`, `app/web/studio-drive.ts` |
| Helper extension | `app/web/companion/` |
| Handoff | `app/web/studio-handoff.ts` |
| Owner API | `app/landwolf/studio.py`, `app/landwolf/studio_requests.py`, `app/landwolf/studio_models.py`, `app/landwolf/studio_search.py` |
| Studio CSP | `app/landwolf/main.py` (`/studio` headers) |
| Tests | `app/tests/test_studio.py`, `app/tests/test_studio_browser.py`, `app/tests/test_studio_drive_browser.py`, `app/tests/studio.test.mjs` |
| Operator docs | `app/docs/BRUTAL_STUDIO.md`, `app/README.md` |

## Protected behavior

Do not weaken these while closing the product gaps.

- Server authentication and the immutable owner check on `/studio` and every
  `/api/admin/studio/*` route.
- CSRF, origin, host, and rate limits. Keep the tighter limit on `/run` and
  `/search`.
- The browser must not choose the XField host. Reconstruct media poll and
  cancel paths. Do not follow returned polling URLs.
- A tab XField key stays in memory. Do not write it to `localStorage`,
  `sessionStorage`, IndexedDB, cookies, logs, or handoff files.
- Studio CSP stays self-only for scripts. `/studio` may keep `frame-src https:`
  for user-opened previews. Do not add `unsafe-inline` scripts.
- Render model and user text with the existing inert Markdown path. Never
  inject model HTML.
- Search sends only the reviewed query to Bing or Google News. A search
  failure must stop the turn before the model call.
- Browser drive remains one approved step at a time. Keep the helper filters
  for passwords, payments, submit, delete, and similar controls.
- Imported handoff text never gains system or assistant privileges.
- Do not persist CRM data, customer records, or production secrets into Studio
  state or fixtures.
- Do not enable payments, call live XField with a real key, or deploy as part
  of this assignment unless separately instructed.
- Do not change Property Search, billing, CRM, or legacy `archive/` behavior.

## Out of scope for waves 1 through 4

Leave these for the later SaaS program unless the owner expands the brief:

- customer or subscriber access to `/studio`
- Stripe metering, markup, quotas, or invoices
- server-held OpenAI, Anthropic, or xAI keys
- a hosted remote browser
- publishing the helper to the Chrome Web Store or signing the Safari extension
- code execution, repo checkout, patch apply, or a Codex-style agent runtime
- storing Studio transcripts in PostgreSQL
- changing XField acceptable-use handling

## Wave 1 — Chat surface that stays readable

Goal: the live session should feel like ChatGPT or Claude while a reply is
arriving and after it finishes.

### Required behavior

1. Stream formatted Markdown.
   - While tokens arrive, render headings, lists, tables, fenced code, and
     citations through the existing allowlisted renderer.
   - Keep the current XSS boundary: a payload such as `<img src=x>` stays
     text.
   - Incomplete Markdown at the end of a chunk must not throw or blank the
     reply. Fall back to plain text for the unfinished tail if needed.
   - Auto-scroll only when the owner is already near the bottom, matching the
     current follow rule.
2. Raise the default output budget.
   - Change the chat default from 1,024 to a model-aware value that still
     respects `model.output`.
   - Use 8,192 when the model output limit is at least that high; otherwise
     use the model limit.
   - Keep the settings dialog able to lower or raise the value.
   - Update `test_studio_stream_and_handoff`, which currently asserts
     `max_tokens == 1024`.
   - Show the chosen output budget in Settings, and keep the note that the
     limit includes reasoning tokens.
3. Keep the turn in the same chat.
   - Add Regenerate on the latest assistant reply. It replaces that reply
     and keeps earlier turns.
   - Keep Edit in new chat and Retry in new chat as explicit branch actions.
   - Add in-place edit of a prior user turn: truncate the later turns in the
     current chat after confirmation, restore that prompt and its files, and
     send again when the owner submits.
4. Show remaining session capacity in the header or composer: message count
   toward 100, and a short warning before the chat is full.

### Files

`app/web/studio.ts`, `app/web/studio-ui.ts`, `app/web/studio-markdown.ts`,
`app/web/studio.css`, `app/tests/test_studio_browser.py`,
`app/tests/studio.test.mjs`.

### Acceptance

- A streamed reply with a heading and a fenced code block is formatted before
  `done`.
- Hostile HTML in a stream still does not create elements.
- A new chat sends the new default budget.
- Regenerating the last reply leaves one assistant message for that turn.
- Editing an earlier user turn does not keep the later assistant replies in
  the same chat.
- Existing handoff, XSS, and model-switch tests still pass.

## Wave 2 — Readable Browser pane

Goal: the in-pane browser should be useful when a site cannot be framed, and
the owner should be able to send what they are looking at into chat.

Do not loosen the iframe sandbox to `allow-same-origin` or `allow-forms`.
Do not add a generic open proxy.

### Required behavior

1. Add an owner-only page reader endpoint, for example
   `POST /api/admin/studio/read`.
   - Accept one public HTTPS URL.
   - Reuse the Studio destination rules: HTTPS, no credentials, no custom
     port, no localhost or internal host, no Studio origin.
   - Resolve DNS and reject private, loopback, link-local, and metadata
     addresses after every redirect.
   - Allow only a small redirect count. Re-validate each hop.
   - Fetch with a short timeout and a hard response-size cap.
   - Do not send cookies, the XField key, or the Studio session to the site.
   - Extract title and readable text. Drop scripts, styles, and password
     fields.
   - Return title, final URL, excerpt, and a bounded text body.
   - Fail closed with a visible Browser note when the fetch or extract fails.
2. When the owner opens an HTTPS address or a citation:
   - keep the iframe preview when the site can load
   - always offer a Reader view built from the extract
   - if the iframe is blocked or stays empty, show Reader automatically
3. Add Ask about this page and Ask about selection.
   - Ask about this page attaches the reader extract as reviewed browser
     context, using the existing `Use in chat` path.
   - If the owner selects text in Reader, Ask about selection attaches only
     that selection plus the page title and URL.
   - The model still sees the material only after Send.
4. Keep search results, Back, Forward, Reload, Add to chat, and Open in the
   current browser.
5. Update the Browser empty state so it describes Reader, preview, and the
   optional helper as three separate paths.

### Security tests

- reject `http:`, credentials in the URL, localhost, literal private IPs,
  and redirect-to-private
- reject oversized bodies
- confirm the outbound request carries no Studio cookie or XField header
- confirm Reader HTML is inserted as text, never as live markup
- confirm a customer session cannot call `/read`

### Files

New module such as `app/landwolf/studio_read.py`, plus `app/landwolf/studio.py`,
`app/web/studio-browser.ts`, `app/web/studio.ts`, `app/web/studio.css`,
`app/docs/BRUTAL_STUDIO.md`, `app/tests/test_studio.py`,
`app/tests/test_studio_browser.py`.

### Acceptance

- A framed public page still previews.
- A page that cannot be framed still yields Reader text.
- Ask about selection puts the selected sentences into the pending chat
  context and does not send until the owner submits.
- Drive browser approvals still require a trusted click and still run one
  step.

## Wave 3 — Artifact pane for documents

Goal: a reply or draft should open beside the chat as a document the owner
can edit, and a follow-up instruction should revise that same document.

### Required behavior

1. Document on an assistant reply opens the editor in the Files pane, not
   only in a modal.
2. The open document stays visible beside the chat on desktop. On a narrow
   screen it may fill the window, matching current pane behavior.
3. Add Revise with chat.
   - The owner types an instruction such as “shorten the introduction”.
   - Studio attaches the current document text and sends the instruction.
   - The next assistant reply can replace the open document only after the
     owner chooses Apply revision.
   - Keep the previous document text available as a local undo until the
     pane is closed or the tab is cleared.
4. Keep current exports: Markdown, plain text, Word with basic headings,
   print / PDF, table to Excel or CSV, copy or save a fenced code block.
5. Keep the 20-draft tab limit unless Wave 4 persistence raises it with a
   documented cap.
6. Composer follow-ups that are clearly about the open document should offer
   Apply revision when the reply is a full document rewrite. If the model
   returns ordinary chat, leave the document unchanged.

### Files

`app/web/studio-documents.ts`, `app/web/studio.ts`, `app/web/studio-pane.ts`,
`app/web/studio.css`, `app/docs/BRUTAL_STUDIO.md`,
`app/tests/test_studio_browser.py`.

### Acceptance

- Opening Document from a reply shows the editor in the Files pane.
- Apply revision changes the open document and Undo restores the prior text.
- Dismissing a revision leaves the document unchanged.
- Export and attach-to-chat still work from the pane.

## Wave 4 — Reload-safe owner session

Goal: reload should restore the owner’s Studio work on this browser profile.
This is local persistence, not a server transcript store.

### Required behavior

1. Persist conversations, drafts, document drafts, selected model IDs, and
   non-secret settings in IndexedDB, keyed to the signed-in owner.
2. Do not persist the XField tab key, CSRF token, helper connection, or
   generated media blobs. Media result URLs may be stored only with their
   existing expiry note; Refresh result remains available.
3. Restore after reload if the owner session is still valid.
4. Sign-out, owner-session loss, and the existing `clear()` path must delete
   the stored Studio state.
5. Add Clear Studio data in the rail or settings, with a confirm step.
6. Cap stored size. If the cap is exceeded, keep the newest chats and tell
   the owner which older chat was dropped.
7. Update the footer and `BRUTAL_STUDIO.md`. The current copy says chats stay
   in this tab until you leave. The new copy must say the work stays in this
   browser until sign-out or Clear Studio data, and that LandWolf still does
   not store Studio transcripts on the server.
8. Existing tests assert the fixture key is absent from
   `localStorage` and `sessionStorage`. Keep that assertion, and add the same
   check for IndexedDB.

### Files

New module such as `app/web/studio-store.ts`, plus `app/web/studio.ts`,
`app/web/studio.html`, `app/docs/BRUTAL_STUDIO.md`,
`app/tests/test_studio_browser.py`.

### Acceptance

- Reload restores the last chat, draft, and document text for the owner.
- Reload does not restore the API key; Connect API is required again unless
  the server supplies `XFIELD_API_KEY`.
- Sign-out leaves no Studio transcript in IndexedDB.
- A second owner fixture cannot read the first owner’s stored chats.

## Wave 5 — Approved research loop

Goal: the model can ask to search or read a public page, and the owner can
approve that step without leaving the chat. This is still not autonomous
browsing.

### Required behavior

1. Extend the existing browser-step grammar with the same fenced proposal
   format already used for Drive browser.
2. Allow the model to propose `search` or `open` during an ordinary chat
   after Web or Browser context is in play. Keep click, fill, and scroll
   limited to a connected helper tab.
3. Approving `open` uses the Wave 2 reader, shows Reader, and attaches the
   extract for the next owner Send, or for Approve and continue if that
   control is extended with the same one-reply limit used today.
4. Cap automatic continuation at the current one extra billable reply.
   Further steps need another approval.
5. Treat fetched page text as untrusted data, using the same grounding rules
   already applied to search excerpts.
6. If Reader fails, keep the draft and show the failure. Do not invent page
   text.

### Files

`app/landwolf/studio_requests.py`, `app/landwolf/studio.py`,
`app/web/studio-drive.ts`, `app/web/studio.ts`, `app/docs/BRUTAL_STUDIO.md`,
`app/tests/test_studio.py`, `app/tests/test_studio_drive_browser.py`.

### Acceptance

- A proposed search does not run until Approve step.
- A proposed open uses Reader and does not send a second model call unless
  Approve and continue is chosen.
- A failed read does not call the model with empty invented content.
- Dismiss leaves the pane and the chat unchanged.

## Later SaaS program — do not implement in waves 1 through 4

These items close the commercial gap. They need their own brief, schema, and
billing review.

1. Studio entitlement for paying users, separate from Property Search.
2. Server-held provider keys. Customers never paste an XField, OpenAI,
   Anthropic, or xAI key.
3. A model router with capability flags for chat, image, video, vision, and
   context size.
4. Per-user usage records for tokens and media jobs, markup, hard caps, and
   owner reporting.
5. Optional encrypted server history with export and delete, if local-only
   persistence is not enough for phone and second-device use.
6. Acceptable-use enforcement appropriate to abliterated models and to each
   later vendor.

Until that program ships, `/studio` remains owner-only.

## Suggested implementation order

1. Wave 1, because every later pane depends on a readable chat turn.
2. Wave 2, because the Browser gap is the largest interaction gap.
3. Wave 3, because document revision is the artifact gap.
4. Wave 4, because reload loss makes the other work feel temporary.
5. Wave 5, because it reuses Reader and the existing approval card.

If only one pull request is possible, ship Wave 1 and Wave 2 together and
leave Waves 3 through 5 unstarted rather than half-done.

## Verification Codex must run

From `app/`, after `uv sync --frozen --dev` and `npm ci`:

1. `.venv/bin/ruff format --check landwolf tests scripts`
2. `npm run format:check`
3. `.venv/bin/ruff check landwolf tests scripts`
4. `npm run lint`
5. `.venv/bin/mypy landwolf`
6. `npm run typecheck`
7. `npm run test:unit`
8. `.venv/bin/pytest -q tests/test_studio.py`
9. `.venv/bin/pytest -q -m 'not browser'`
10. `npm run build`
11. `.venv/bin/pytest -q -m browser tests/test_studio_browser.py tests/test_studio_drive_browser.py`
12. Full browser suite when the wave changes shared Studio chrome
13. `.venv/bin/python -m build` and `.venv/bin/python scripts/check_package.py`
14. `.venv/bin/bandit -r landwolf`, `.venv/bin/pip-audit --local --skip-editable`,
    `npm audit --audit-level=moderate`, and `npm run secrets`
15. `git diff --check` and `git status --short`

Add focused tests for each wave. Do not treat a skipped browser, a missing
Playwright install, or an unrun PostgreSQL check as Passed.

## Audit return packet

Paste this back, filled in, when asking for review:

```text
Studio gap audit return
Branch:
Pull request:
Waves completed:
Waves not started:
Commit:

Behavior claimed:
- Wave 1 streaming Markdown:
- Wave 1 default output budget:
- Wave 1 regenerate / in-place edit:
- Wave 2 reader endpoint:
- Wave 2 ask about page / selection:
- Wave 3 artifact pane / apply revision:
- Wave 4 IndexedDB restore / sign-out wipe:
- Wave 5 approved search / open loop:

Security claims:
- Owner check unchanged:
- Tab key still absent from web storage:
- Iframe sandbox unchanged:
- Reader SSRF cases tested:
- Search failure still blocks the model call:
- Drive browser still one approved step:

Commands and results:
- command: result

Not run:
-

Known gaps left in place:
-

Docs updated:
- app/docs/BRUTAL_STUDIO.md
- app/docs/VERIFICATION.md
- other:
```

## Review standard for the later audit

The return will be checked against this brief, the protected behavior list,
and the actual diff. A wave is closed only when the visible behavior, the
failure cases, and the tests all match. Screenshots alone are not enough.
Paid XField calls and production owner login are out of band unless the
owner runs them and reports the result.
