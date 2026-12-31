// No background crawling. The popup grants activeTab to just the selected page.
// This function runs in an isolated world. Only the small action grammar below is accepted.
function inspectPage(origin, step) {
  if (location.origin !== origin || location.protocol !== "https:") return;
  const clean = (value) =>
    String(value || "")
      .replace(/\s+/g, " ")
      .trim();
  const restricted =
    /password|passcode|payment|credit.?card|card.?number|checkout|billing|one.time|two.factor|security.?code|otp|cvv|cvc|bank.?account|social.?security|ssn|sign.?in|log.?in|transfer|buy now|place order|purchase|delete|remove|unsubscribe|send|submit|publish|post now|confirm|authorize/i;
  const visible = (node) => {
    const r = node.getBoundingClientRect();
    const style = getComputedStyle(node);
    return (
      r.width > 0 &&
      r.height > 0 &&
      r.bottom > 0 &&
      r.top < innerHeight &&
      r.right > 0 &&
      r.left < innerWidth &&
      style.visibility === "visible" &&
      style.opacity !== "0"
    );
  };
  const url = location.origin + location.pathname;
  if (
    url.length > 2048 ||
    restricted.test(location.pathname) ||
    [
      ...document.querySelectorAll(
        'input[type=password],input[autocomplete^="cc-"],input[autocomplete="one-time-code"]',
      ),
    ].some(visible)
  )
    return;
  const items = [],
    nodes = [];
  for (const node of Array.from(
    document.querySelectorAll("a[href],button,input,[role=button]"),
  ).slice(0, 1000)) {
    if (items.length >= 40) break;
    if (
      !visible(node) ||
      node.closest(
        "[inert],[aria-hidden=true],[contenteditable], [aria-disabled=true]",
      ) ||
      node.matches(":disabled")
    )
      continue;
    const field = node instanceof HTMLInputElement;
    if (
      field &&
      (!["search", "text"].includes(node.type) ||
        node.readOnly ||
        !["", "off", "on"].includes(node.autocomplete))
    )
      continue;
    if (
      node instanceof HTMLButtonElement &&
      node.form &&
      node.type === "submit"
    )
      continue;
    const label = clean(
      node.getAttribute("aria-label") ||
        node.innerText ||
        node.labels?.[0]?.innerText ||
        node.placeholder ||
        node.title,
    ).slice(0, 100);
    if (!label || restricted.test([label, node.id, node.name].join(" ")))
      continue;
    let path = "";
    if (node instanceof HTMLAnchorElement) {
      if (
        node.origin !== origin ||
        node.download ||
        node.hasAttribute("download") ||
        (node.target && node.target !== "_self") ||
        restricted.test(node.pathname)
      )
        continue;
      path = node.pathname.slice(0, 160);
    }
    items.push({
      id: items.length + 1,
      kind: field ? "fill" : "click",
      label,
      path,
    });
    nodes.push(node);
  }
  if (step && step.action !== "read") {
    if (url !== step.url) return;
    if (step.action === "scroll" && ["down", "up"].includes(step.direction)) {
      scrollBy({
        top: innerHeight * 0.78 * (step.direction === "down" ? 1 : -1),
        behavior: "instant",
      });
    } else {
      const node = nodes[step.id - 1],
        item = items[step.id - 1];
      if (
        !node ||
        !item ||
        item.kind !== step.action ||
        item.label !== step.label ||
        item.path !== step.path
      )
        return;
      const r = node.getBoundingClientRect();
      if (
        !node.contains(
          document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2),
        )
      )
        return;
      if (step.action === "click") node.click();
      else if (
        step.action === "fill" &&
        typeof step.text === "string" &&
        step.text.length <= 240 &&
        !/[\r\n]/.test(step.text)
      ) {
        node.focus();
        Object.getOwnPropertyDescriptor(
          HTMLInputElement.prototype,
          "value",
        ).set.call(node, step.text);
        node.dispatchEvent(new Event("input", { bubbles: true }));
        node.dispatchEvent(new Event("change", { bubbles: true }));
      } else return;
    }
    return { changed: true };
  }
  const selection = document.activeElement?.closest(
    "input,textarea,select,[contenteditable]",
  )
    ? ""
    : clean(getSelection()?.toString()).slice(0, 12000);
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  let text = "",
    count = 0;
  while (walker.nextNode() && text.length < 12000 && ++count <= 6000) {
    const n = walker.currentNode,
      p = n.parentElement;
    if (
      !p ||
      p.closest(
        "input,textarea,select,script,style,noscript,template,[contenteditable],[hidden],[aria-hidden=true]",
      ) ||
      !visible(p)
    )
      continue;
    const value = clean(n.nodeValue);
    if (
      !value ||
      (p.closest("button,a,[role=button]") && restricted.test(value))
    )
      continue;
    const range = document.createRange();
    range.selectNodeContents(n);
    const rect = range.getBoundingClientRect();
    if (rect.top < innerHeight && rect.bottom > 0) text += value + "\n";
  }
  return {
    url,
    title: clean(document.title).slice(0, 160),
    text: text.slice(0, 12000),
    selection,
    items,
  };
}
const studio = "https://landwolf.ai/studio";
const store = chrome.storage.session;
async function end() {
  const { pair } = await store.get("pair");
  await store.remove("pair");
  if (pair)
    await chrome.tabs
      .sendMessage(pair.studio, { type: "end", session: pair.session })
      .catch(() => {});
}
async function run(pair, action) {
  const [frame] = await chrome.scripting.executeScript({
    target: { tabId: pair.tab },
    func: inspectPage,
    args: [pair.origin, action],
  });
  if (!frame?.result) throw new Error();
  return frame.result;
}
async function handle(data, sender) {
  if (sender.id !== chrome.runtime.id) return;
  if (sender.url === chrome.runtime.getURL("connect.html")) {
    if (data.type === "stop") {
      await end();
      return { message: "Disconnected." };
    }
    if (data.type !== "pair") return;
    const tab = await chrome.tabs.get(data.tab);
    if (
      !tab.active ||
      !tab.url?.startsWith("https://") ||
      new URL(tab.url).hostname === "landwolf.ai"
    )
      return { message: "Choose a separate HTTPS site." };
    const tabs = await chrome.tabs.query({
      windowId: tab.windowId,
      url: studio,
    });
    if (tabs.length !== 1)
      return {
        message:
          "Open exactly one signed-in Studio tab in this window, then try again.",
      };
    const receiver = tabs[0].id;
    const { session } = await chrome.tabs.sendMessage(receiver, {
      type: "ready",
    });
    if (!session) throw new Error();
    const pair = {
      tab: tab.id,
      studio: receiver,
      session,
      origin: new URL(tab.url).origin,
      expires: Date.now() + 1800000,
    };
    const page = await run(pair, { action: "read" });
    await end();
    await store.set({ pair });
    const reply = await chrome.tabs.sendMessage(receiver, {
      type: "page",
      session,
      page,
    });
    if (!reply?.ok) throw new Error();
    return {
      message:
        "Connected for up to 30 minutes. Review the page in Studio → Browser.",
    };
  }
  if (sender.url !== studio || sender.frameId !== 0 || data.type !== "drive")
    return;
  const { pair } = await store.get("pair");
  if (!pair || sender.tab?.id !== pair.studio || data.session !== pair.session)
    return { error: true };
  if (data.action.action === "stop" || Date.now() > pair.expires) {
    await end();
    return { type: "end" };
  }
  const result = await run(pair, data.action);
  if (!result.changed) return { type: "page", page: result };
  await new Promise((resolve) => setTimeout(resolve, 750));
  return { type: "page", page: await run(pair, { action: "read" }) };
}
chrome.runtime.onMessage.addListener((data, sender, reply) => {
  handle(data, sender).then(reply, () =>
    reply({
      error: true,
      message:
        "Page unavailable. Check the site, refresh Studio or reconnect this tab.",
    }),
  );
  return true;
});
chrome.tabs.onRemoved.addListener(async (id) => {
  const { pair } = await store.get("pair");
  if (pair && (pair.studio === id || pair.tab === id)) await end();
});
