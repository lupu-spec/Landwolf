// This isolated script only runs in the top-level production Studio.
const session = crypto.randomUUID();
const report = (data) =>
  document.dispatchEvent(
    new CustomEvent("landwolf-tab", { detail: JSON.stringify(data) }),
  );
chrome.runtime.onMessage.addListener((data, sender, respond) => {
  if (sender.id !== chrome.runtime.id || location.pathname !== "/studio")
    return;
  if (data.type === "ready") respond({ session });
  else if (data.session === session) {
    report(data);
    respond({ ok: true });
  }
});
document.addEventListener("landwolf-drive", async (event) => {
  try {
    const action = JSON.parse(event.detail);
    const reply = await chrome.runtime.sendMessage({
      type: "drive",
      session,
      action,
    });
    report({
      ...reply,
      requestId: action.requestId,
      error: !reply || reply.error,
    });
  } catch {
    report({ error: true });
  }
});
window.addEventListener("pagehide", () => {
  chrome.runtime
    .sendMessage({ type: "drive", session, action: { action: "stop" } })
    .catch(() => {});
});
