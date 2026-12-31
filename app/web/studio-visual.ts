import { element as el } from "./dom";
import { stepFence } from "./studio-navigation";
import type { Pane } from "./studio-pane";
import { actions, button } from "./studio-ui";

type Frame = { revision: string; image: string };
type Input = {
  action: "tap" | "drag" | "type" | "key" | "look";
  x?: number;
  y?: number;
  toX?: number;
  toY?: number;
  text?: string;
  key?: string;
};
type Launch = { action: "launch"; url: string };
export type LiveStep = Input | Launch;

function parse(reply: string, app: string): LiveStep | undefined {
  const block = reply.match(stepFence)?.[1];
  if (!block) return;
  try {
    const data = JSON.parse(block);
    const fields = Object.keys(data).sort().join(",");
    const point = (x: number, y: number) =>
      Number.isInteger(x) &&
      Number.isInteger(y) &&
      x >= 0 &&
      y >= 0 &&
      x < 1280 &&
      y < 800;
    if (
      (data.action === "launch" || data.action === "open") &&
      fields === "action,url" &&
      data.url === app
    )
      return { action: "launch", url: app };
    if (data.action === "look" && fields === "action") return data;
    if (
      data.action === "tap" &&
      fields === "action,x,y" &&
      point(data.x, data.y)
    )
      return data;
    if (
      data.action === "drag" &&
      fields === "action,toX,toY,x,y" &&
      point(data.x, data.y) &&
      point(data.toX, data.toY)
    )
      return data;
    if (
      data.action === "type" &&
      fields === "action,text" &&
      typeof data.text === "string" &&
      data.text &&
      data.text.length <= 120 &&
      !/[\p{Cc}\p{Cf}\p{Zl}\p{Zp}]/u.test(data.text)
    )
      return data;
    if (
      data.action === "key" &&
      fields === "action,key" &&
      [
        "Escape",
        "Enter",
        "ArrowDown",
        "ArrowUp",
        "ArrowLeft",
        "ArrowRight",
      ].includes(data.key)
    )
      return data;
  } catch {
    /* Malformed output has no authority. */
  }
}

function describe(step: LiveStep) {
  switch (step.action) {
    case "launch":
      return "Start an isolated browser";
    case "look":
      return "Refresh the view";
    case "type":
      return "Type “" + step.text + "” on the canvas";
    case "key":
      return "Press " + step.key + " on the canvas";
    case "tap":
      return "Click at " + step.x + ", " + step.y;
    case "drag":
      return (
        "Drag from " +
        step.x +
        ", " +
        step.y +
        " to " +
        step.toX +
        ", " +
        step.toY
      );
  }
}
export function visualBrowser(
  pane: Pane,
  request: (body: unknown, signal?: AbortSignal) => Promise<Frame | null>,
  refreshView: () => void,
) {
  const panel = el("section", "live-browser");
  panel.hidden = true;
  pane.body.prepend(panel);
  let frame: Frame | undefined;
  let channel = "";
  let active = "";
  let last: object | undefined;
  let timer = 0;
  function reset() {
    const old = frame;
    frame = last = undefined;
    active = "";
    clearTimeout(timer);
    panel.hidden = true;
    panel.replaceChildren();
    if (old)
      void request({
        channel,
        step: { action: "close", revision: old.revision },
      }).catch(() => {});
  }
  function view() {
    const image = el("img");
    image.alt = "Latest desktop browser view";
    image.src = "data:image/jpeg;base64," + frame!.image;
    return image;
  }
  async function run(step: LiveStep, owner: object, signal: AbortSignal) {
    if (step.action === "launch") {
      if (frame) throw new Error("End the current browser session first.");
      channel = crypto.randomUUID().replaceAll("-", "");
      active = step.url;
    } else if (!frame)
      throw new Error("Browser session expired. Open the app again.");
    const payload = { channel, step: { ...step, revision: frame?.revision } };
    last = undefined;
    try {
      const result = await request(payload, signal);
      if (!result || signal.aborted || !active)
        throw new Error("Browser stopped.");
      frame = result;
      last = owner;
      clearTimeout(timer);
      timer = window.setTimeout(reset, 600000);
      const image = view();
      const save = el("a", "subtle", "Save screenshot");
      save.href = image.src;
      save.download = "landwolf-browser.jpg";
      const share = button("Refresh and send", () => {}, "primary");
      share.onclick = (event) => {
        if (event.isTrusted && share.isConnected && frame === result)
          refreshView();
      };
      panel.replaceChildren(
        el("strong", "page-origin", active),
        image,
        actions(share, save, button("End session", reset, "subtle")),
        el(
          "small",
          "",
          "Refresh and send shares the current screenshot and chat draft for one reply. Sessions close after 10 minutes idle.",
        ),
      );
      panel.hidden = false;
      if (!matchMedia("(max-width: 879px)").matches) pane.show(false);
      pane.body.scrollTop = 0;
      return {
        image: image.src,
        label: "Live browser screenshot · " + active + " · " + describe(step),
      };
    } catch (e) {
      reset();
      throw e;
    }
  }
  function proposal(
    reply: string,
    app: string,
    owner: object,
    model: string,
    run: (step: LiveStep) => void,
  ) {
    const step = parse(reply, app);
    if (
      !step ||
      (step.action === "launch"
        ? !!frame
        : !frame || last !== owner || app !== active)
    )
      return;
    const expected = frame?.revision;
    const card = el("div", "drive-step live-step");
    const confirm = button("Approve and continue", () => {}, "primary");
    confirm.onclick = (event) => {
      if (!event.isTrusted || !card.isConnected) return;
      if (expected !== frame?.revision) {
        card.textContent = "This view expired. Ask for a new browser session.";
        return;
      }
      run(step);
    };
    card.append(
      el("strong", "", "Desktop browser"),
      el("p", "", describe(step) + " · " + app),
    );
    if (frame) {
      const preview = el("div", "live-preview");
      preview.append(view());
      if (step.action === "tap" || step.action === "drag") {
        const marker = document.createElementNS(
          "http://www.w3.org/2000/svg",
          "svg",
        );
        marker.setAttribute("viewBox", "0 0 1280 800");
        marker.setAttribute("aria-hidden", "true");
        const line = document.createElementNS(marker.namespaceURI, "line");
        line.setAttribute("x1", String(step.x));
        line.setAttribute("y1", String(step.y));
        line.setAttribute("x2", String(step.toX ?? step.x));
        line.setAttribute("y2", String(step.toY ?? step.y));
        marker.append(line);
        preview.append(marker);
      }
      card.append(preview);
    }
    card.append(
      actions(
        confirm,
        button("Dismiss", () => card.remove()),
      ),
      el(
        "small",
        "",
        "Runs one step and shares the new screenshot with " +
          model +
          " for one reply.",
      ),
    );
    return card;
  }
  return { run, proposal, reset };
}
