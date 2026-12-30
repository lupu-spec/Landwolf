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
4. Use **+** for UTF-8 text and source files, PNG, JPEG or WebP, or a video on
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

## Move work between tools

Use **Handoff → Export**, choose Codex or ChatGPT, add a next step and review the
editable brief. Copy it or save Markdown and paste or attach it to the destination
chat. The Open link opens the destination without adding any prompt to the URL.
A JSON transcript preserves the original text, independent of edits to the brief.
For the return trip, paste the reply or load a file in **Handoff → Import**, then
**Add to draft**. Review and send when ready. Code, Markdown and patches remain
text. Imported labels cannot set system instructions. The studio does not read
another account's sessions, run commands, apply patches or silently sync.

Tab history is held in memory. A handoff includes text file contents, prompts
and answer text. It omits binary files, media links, system settings and key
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
