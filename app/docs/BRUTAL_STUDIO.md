# LandWolf AI Studio for L91

Choose **LandWolf AI Studio** at [LandWolf](https://landwolf.ai/) and sign in
with the L91 owner account. You can also use **L91 CRM → Open LandWolf AI
Studio** or visit [/studio](https://landwolf.ai/studio) to preselect Studio.
**LandWolf Property Search** is the default for visitors and new registrations.
If your account lacks Studio access, continue to Property Search or sign out
and use the owner account.
The application returns the signed-in LandWolf owner to the studio after login.
The server checks the same immutable owner ID as the CRM on the page and every
API request. A customer, subscriber or project connector cannot use it. A service
with no configured owner denies access. No grants, signup flow or data migration
are required.

## Connect and work

1. In [XField](https://xfield.cloud.brutal.ai/sign-in), confirm the content policy
   and create a key under Console → API keys. Media access can require the first
   card payment. Check your prepaid balance and rates before generating.
2. Choose **Connect API** in the sidebar. A tab key travels over HTTPS to
   LandWolf and on to XField. Closing or reloading clears it. For persistent
   access an operator can instead set the server secret `XFIELD_API_KEY` on
   the intended Render service and deploy. Server configuration takes precedence.
   Keep production credentials out of staging, screenshots and chat.
3. Choose a model from the top left or **Model library**. The arrow alongside
   each model opens its official instructions and code. Chat defaults to
   Kimi K3.1 Pro when present. The initial limit is 8,192 output tokens or the
   model limit if lower, including reasoning.
   Output settings apply per model in this browser. Increase the output budget if reasoning
   consumes the response. Switching chat models shares earlier chat turns with
   the next selected model on Send. Start a new chat for a clean context.
   Watch Markdown and citations appear as the reply arrives. Scrolling up
   pauses following. **Regenerate** replaces the last text answer using the
   selected chat model, repeating any reviewed search. Failure keeps the old
   answer. **Edit here** discards the rest of the thread and replaces the
   draft after confirmation. **Edit in new chat** and **Retry in new chat**
   preserve the original.
4. Use **+** for documents, text and code, PNG, JPEG or WebP, or a video on
   supported models. Kimi accepts MP4, MOV or WebM up to five minutes and reads
   frames only. The app limits combined attachments to 20 MB per send and the
   serialized request, including retained context, to 29 MB. A conversation can
   hold 100 messages and Studio can hold 30 conversations. Keep a handoff before
   leaving. Do not include credentials or unapproved customer information.
5. Image and video modes send a single prompt and current references. Select
   the output size, duration and other supported settings. Krea and LTX take
   trained LoRA IDs through advanced JSON, for example
   `{"loras":[{"path":"your-lora-id","scale":0.8}]}`. Krea also supports
   `characters` entries with `id` and `scale`. See the provider schema for
   additional models. Stop requests cancellation after a job ID is available.
   Check XField if the connection was interrupted. Runs can still incur charges.
   Open and save results promptly. Signed links expire after an hour and
   **Refresh result** requests new links for the current session.

## Search the web

In Chat, turn on **Web** with the globe next to the output controls. Enter a
question, then review the search terms in the separate field. You can shorten
the query, remove names, or choose **News** for current headlines. A query
alone also works. Search applies to one message, then switches off. Each chat
model can use it without a separate search key.

The search service receives the terms shown in that field. Web uses Bing
search RSS. News uses Google News RSS. Keep private details out of the terms.
The model receives the usual conversation and attachments plus up to six search
results. The assistant can cite these with numbered links. Expand **Sources** to
compare the titles, excerpts and links with the answer. The links also travel
with Copy and handoffs. Check the original articles for details. The search
feeds provide snippets or headlines and can miss relevant information. Studio
does not open those pages on its own.

If search fails, Studio keeps your draft and files and stops before sending
the question to the model. Edit the terms, retry or switch off the globe.
Wolf-themed lines appear while the model responds. Use **Stop generation**
to interrupt a request. **Edit in new chat** lets you change a previous
question and its files. **Retry in new chat** submits that turn with the
current model and its settings. Either action keeps the original conversation.

## Work with documents

Choose **Documents** in the sidebar to write a document or reopen files from
the current chat. You can also use **+**, drag files into Studio or paste a
file into the prompt. Select a file chip to review its contents and use its
remove button to exclude it. **Replace attachment** substitutes the edited
text for the pending file. Replacing a file leaves the original on your device.

- PDF extraction reads selectable text from up to 200 pages. For scanned pages,
  attach an image to a vision model or run OCR before uploading.
- DOCX, XLSX, PPTX and OpenDocument text, spreadsheet and presentation files
  open as text. Excel uses stored cell values. Formula recalculation, embedded
  images, complex layouts and date formatting can be missing. Check the extracted
  text, including sheets you might not want to share. Legacy binary Office
  formats and locked documents need an unlocked export first.
- Plain text, CSV, Markdown, code and patches must be UTF-8. Plain files have a
  2 MB limit. There is a 500,000-character limit on the combined text for a turn.
  Each send accepts up to 10 files and 20 MB of file data. Models can have lower
  limits. Documents are read locally. Sending shares their extracted text with
  the chosen model. Images and videos use the model’s existing media limits.
- **Document** opens a reply in Files. **Revise with chat** targets the open
  document in the composer. Type an instruction and check the revision chip
  before Send. Direct requests such as “shorten the introduction” also
  target the visible editor. Remove the chip to send a regular message.
  The current text goes with the instruction as Markdown.
- Read the answer first. **Apply revision** accepts a complete document block
  or a Markdown rewrite with a heading and body. Ordinary discussion and
  interrupted or truncated answers have no Apply action. **Dismiss revision**
  leaves the document alone. Changes to the editor prevent a stale rewrite
  from applying. **Undo** restores the last pre-application text while the
  editor remains open. Save a copy before switching documents.
- Choose a format and
  **Save** for Word, Markdown, plain text, or **Print / PDF** through the print
  dialog. Word exports keep basic headings and paragraphs. Save a response
  table as Excel or CSV, or copy and download a fenced code block.
- **Keep in Documents** saves one of up to 20 working drafts.
  **Attach to chat** adds a Markdown copy to your pending message. Download
  important work before signing out.

## Local history and privacy

Work stays in this browser profile until sign-out or **Clear Studio data**.
LandWolf does not store Studio transcripts on its server. Studio requests
an owner-only encryption key for the active login and saves an encrypted
IndexedDB snapshot. A different login cannot decrypt it. Signing out, losing
the owner session or confirming Clear Studio data removes the local database.
Other open Studio tabs close their database connection and reload. Clear
also disconnects the tab key. An offline or closed browser cannot detect
revocation until the next session check.

Reload restores chats, pending text and files, document drafts and the active
editor, selected catalog models, search terms, ordinary output settings and
the dock. Browser restores the public address without its query or fragment.
Choose Go to load it again. Pop-outs do not reopen automatically. Use one
Studio tab at a time. Concurrent edits are not merged.

The snapshot excludes the API key, CSRF token, helper connection, system
prompt, advanced JSON, pending approvals, generated media and result links.
Use **Connect API** again after reload unless a server key is configured.
Use **Refresh result** to request new links. Shared browser text and uploaded
files are part of the conversation. Never enter production secrets or CRM
records. A handoff or download remains separate from local history.

The 32 MiB encoded limit includes document drafts and attachments. Studio
prioritizes the active chat and recent conversations that fit. The footer
names chats left out of storage. They remain in the open tab for export.
Storage can be unavailable or evicted by the browser. Wait for the reply
to finish and **Saved locally** to appear before reloading. Studio asks
the browser to warn before leaving during a write. The browser may suppress
the warning, especially on mobile. In-flight generation, unsaved writes and local Undo
are not resumable.


## Work beside chat

Select **Files** or **Browser** in the header. Drag the divider or focus it
and use the left and right arrows. On smaller screens the active pane fills
the window. Use the diagonal arrow to pop it out and the panel icon to dock
it again. You can put Files and Browser in separate windows and keep chat
open. Closing a pane keeps its work in the tab but ends revision Undo.
Reloading closes the pop-outs and restores one docked pane.

**Files** includes drafts, attachments and text replies in the current
conversation. Open a file to work in the editor. Drop another file on the
pane or select **Add files**. **Attach to chat** adds a copy to the draft.

**Browser** opens links from **View in Browser**, searches Web or News
without calling a model, and previews public HTTPS addresses. Its history
covers the addresses and searches you open in the pane. The site controls
whether it can be framed. The preview is sandboxed and cannot read your
other tabs. Choose **Open in Chrome**, **Open in Edge** or **Open in Safari**
for a normal tab in the current profile. Other profiles and private windows
have separate sign-ins. LandWolf does not import cookies or passwords.

**Reader** uses a separate public request from LandWolf when you open a
site or source. Avoid private or signed addresses. The server sends no
cookies or key, validates and pins public DNS results at every hop, and
allows up to three redirects within ten seconds. It accepts uncompressed
HTML and plain text up to 1 MB and displays up to 30,000 characters. It
does not execute scripts. Sites that require sign-in, scripts, compression
or anti-bot checks may have no extract.

Reader opens automatically for detected framing restrictions, errors or
a slow preview. A cross-origin frame can report a load even if blank.
Switch to **Reader** manually in that case. **Ask about this page** or
**Ask about selection** attaches text, title and final address without the
query or fragment. Review the attachment before Send. **Add link to chat**
includes the original address, including its query.

## Steer the browser from chat

Paste a public GitHub address into a new Chat and choose **Open and send**.
[Browse from a prompt](STUDIO_BROWSER.md) explains public repository navigation,
the optional one-reply continuation and the separate visual browser worker.

A chat that has used Web or shared Browser material can propose **search**
or **open** on a later reply. Read the exact terms or HTTPS address in the
card before choosing **Approve step**. Dismiss closes it. An approved search
sends those terms to Bing and shows the results in Browser. An approved open
requests Reader text, displays it and attaches it for the next Send. It does
not open the site in your signed-in browser. Failed reads leave the draft
alone. **Approve step** never sends a follow-up model request. In a chat started
with a browser instruction, **Approve and continue** explicitly requests one
follow-up reply with the public result. Click an HTTPS
citation to open the source in the pane.

For authenticated pages and tab control, use the optional helper.

1. Expand **Browser → Drive browser**. Paste or drop selected text, or
   review the displayed search excerpts. The site preview cannot supply
   a private page’s text automatically. For a live tab, connect the optional
   helper below. Check the text, address and included control labels.
2. Choose **Use in chat**. You can attach a second page or a file before
   sending. Ask a chat model a question or give an instruction such as
   “Find the zoning map and compare the legend with my parcel notes.”
   The model receives only the reviewed browser material alongside the
   normal chat context. It can propose one action at a time. A model may
   answer in prose instead. Only recognized steps have an approval button.
3. Check the destination and proposed action. **Approve step** runs one
   action. Review the result in Browser. Use **Use in chat** to attach
   search results or a helper view.
   **Approve and continue** on a connected tab also shares the next visible
   view and controls with the same model for one more billable reply.
   The next step still needs approval. Changes to the chat or pending draft
   can stop continuation. **Dismiss** leaves the page alone.
4. Searches and opening HTTPS addresses use the Studio pane. Click, fill
   and scroll act on a connected tab. The helper reads a bounded view of
   top-level text and up to 40 supported controls. It skips form values,
   limits typing to short text and search fields, and filters common
   sensitive controls. This cannot identify every consequential action.
   Never connect sensitive pages. Check actions before approval. A site may
   block a synthetic click or update slowly. Use **Read tab** to refresh.
   A page change or lost connection can interrupt the result after an action
   has run. Check the actual tab before retrying.
5. **Disconnect** ends the link. It also expires after 30 minutes. Connect
   again after crossing sites or reloading Studio. Shared text remains in
   the chat and can be included in handoffs. Review exports carefully.

### Connect one tab

On desktop Chrome or Edge, download the [LandWolf Browser helper](https://landwolf.ai/assets/landwolf-browser.zip).
Unzip it and use **Extensions → Developer mode → Load unpacked** to select
the extracted folder. Reload Studio. Open one signed-in Studio tab and a
separate HTTPS site in the same browser window. On that site, select
**LandWolf Browser → Connect tab**. Return to Studio to review the view.
The helper targets the production Studio only. Its permissions cover the
Studio site, the one tab activated by the user, script execution there and
session storage for the temporary connection. No background page crawling.

Safari can open signed-in sites, share pasted selections and use the Studio
pane without a helper. Direct control requires a signed Safari Web Extension.
The [Safari source](https://landwolf.ai/assets/landwolf-safari-source.zip)
is converter input. On a Mac with Xcode, unzip the folder and run
`xcrun safari-web-extension-converter /path/to/extracted-folder`. Select a
signing team, build the app and enable the extension in Safari. This source
has not been signed, published or tested on an Apple device.

## Move work between tools

Use **Handoff → Export**, choose Codex or ChatGPT, add a next step and review the
editable brief. Copy it or save Markdown and paste or attach it to the destination
chat. The Open link opens the destination without adding any prompt to the URL.
A JSON transcript preserves the original text, independent of edits to the brief.
For the return trip, paste the reply or load a file in **Handoff → Import**, then
**Add to draft**. Review and send when ready. Code, Markdown and patches remain
text. Imported labels cannot set system instructions. The studio does not read
another account's sessions, run commands, apply patches or silently sync.

A handoff includes extracted document text, prompts,
search citations and answer text. It omits binary files, media links, system settings and key
fields. Check the text for sensitive content before sharing. Exported copies
remain on your device or in the receiving service. LandWolf does not persist
studio chat history, API input or results in its database. It retains existing
authentication and rate limit records. [XField data handling](https://brutal.ai/en/models/docs/data-handling)
and [acceptable use](https://brutal.ai/en/models/acceptable-use) apply.

## Integration reference

The [model index](https://brutal.ai/en/models) and individual pages document ten
live text endpoints, two image models and five video endpoints including both
Wan modes. The offline list shows these published choices. Kimi K3.2 Flash,
Mistral 5 Flash and Inkling 2 Mini are announced. Qwen3 235B and Mistral Small
4 119B require reserved access. Authenticated discovery determines what can run,
including newly available IDs. Qwen Image Edit requires discovery by name.

- [Catalog](https://brutal.ai/en/models/docs/models) uses GET /models and separate
  kind=image and kind=video queries. The application retains one key fingerprint
  and catalog for five minutes. Refresh from the library after access changes.
- [Streaming](https://brutal.ai/en/models/docs/streaming) and
  [reasoning](https://brutal.ai/en/models/docs/reasoning) use Chat Completions.
  Only answer deltas, finish notices and token counts reach the browser.
- [Media](https://brutal.ai/en/models/docs/images-and-video) uses the queue,
  status, result and cancel endpoints. URLs for API calls are rebuilt under
  the fixed XField origin. There are no automatic resubmissions.
- [Codex provider documentation](https://brutal.ai/en/models/docs/codex)
  describes a separate CLI provider. Studio handoffs do not change CLI settings.
