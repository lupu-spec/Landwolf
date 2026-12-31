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
   Kimi K3.1 Pro when present with a 1,024-token budget including reasoning.
   Settings apply per model for this tab. Increase the output budget if reasoning
   consumes the response. Switching chat models shares earlier chat turns with
   the next selected model on Send. Start a new chat for a clean context.
4. Use **+** for documents, text and code, PNG, JPEG or WebP, or a video on
   supported models. Kimi accepts MP4, MOV or WebM up to five minutes and reads
   frames only. The app limits combined attachments to 20 MB per send and the
   serialized request, including retained context, to 29 MB. A conversation can
   hold 100 messages and a tab can hold 30 conversations. Keep a handoff before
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
- Use **Document** below a reply to edit and preview it. Choose a format and
  **Save** for Word, Markdown, plain text, or **Print / PDF** through the print
  dialog. Word exports keep basic headings and paragraphs. Save a response
  table as Excel or CSV, or copy and download a fenced code block.
- **Keep in this tab** saves a working draft under Documents. Up to 20 drafts
  can be reopened or removed while the tab is open. Closing an editor without
  saving discards unsaved edits. **Attach to chat** adds a Markdown copy to
  your pending message. Download a local copy before reloading or leaving.


## Move work between tools

Use **Handoff → Export**, choose Codex or ChatGPT, add a next step and review the
editable brief. Copy it or save Markdown and paste or attach it to the destination
chat. The Open link opens the destination without adding any prompt to the URL.
A JSON transcript preserves the original text, independent of edits to the brief.
For the return trip, paste the reply or load a file in **Handoff → Import**, then
**Add to draft**. Review and send when ready. Code, Markdown and patches remain
text. Imported labels cannot set system instructions. The studio does not read
another account's sessions, run commands, apply patches or silently sync.

Tab history is held in memory. A handoff includes extracted document text, prompts,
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
