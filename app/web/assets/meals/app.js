"use strict";
const { A, B, R, cats, goods, days } = db;
const slots = [
    "Breakfast",
    "Morning snack",
    "Lunch",
    "Afternoon snack",
    "Dinner",
  ],
  types = ["Breakfast", "Lunch", "Dinner", "Snacks"],
  bounds = [
    [1, 10],
    [11, 20],
    [21, 32],
    [33, 44],
  ],
  category = [0, 3, 1, 3, 2];
const $ = (q) => document.querySelector(q),
  dialog = $("dialog"),
  main = $("main"),
  key = "lw.meals.v1";
const icons = {
  plan: "M4 5h16v16H4z M8 3v4m8-4v4M4 10h16M8 14h2m4 0h2m-8 3h2",
  book: "M12 6Q7 3 2 5v14q5-2 10 1 5-3 10-1V5q-5-2-10 1v14",
  shop: "M2 4h3l3 12h11l3-9H6M10 20h.2M18 20h.2",
  swap: "M3 8h17l-4-4M21 16H4l4 4",
  close: "M5 5l14 14M19 5L5 19",
  pdf: "M12 2v13m-5-5 5 5 5-5M4 16v5h16v-5",
  print: "M6 8V3h12v5M6 17H3V8h18v9h-3M6 14h12v7H6zM17 11h1",
  yes: "M4 13l5 5L20 6",
  copy: "M8 8h12v13H8zM4 16V3h12",
};
function icon(k) {
  return (
    '<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="' +
    icons[k] +
    '"/></svg>'
  );
}
for (const el of document.querySelectorAll("nav button"))
  el.insertAdjacentHTML("afterbegin", icon(el.dataset.do));
let state = { week: A.slice(), checked: {}, day: 0 },
  tab = "plan",
  slot = 0,
  filter = -1,
  query = "",
  timer;
function valid(id, i) {
  let [a, b] = bounds[category[i % 5]];
  return Number.isInteger(id) && (id === 0 || (id >= a && id <= b));
}
try {
  const v = JSON.parse(localStorage.getItem(key));
  if (v?.week?.length === 35 && v.week.every(valid) && days[v.day] && v.checked)
    state = v;
} catch {}
function notice(msg) {
  $("#toast").textContent = msg;
  clearTimeout(timer);
  timer = setTimeout(() => ($("#toast").textContent = ""), 2800);
}
function totals(week = state.week) {
  const t = {};
  for (let id of week)
    if (id)
      for (let [k, v] of Object.entries(R[id - 1][2]))
        t[k] = (t[k] || 0) + Math.round(v * 24);
  return t;
}
function save() {
  try {
    localStorage.setItem(key, JSON.stringify(state));
  } catch {
    notice("Changes will only last until this page closes.");
  }
}
function update(week) {
  const before = totals(),
    after = totals(week);
  for (let k in before) if (before[k] !== after[k]) delete state.checked[k];
  state.week = week;
  save();
  render();
}
function amount(k, n) {
  let w = Math.floor(n / 24),
    f = n % 24,
    d = 24;
  while (d > 1 && (f % d || 24 % d)) d--;
  let qty = [w || "", f ? f / d + "/" + 24 / d : ""].filter(Boolean).join(" ");
  let unit = goods[k][1];
  if (n <= 24) unit = unit.replace(/s$/, "");

  return (qty + " " + unit).trim();
}
function recipe(id) {
  let [name, time, ing, steps] = R[id - 1];
  return {
    name,
    time,
    steps: steps.split("|"),
    items: Object.entries(ing).map(([k, v]) => {
      let a = goods[k][0].toLowerCase();
      if (v === 1 && ["eg", "ba", "ca", "po", "sp"].includes(k))
        a = a.slice(0, -1);
      return (v === 0.125 ? "2 tbsp" : amount(k, Math.round(v * 24))) + " " + a;
    }),
  };
}
function photo(id, hero = false) {
  return (
    '<img class="photo ' +
    (hero ? "hero" : "") +
    '" src="/assets/meals/' +
    id +
    '.webp" alt="" ' +
    (hero ? "" : 'loading="lazy"') +
    ">"
  );
}
const button = (action, label, symbol = "", cls = "") =>
  '<button class="' +
  cls +
  '" data-do="' +
  action +
  '">' +
  (symbol ? icon(symbol) : "") +
  label +
  "</button>";
