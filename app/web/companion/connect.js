const statusLine = document.querySelector("#status");
async function connect(stop = false) {
  try {
    const [tab] = await chrome.tabs.query({
      active: true,
      currentWindow: true,
    });
    if (!tab?.id) throw new Error();
    const response = await chrome.runtime.sendMessage({
      type: stop ? "stop" : "pair",
      tab: tab.id,
    });
    statusLine.textContent =
      response?.message || "Could not connect. Refresh Studio and try again.";
  } catch {
    statusLine.textContent =
      "Open Studio and choose an HTTPS page in this window.";
  }
}
document.querySelector("#pair").onclick = () => connect();
document.querySelector("#stop").onclick = () => connect(true);
chrome.tabs.query({ active: true, currentWindow: true }).then(([tab]) => {
  if (tab?.url?.startsWith("https://"))
    document.querySelector("#site").textContent = new URL(tab.url).hostname;
});
