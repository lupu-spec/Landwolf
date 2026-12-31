import { byId, element as el } from "./dom";
import { button, icon } from "./studio-ui";

// One dock beside chat. Either tool can also live in its own, same-origin window.
const dock: { active?: Pane } = {};
const narrow = matchMedia("(max-width: 879px)");
function layout() {
  const cover = Boolean(dock.active && narrow.matches);
  document.body.classList.toggle("docked", !!dock.active);
  byId("rail").inert = cover;
  document.querySelector("main")!.inert = cover;
}
narrow.addEventListener("change", () => {
  if (dock.active) layout();
});

export class Pane {
  readonly node = el("section", "studio-pane");
  readonly body = el("div", "pane-body");
  readonly note = el("div", "pane-note");
  readonly heading = el("h2");
  private readonly trigger: HTMLButtonElement;
  private readonly detach: HTMLButtonElement;
  private readonly handle = el("div", "pane-handle");
  private popup?: Window;
  private readonly name: string;
  private readonly check: () => void;
  private destroyed = false;
  constructor(name: "Files" | "Browser", check: () => void) {
    this.name = name;
    this.check = check;
    const id = name.toLowerCase();
    this.trigger = byId("show-" + id);
    this.node.id = id + "-pane";
    this.node.hidden = true;
    this.node.ariaLabel = name;
    this.trigger.setAttribute("aria-controls", this.node.id);
    this.trigger.onclick = () =>
      dock.active === this ? this.hide() : this.show();
    const top = el("div", "pane-top");
    this.heading.textContent = name;
    this.heading.tabIndex = -1;
    this.detach = button("", () => (this.popup ? this.dock() : this.popout()));
    this.detach.append(icon("go"));
    this.detach.title = this.detach.ariaLabel = "Pop out " + name;
    const close = button("", () => this.hide());
    close.append(icon("close"));
    close.title = close.ariaLabel = "Close " + name;
    this.note.setAttribute("role", "status");
    top.append(
      icon(id === "files" ? "file" : "globe"),
      this.heading,
      this.detach,
      close,
    );
    this.node.append(this.handle, top, this.body, this.note);
    this.node.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && !e.defaultPrevented) this.hide();
    });
    document.body.append(this.node);
    this.resizer();
  }
  private resizer() {
    const h = this.handle;
    h.tabIndex = 0;
    h.setAttribute("role", "separator");
    h.setAttribute("aria-orientation", "vertical");
    h.setAttribute("aria-valuenow", "38");
    h.ariaLabel = "Resize " + this.name;
    const change = (px: number) => {
      const limit = window.innerWidth - 460;
      const width = Math.max(340, Math.min(limit, px));
      this.node.style.setProperty("--pane-width", Math.round(width) + "px");
      report();
    };
    // This element moves between documents. Observe the parent window
    // and explicit divider changes without tying it to a document's layout loop.
    const report = () => {
      if (this.node.hidden || this.popup) return;
      const width = this.node.clientWidth;
      if (width)
        h.setAttribute(
          "aria-valuenow",
          String(Math.min(100, Math.round((width / window.innerWidth) * 100))),
        );
    };
    this.node.addEventListener("paneopen", report);
    window.addEventListener("resize", report);
    h.onkeydown = (e) => {
      if (e.key === "ArrowLeft" || e.key === "ArrowRight") {
        e.preventDefault();
        change(this.node.offsetWidth + (e.key === "ArrowLeft" ? 32 : -32));
      }
    };
    h.onpointerdown = (e) => {
      h.setPointerCapture(e.pointerId);
      this.node.classList.add("drag-resize");
    };
    h.onpointermove = (e) => {
      if (h.hasPointerCapture(e.pointerId))
        change(window.innerWidth - e.clientX);
    };
    h.onlostpointercapture = () => this.node.classList.remove("drag-resize");
  }
  show(reopen = true) {
    if (this.destroyed) return;
    document.body.classList.remove("open");
    if (this.popup && !this.popup.closed) {
      this.popup.focus();
      return;
    }
    if (dock.active && dock.active !== this) dock.active.hide(false);
    dock.active = this;
    this.trigger.setAttribute("aria-expanded", "true");
    this.node.hidden = false;
    layout();
    if (reopen) this.node.dispatchEvent(new Event("paneopen"));
    this.heading.focus();
  }
  hide(focus = true) {
    if (this.popup) this.returnPane(false);
    if (dock.active === this) dock.active = undefined;
    this.node.hidden = true;
    this.body.querySelector("iframe")?.remove();
    if (focus) this.node.dispatchEvent(new Event("paneclose"));
    this.trigger.setAttribute("aria-expanded", "false");
    if (!this.destroyed) {
      layout();
      if (focus) this.trigger.focus();
    }
  }
  private popout() {
    const win = window.open(
      "",
      "_blank",
      "popup,width=650,height=820,resizable=yes",
    );
    if (!win) {
      this.note.textContent =
        "Allow pop-ups for LandWolf to move this pane into a window.";
      return;
    }
    // The blank window inherits the Studio CSP. Move the real controls, not a snapshot.
    win.opener = null;
    this.popup = win;
    const doc = win.document;
    doc.title = this.name + " · LandWolf AI Studio";
    doc.documentElement.lang = "en";
    // A blank pop-out has no independent URL. Reuse only the same-origin
    // Studio rules, including the print layout, in its own document realm.
    const sheet = new (win as Window & typeof globalThis).CSSStyleSheet();
    const studio = Array.from(document.styleSheets).find(
      (s) => s.href === new URL("/assets/studio.css", location.href).href,
    );
    if (!studio) {
      this.popup = undefined;
      win.close();
      this.note.textContent = "Reload Studio to restore its stylesheet.";
      return;
    }
    sheet.replaceSync(Array.from(studio.cssRules, (r) => r.cssText).join("\n"));
    doc.adoptedStyleSheets = [sheet];
    doc.body.className = "pane-window";
    doc.body.append(
      document.querySelector(".symbols")!.cloneNode(true),
      this.node,
    );
    this.detach.replaceChildren(icon("panel"));
    this.detach.title = this.detach.ariaLabel = "Dock " + this.name;
    this.trigger.removeAttribute("aria-controls");
    dock.active = undefined;
    layout();
    win.addEventListener("focus", this.check);
    win.addEventListener(
      "pagehide",
      () => {
        if (this.popup === win) this.returnPane(true);
      },
      { once: true },
    );
    win.focus();
  }
  private returnPane(closing: boolean) {
    const win = this.popup;
    this.popup = undefined;
    if (!win) return;
    win.removeEventListener("focus", this.check);
    if (!this.destroyed) {
      this.node.hidden = true;
      document.body.append(this.node);
      this.detach.replaceChildren(icon("go"));
      this.detach.title = this.detach.ariaLabel = "Pop out " + this.name;
      this.trigger.setAttribute("aria-controls", this.node.id);
      this.trigger.setAttribute("aria-expanded", "false");
    }
    if (closing && !this.destroyed)
      this.node.dispatchEvent(new Event("paneclose"));
    if (!closing && !win.closed) win.close();
  }
  private dock() {
    this.returnPane(false);
    this.show();
  }
  destroy() {
    this.destroyed = true;
    if (this.popup) this.returnPane(false);
    if (dock.active === this) dock.active = undefined;
    this.node.replaceChildren();
  }
}