const exportsFor = (kind, label = "") =>
  '<div class="tools">' +
  button("pdf:" + kind, label + "PDF", "pdf") +
  button("print:" + kind, "Print" + (label ? " cards" : ""), "print") +
  "</div>";
const at = () => state.day * 5 + slot;
function detail(id, add = false) {
  if (!id)
    return (
      '<div class="empty">No meal selected. ' +
      button("swap:" + slot, "Choose recipe") +
      "</div>"
    );
  let { name, time, items, steps } = recipe(id);
  return (
    photo(id, true) +
    '<div class="body"><h2>' +
    name +
    "</h2><small>" +
    time +
    " minutes · Serves 2</small><h3>Ingredients</h3><ul>" +
    items.map((a) => "<li>" + a + "</li>").join("") +
    "</ul><h3>Directions</h3><ol>" +
    steps.map((a) => "<li>" + a + "</li>").join("") +
    "</ol>" +
    (add ? button("add:" + id, "Add to meal plan", "", "dark full") : "") +
    exportsFor(id) +
    "</div>"
  );
}
function plan() {
  let menu =
    state.week.join() == A.join()
      ? "A"
      : state.week.join() == B.join()
        ? "B"
        : "custom";
  return (
    '<div class="bar"><h1>Weekly meal plan</h1><div class="tools"><select aria-label="Weekly menu" id="preset">' +
    (menu === "custom"
      ? "<option disabled selected>Custom week</option>"
      : "") +
    '<option value="A">Menu A</option><option value="B" ' +
    (menu === "B" ? "selected" : "") +
    '>Menu B</option><option value="blank">Clear week</option></select>' +
    button("shop", "Shopping list", "shop", "dark") +
    '</div></div><div class="daybar">' +
    days
      .map((d, i) =>
        button(
          "day:" + i,
          '<span class="long">' +
            d +
            '</span><span class="short">' +
            d.slice(0, 3) +
            "</span>",
          "",
          state.day === i ? "dark" : "",
        ),
      )
      .join("") +
    '</div><div class="split"><div>' +
    slots
      .map((s, i) => {
        let id = state.week[state.day * 5 + i],
          r = R[id - 1];
        return (
          '<div class="row ' +
          (i === slot ? "selected" : "") +
          '">' +
          button(
            (id ? "open:" : "swap:") + i,
            (id ? photo(id) : "") +
              "<span><small>" +
              s +
              "</small><strong>" +
              (r ? r[0] : "Choose recipe") +
              "</strong>" +
              (r ? "<small>" + r[1] + " min</small>" : "") +
              "</span>",
            "",
            "open",
          ) +
          '<button class="quiet" data-do="swap:' +
          i +
          '" aria-label="Change ' +
          s +
          '">' +
          icon("swap") +
          "<span>Change</span></button></div>"
        );
      })
      .join("") +
    '<div class="below tools">' +
    button("pdf:week", "Weekly cards PDF", "pdf") +
    button("print:week", "Print cards", "print") +
    button("print:plan", "Print menu", "print") +
    '</div><p class="note">Each recipe serves two. Changes update the shopping list for the entire week.</p></div><div class="right">' +
    detail(state.week[at()]) +
    "</div></div>"
  );
}
function tiles() {
  return (
    R.map(([a, b], i) => {
      let id = i + 1;
      return (filter < 0 ||
        (id >= bounds[filter][0] && id <= bounds[filter][1])) &&
        a.toLowerCase().includes(query.trim().toLowerCase())
        ? button(
            "view:" + id,
            photo(id) +
              "<strong>" +
              a +
              "</strong><small>" +
              b +
              " minutes</small>",
            "",
            "tile",
          )
        : "";
    }).join("") || "No matching recipes."
  );
}
function book() {
  return (
    '<div class="bar"><h1>Recipes</h1>' +
    exportsFor("all", "All cards ") +
    '</div><div class="tools filter"><input type="search" placeholder="Search 44 recipes" aria-label="Search recipes"><select id="category" aria-label="Meal type"><option value="-1">All recipes</option>' +
    types
      .map(
        (t, i) =>
          '<option value="' +
          i +
          '" ' +
          (filter === i ? "selected" : "") +
          ">" +
          t +
          "</option>",
      )
      .join("") +
    '</select></div><div class="grid">' +
    tiles() +
    "</div>"
  );
}
function sections() {
  let t = totals();
  return cats
    .map(([title, keys]) => [
      title,
      keys
        .split(" ")
        .filter((k) => t[k])
        .map((k) => [k, goods[k][0], amount(k, t[k])]),
    ])
    .filter((s) => s[1].length);
}
function shop() {
  let groups = sections();
  return (
    '<div class="bar"><h1>Shopping list</h1><div class="tools">' +
    button("copy", "Copy", "copy") +
    exportsFor("shop") +
    "</div></div>" +
    (groups.length
      ? '<div class="line"><strong id="progress"></strong>' +
        button("uncheck", "Uncheck all", "", "quiet") +
        '</div><p class="note">Full week for two. Quantities are for raw meat, dry grains and drained fruit. Round up to the next package size.</p><div class="sheet">' +
        groups
          .map(
            ([title, items]) =>
              '<div class="group"><h3>' +
              title +
              "</h3>" +
              items
                .map(
                  ([k, a, v]) =>
                    '<label><input type="checkbox" data-key="' +
                    k +
                    '" ' +
                    (state.checked[k] ? "checked" : "") +
                    "><span>" +
                    a +
                    "</span><b>" +
                    v +
                    "</b></label>",
                )
                .join("") +
              "</div>",
          )
          .join("") +
        "</div>"
      : '<p class="note">Choose a recipe to start your shopping list.</p>' +
        button("plan", "Choose meals"))
  );
}
function progress() {
  let keys = Object.keys(totals()),
    left = keys.filter((k) => !state.checked[k]).length;
  $("#count").textContent = left;
  if ($("#progress"))
    $("#progress").textContent = left + " of " + keys.length + " items left";
}
function render() {
  for (const b of document.querySelectorAll("nav button")) {
    b.classList.toggle("active", b.dataset.do === tab);
    if (b.dataset.do === tab) b.setAttribute("aria-current", "page");
    else b.removeAttribute("aria-current");
  }
  main.innerHTML =
    { plan, book, shop }[tab]() +
    "<details><summary>About these recipes</summary><p>Use your care team’s diet instructions and choose foods you tolerate. The food images are AI illustrations. Follow the ingredient lists for preparation.</p><p>This planner saves changes in this browser only.</p></details>";
  if (tab === "book") $("input[type=search]").value = query;
  progress();
}
function modal(title, html) {
  $("#modal").innerHTML =
    '<div class="modalbar line"><strong>' +
    title +
    "</strong>" +
    button("close", "Close", "close", "quiet") +
    "</div>" +
    html;
  if (!dialog.open) dialog.showModal();
  dialog.scrollTop = 0;
}
function swap(i) {
  slot = i;
  let [a, b] = bounds[category[i]],
    sel = state.week[at()];
  modal(
    days[state.day] + " · " + slots[i],
    '<div class="choices">' +
      Array.from({ length: b - a + 1 }, (_, j) => {
        let id = a + j;
        return button(
          "pick:" + id,
          photo(id) +
            "<span><strong>" +
            R[id - 1][0] +
            "</strong><small>" +
            R[id - 1][1] +
            " min</small></span>" +
            (sel === id ? icon("yes") : ""),
          "",
          "choice " + (sel === id ? "active" : ""),
        );
      }).join("") +
      button("pick:0", "Skip this meal", "", "full") +
      "</div>",
  );
}
function pick(id) {
  let w = state.week.slice();
  w[at()] = id;
  dialog.close();
  update(w);
}
function target(id) {
  let c = bounds.findIndex(([a, b]) => id >= a && id <= b);
  modal(
    "Add " + R[id - 1][0],
    '<div class="choices"><p class="note">Choose a meal to replace.</p>' +
      days
        .map((d, j) =>
          category
            .map((v, i) => {
              let k = j * 5 + i;
              return v === c
                ? button(
                    "put:" + id + ":" + k,
                    "<span><strong>" +
                      d +
                      (c === 3 ? (i === 1 ? " AM" : " PM") : "") +
                      "</strong><small>" +
                      (R[state.week[k] - 1]?.[0] || "Empty") +
                      "</small></span>",
                    "",
                    "choice",
                  )
                : "";
            })
            .join(""),
        )
        .join("") +
      "</div>",
  );
}
function documents(kind) {
  if (kind === "shop")
    return sections().map(([title, items]) => [
      title,
      items.map(
        ([k, a, v]) => (state.checked[k] ? "[x] " : "[ ] ") + a + "   " + v,
      ),
    ]);
  if (kind === "plan")
    return days.map((d, j) => [
      d,
      slots.map(
        (s, i) => s + " - " + (R[state.week[j * 5 + i] - 1]?.[0] || "Skipped"),
      ),
    ]);
  const ids =
    kind === "week"
      ? [...new Set(state.week.filter(Boolean))]
      : kind === "all"
        ? R.map((r, i) => i + 1)
        : [Number(kind)];
  return ids.map((id) => {
    let r = recipe(id);
    return [
      String(id).padStart(2, "0") + ". " + r.name,
      [
        r.time + " minutes    /    2 servings",
        ...r.items.map((a) => "• " + a),
        ...r.steps.map((s, i) => i + 1 + ". " + s),
      ],
    ];
  });
}
function paper(kind) {
  let list = documents(kind);
  if (!list.length) return false;
  $("#paper").className = kind;
  $("#paper").innerHTML = list
    .map(
      ([title, lines]) =>
        "<article><h2>" +
        title +
        "</h2>" +
        lines.map((l) => "<p>" + l + "</p>").join("") +
        "</article>",
    )
    .join("");
  return true;
}
function loadPdf() {
  if (window.PDFLib) return Promise.resolve();
  return new Promise((resolve, reject) => {
    let script = document.createElement("script");
    script.src = "/assets/meals/pdf-lib.min.js";
    script.onload = resolve;
    script.onerror = reject;
    document.head.appendChild(script);
  });
}
async function pdf(kind) {
  let list = documents(kind);
  if (!list.length) return notice("Choose a recipe first.");
  await loadPdf();
  const doc = await PDFLib.PDFDocument.create(),
    font = await doc.embedFont("Helvetica"),
    bold = await doc.embedFont("Helvetica-Bold");
  let page,
    shopList = kind === "shop";
  if (shopList) {
    page = doc.addPage([612, 792]);
    page.drawText("Shopping list", { x: 38, y: 728, font: bold, size: 22 });
    page.drawText(
      "Weekly totals for two. Meat and grains are measured before cooking.",
      { x: 38, y: 704, font, size: 11 },
    );
  }
  let sy = 662,
    col = 0;
  for (let [i, [title, lines]] of list.entries()) {
    if (shopList) {
      if (sy - 30 - lines.length * 27 < 36) {
        col++;
        sy = 662;
      }
      let x = 38 + col * 276;
      page.drawText(title, { x, y: sy, font: bold, size: 14 });
      sy -= 27;
      for (let line of lines) {
        let [a, v] = line.slice(4).split("   ");
        page.drawRectangle({
          x,
          y: sy - 1,
          width: 10,
          height: 10,
          color: PDFLib.rgb(1, 1, 1),
          borderColor: PDFLib.rgb(0, 0, 0),
          borderWidth: 0.8,
        });
        if (line.startsWith("[x]"))
          page.drawText("x", { x: x + 2, y: sy + 1, font, size: 11 });
        page.drawText(a, { x: x + 16, y: sy, font, size: 10.5 });
        page.drawText(v, {
          x: x + 255 - font.widthOfTextAtSize(v, 10.5),
          y: sy,
          font: bold,
          size: 10.5,
        });
        sy -= 27;
      }
      sy -= 19;
      continue;
    }
    if (i % 2 === 0) page = doc.addPage([612, 792]);
    let y = 719 - (i % 2) * 368;
    page.drawRectangle({
      x: 36,
      y: y - 311,
      width: 540,
      height: 342,
      color: PDFLib.rgb(1, 1, 1),
      borderColor: PDFLib.rgb(0, 0, 0),
      borderWidth: 0.7,
    });
    page.drawText(title, { x: 55, y, font: bold, size: 18 });
    y -= 23;
    for (let [j, line] of lines.entries()) {
      let chunk = "";
      if (/^\d+\./.test(line)) y -= 6;
      for (let word of line.split(" ")) {
        if (font.widthOfTextAtSize(chunk + " " + word, 12) > 492) {
          page.drawText(chunk, { x: 55, y, font, size: 12 });
          chunk = "";
          y -= 16;
        }
        chunk += (chunk ? " " : "") + word;
      }
      page.drawText(chunk, { x: 55, y, font, size: 12 });
      y -= j ? 17 : 24;
    }
  }
  let url = URL.createObjectURL(
      new Blob([await doc.save()], { type: "application/pdf" }),
    ),
    a = document.createElement("a");
  a.href = url;
  a.download = shopList
    ? "Shopping-list.pdf"
    : list.length === 1
      ? list[0][0].slice(4) + ".pdf"
      : "Recipe-cards.pdf";
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 60000);
}
document.addEventListener("click", async (e) => {
  let btn = e.target.closest("[data-do]");
  if (!btn) return;
  let [act, arg, j] = btn.dataset.do.split(":"),
    i = Number(arg);
  if (["plan", "shop", "book"].includes(act)) {
    tab = act;
    render();
    scrollTo(0, 0);
    return;
  }
  switch (act) {
    case "day":
      state.day = i;
      save();
      render();
      break;
    case "open":
      slot = i;
      if (matchMedia("(max-width:760px)").matches)
        modal(slots[i], detail(state.week[at()]));
      else render();
      break;
    case "view":
      modal("Recipe " + i, detail(i, true));
      break;
    case "close":
      dialog.close();
      break;
    case "swap":
      swap(i);
      break;
    case "pick":
      pick(i);
      break;
    case "add":
      target(i);
      break;
    case "put":
      state.day = Math.floor(j / 5);
      slot = j % 5;
      tab = "plan";
      pick(i);
      scrollTo(0, 0);
      break;
    case "uncheck":
      state.checked = {};
      save();
      render();
      break;
    case "copy": {
      let txt = documents("shop")
        .map(([a, b]) => [a, ...b].join("\n"))
        .join("\n\n");
      if (!txt) return notice("Choose a recipe first.");
      try {
        await navigator.clipboard.writeText(txt);
        notice("Shopping list copied");
      } catch {
        modal(
          "Copy shopping list",
          '<textarea class="full" rows="16" readonly></textarea>',
        );
        $("textarea").value = txt;
        $("textarea").select();
      }
      break;
    }
    case "pdf":
      btn.disabled = true;
      try {
        await pdf(arg);
      } catch {
        notice("Could not download. Use Print and choose Save as PDF.");
      } finally {
        btn.disabled = false;
      }
      break;
    case "print":
      if (paper(arg)) window.print();
      else notice("Choose a recipe first.");
      break;
  }
});
document.addEventListener("change", (e) => {
  let el = e.target;
  if (el.id === "preset") {
    if (confirm("Replace all seven days and reset grocery checkmarks?")) {
      state.checked = {};
      state.day = slot = 0;
      update(el.value === "blank" ? Array(35).fill(0) : db[el.value].slice());
    } else render();
  }
  if (el.id === "category") {
    filter = +el.value;
    $(".grid").innerHTML = tiles();
  }
  if (el.dataset.key) {
    state.checked[el.dataset.key] = el.checked;
    save();
    progress();
  }
});
document.addEventListener("input", (e) => {
  if (e.target.type === "search") {
    query = e.target.value;
    $(".grid").innerHTML = tiles();
  }
});
dialog.addEventListener("click", (e) => {
  if (e.target === dialog) dialog.close();
});
window.addEventListener("beforeprint", () => {
  if (!$("#paper").innerHTML)
    paper(tab === "shop" ? "shop" : tab === "book" ? "all" : "plan");
});
window.addEventListener("afterprint", () => $("#paper").replaceChildren());
render();
