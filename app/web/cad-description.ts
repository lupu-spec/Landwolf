// SPDX-License-Identifier: GPL-3.0-only
// Millimetre dimensions with editable literal controls for the CADAM customizer.
const shapes =
  /\b(l[ -]?bracket|angle bracket|bracket|tray|open[ -](?:top[ -])?box|hollow box|container|washer|spacer|ring|pipe|tube|hollow cylinder|cylinder|disc|disk|puck|cone|sphere|ball|cube|plate|plaque|sign|nameplate|block|piece of wood|board|box|cuboid|brick)\b/i;
const explicit = /^(?:\/cad\b|cad\s*[:,-]|(?:openscad|3d model)\s*:)/i;
export function cadIntent(value: string) {
  const text = value.trim().slice(0, 2048);
  if (explicit.test(text)) return true;
  if (
    /^(?:explain|what|when|where|why|how|compare|list|calculate|estimate|price)\b/i.test(
      text,
    ) ||
    /\b(?:photo|picture|image|illustration|video|drawing of|essay)\b/i.test(
      text,
    )
  )
    return false;
  if (
    /\b(?:sign[ -]?(?:in|up|out)|blocking|checkbox|check box|inbox|text box|code block|message board|dashboard|email|website|spreadsheet|domain|ip address|user interface|post office box)\b/i.test(
      text,
    )
  )
    return false;
  const request =
    /\b(?:make|create|generate|build|design|draw|print|model|render|need|want|show|give|produce|engrave|cut)\b/i.test(
      text,
    );
  return (
    /\b(?:cad model|3d (?:cad|model|printable)|openscad|stl file)\b/i.test(
      text,
    ) ||
    (request &&
      /\b(?:cad|3d|stl|gear|mechanical part|mounting flange|pyramid|dovetail|hex nut|enclosure)\b/i.test(
        text,
      )) ||
    /\d[\d./ ]*(?:mm|cm|inches|inch|in|["”″])?\s*(?:x|×|by)\s*\d[\d./ ]*(?:mm|cm|inches|inch|in|["”″])?\s*(?:x|×|by)\s*\d/i.test(
      text,
    ) ||
    (shapes.test(text) &&
      (/\d\s*(?:["”″]|mm\b|cm\b|inch|x\s*\d|×|by\s+\d)/i.test(text) ||
        request ||
        /\b(?:wooden|engraved|engraving|hollow|diameter|thick|mounting|holes?|says|saying|labelled)\b/i.test(
          text,
        )))
  );
}
type Shape =
  | "block"
  | "plate"
  | "cube"
  | "tray"
  | "bracket"
  | "sphere"
  | "cylinder"
  | "tube"
  | "washer"
  | "cone";
type Part = {
  kind: Shape;
  x: number;
  y: number;
  z: number;
  bore: number;
  wall: number;
  holes: number;
  hole: number;
  radius: number;
  inset: number;
  label: string;
  depth: number;
  color: string;
  unit: number;
};
export type Design = { title: string; source: string; part?: Part };
const defaults: Record<Shape, [number, number, number]> = {
  block: [120, 40, 20],
  plate: [100, 60, 5],
  cube: [30, 30, 30],
  tray: [120, 80, 30],
  bracket: [60, 40, 50],
  sphere: [40, 40, 40],
  cylinder: [30, 60, 0],
  tube: [32, 80, 0],
  washer: [30, 10, 3],
  cone: [40, 60, 0],
};
const palette: Record<string, string> = {
  wood: "#C58C58",
  wooden: "#C58C58",
  oak: "#B98252",
  walnut: "#805134",
  pine: "#DFB77E",
  red: "#E65952",
  orange: "#FF9448",
  yellow: "#F8C746",
  green: "#44B183",
  blue: "#558FE1",
  purple: "#9669CF",
  black: "#343946",
  white: "#EEEEEE",
  silver: "#B2C0CD",
  gray: "#898F99",
  grey: "#898F99",
  aluminum: "#B2C0CD",
  aluminium: "#B2C0CD",
  steel: "#8B9DAF",
  brass: "#D3A55D",
};
const factors: Record<string, number> = {
  mm: 1,
  cm: 10,
  m: 1000,
  in: 25.4,
  ft: 304.8,
};
const units = "(?:mm|cm|ft|in|m)\\b";
const number = "(?:\\d+(?:\\.\\d+)?|\\.\\d+)";
const value = "(" + number + ")\\s*(" + units + ")?";
const help =
  "Try a block, plate, tray, L-bracket, cube, cylinder, tube, cone, washer or sphere. For example, make a 100 × 60 × 5 mm plate with four 6 mm holes.";
class Unsupported extends Error {
  constructor() {
    super(help);
  }
}
const round = (v: number) => Number(v.toFixed(5));
function shape(name: string): Shape {
  if (name.includes("bracket")) return "bracket";
  if (
    ["open box", "open top box", "hollow box", "container", "tray"].includes(
      name.replaceAll("-", " "),
    )
  )
    return "tray";
  if (["ring", "spacer", "washer"].includes(name)) return "washer";
  if (["disc", "disk", "puck", "cylinder"].includes(name)) return "cylinder";
  if (["tube", "pipe", "hollow cylinder"].includes(name)) return "tube";
  if (["ball", "sphere"].includes(name)) return "sphere";
  if (["plate", "sign", "nameplate", "plaque"].includes(name)) return "plate";
  if (name === "cube" || name === "cone") return name;
  return "block";
}
function normalize(input: string) {
  const words =
    "zero one two three four five six seven eight nine ten eleven twelve".split(
      " ",
    );
  return input
    .toLowerCase()
    .replace(
      /\b(?:zero|one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve)(?=[ -](?:inch|mm|cm|millimet|centimet|ft|feet|foot|by\b))/g,
      (word) => String(words.indexOf(word)),
    )
    .replace(/(\d)\s*[”"″]/g, "$1 in ")
    .replace(/(\d)\s*['′’]/g, "$1 ft ")
    .replace(/(\d)(?=inch|millimet|centimet|feet|foot)/g, "$1 ")
    .replace(/\b(?:millimet(?:er|re)s?)\b/g, "mm")
    .replace(/\bcentimet(?:er|re)s?\b/g, "cm")
    .replace(/\b(?:inches|inch)\b/g, "in")
    .replace(/\b(?:feet|foot)\b/g, "ft")
    .replace(/\bmet(?:er|re)s?\b/g, "m")
    .replace(/(\d)-(?=[a-z])/g, "$1 ")
    .replace(/(\d)\s*[x×]\s*(?=\.?\d)/g, "$1 x ")
    .replace(/(mm|cm|ft|in|m)\s*[×x]\s*(?=\d)/g, "$1 x ")
    .replace(
      /(\d+)(?:[ -])(\d+)\/(\d+)|(\d+)\/(\d+)/g,
      (_, whole, a, b, c, d) => {
        const fraction = Number(whole || 0) + Number(a ?? c) / Number(b ?? d);
        if (!Number.isFinite(fraction))
          throw Error("Check the fraction in the dimensions.");
        return String(round(fraction));
      },
    )
    .replace(/\s+/g, " ")
    .trim();
}
function engraved(text: string) {
  const quoted = text.match(/(?:^|\s)["“]([^"“”]{1,48})["”]/);
  const marked = text.match(
    /\b(?:says?|saying|reads?|reading|labelled|labeled|engraved with|engrave|(?:text|label|name|word)(?: on it)?(?: to| is| says| of| should be|:)?|write)\s+(.+?)(?=\s+(?:on |into |across |in the |with |and |instead|please\b)|[.,!?]*$)/i,
  );
  const before = text.match(
    /\bwith\s+(?:the\s+)?(?:(?:name|word|text|label)\s+)?([\p{L}\p{N} .&'_-]{1,40}?)\s+(?:engraved|etched|carved|written|on (?:the |its )?(?:front|face|side))\b/iu,
  );
  const match =
    quoted ??
    (before && !/\b(?:holes?|corners?|mm|thick|inches)\b/i.test(before[1]!)
      ? before
      : undefined) ??
    marked;
  if (!match) return;
  const label = match[1]!
    .trim()
    .replace(/^(?:the )?(?:name|word|text|label) /i, "");
  if (!/^[\p{L}\p{N}][\p{L}\p{N} .&'_-]{0,39}$/u.test(label))
    throw Error("Use a short, plain text label in double quotes.");
  return { label, rest: text.replace(match[0], " ") };
}
function checkedPart(p: Part): Design {
  const {
    kind: k,
    x,
    y,
    z,
    bore,
    wall,
    holes,
    hole,
    inset,
    label,
    radius,
    depth,
  } = p;
  const circular = ["washer", "tube", "cylinder", "sphere", "cone"].includes(k);
  const height = k === "washer" ? z : y;
  const sizes = circular ? (k === "sphere" ? [x] : [x, height]) : [x, y, z];
  for (const n of sizes)
    if (!Number.isFinite(n) || n < 0.1 || n > 10000)
      throw Error("Each dimension must be between 0.1 and 10,000 mm.");
  if (
    (k === "tray" || k === "bracket") &&
    (wall <= 0 || wall >= Math.min(x / 2, y / 2, z))
  )
    throw Error("Reduce the wall thickness to fit the part.");
  if ((k === "tube" || k === "washer") && !(bore > 0 && bore < x))
    throw Error(
      "The inner diameter must be positive and smaller than the outer diameter.",
    );
  if (radius < 0 || 2 * radius >= Math.min(x, y))
    throw Error("Reduce the corner radius.");
  if (
    holes &&
    (!(hole > 0) ||
      hole >= Math.min(x, y) ||
      (holes > 1 &&
        (inset <= hole / 2 ||
          2 * inset + hole >= Math.min(x, y) ||
          inset < radius)))
  )
    throw Error(
      "The holes do not fit. Check the diameter, corner radius and inset.",
    );
  if (label && (!(depth > 0) || depth >= z))
    throw Error("The engraving must be shallower than the part.");
  if ((holes || radius || label) && !["block", "plate", "cube"].includes(k))
    throw new Unsupported();
  const lines = ["// Dimensions in millimetres."];
  function param(key: string, n: number | string) {
    lines.push(key + " = " + JSON.stringify(n) + ";");
  }
  if (circular) {
    param("diameter", x);
    if (k !== "sphere") param("height", height);
    if (bore) param("bore", bore);
  } else {
    param("length", x);
    param(k === "block" ? "height" : "width", y);
    param(k === "tray" || k === "bracket" ? "height" : "thickness", z);
    if (k === "tray" || k === "bracket") param("wall", wall);
    if (radius) param("radius", radius);
    if (holes) {
      param("hole", hole);
      if (holes > 1) param("inset", inset);
    }
    if (label) {
      param("label", label);
      param("depth", depth);
    }
  }
  const paint = 'color("' + p.color + '") ';
  lines.push("$fn = 72;");
  if (k === "sphere") lines.push(paint + "sphere(d=diameter);");
  else if (circular) {
    lines.push(
      "difference() {",
      "  " +
        paint +
        (k === "cone"
          ? "cylinder(d1=diameter,d2=0,h=height);"
          : "cylinder(d=diameter,h=height);"),
    );
    if (bore)
      lines.push("  translate([0,0,-0.1]) cylinder(d=bore,h=height+0.2);");
    lines.push("}");
  } else if (k === "bracket")
    lines.push(
      paint + "union() {",
      "  cube([length,width,wall]);",
      "  cube([wall,width,height]);",
      "}",
    );
  else if (k === "tray")
    lines.push(
      paint + "difference() {",
      "  cube([length,width,height]);",
      "  translate([wall,wall,wall]) cube([length-2*wall,width-2*wall,height]);",
      "}",
    );
  else {
    const h = k === "block" ? "height" : "width";
    if (k === "block")
      lines.push("translate([0,thickness,0]) rotate([90,0,0])");
    lines.push("difference() {");
    if (radius)
      lines.push(
        "  " +
          paint +
          "linear_extrude(thickness) translate([radius,radius]) offset(r=radius) square([length-2*radius," +
          h +
          "-2*radius]);",
      );
    else lines.push("  " + paint + "cube([length," + h + ",thickness]);");
    if (holes)
      lines.push(
        "  for (i=" +
          (holes === 1 ? "[length/2]" : "[inset,length-inset]") +
          ",j=" +
          (holes === 4 ? "[inset," + h + "-inset]" : "[" + h + "/2]") +
          ")",
        "    translate([i,j,-0.1]) cylinder(d=hole,h=thickness+0.2);",
      );
    if (label)
      lines.push(
        '  color("#462D21") translate([length/2,' + h + "/2,thickness-depth])",
        '    linear_extrude(depth+0.1) text(label,font="Geist",size=min(' +
          h +
          '*0.58,length*0.74/max(1,len(label))),halign="center",valign="center");',
      );
    lines.push("}");
  }
  const names: Record<Shape, string> = {
    block: "Block",
    cube: "Cube",
    plate: "Plate",
    tray: "Open tray",
    bracket: "L-bracket",
    sphere: "Sphere",
    cylinder: "Cylinder",
    tube: "Tube",
    washer: "Washer",
    cone: "Cone",
  };
  const title = [
    names[k],
    label ? "“" + label + "”" : "",
    holes
      ? holes + " × Ø" + hole + " mm " + (holes === 1 ? "hole" : "holes")
      : "",
    bore ? "Ø" + bore + " mm bore" : "",
  ]
    .filter(Boolean)
    .join(" · ");
  return { title, source: lines.join("\n") + "\n", part: p };
}

// Center a second solid on a flat base. Local scopes keep parameter names independent.
function stack(base: Design, top: Design): Design {
  const lower = base.part,
    upper = top.part;
  if (
    !lower ||
    !upper ||
    !["plate", "block", "cube", "cylinder"].includes(lower.kind) ||
    lower.holes ||
    upper.kind === "sphere"
  )
    throw new Unsupported();
  function bounds(p: Part) {
    if (p.kind === "block") return [p.x, p.z, p.y] as const;
    if (p.kind === "washer") return [p.x, p.x, p.z] as const;
    if (["tube", "cylinder", "cone"].includes(p.kind))
      return [p.x, p.x, p.y] as const;
    return [p.x, p.y, p.z] as const;
  }
  const [x, y, z] = bounds(lower);
  const [w, d, h] = bounds(upper);
  if (z + h > 10000) throw Error("Limit the overall height to 10,000 mm.");
  const centered = lower.kind === "cylinder";
  const roundTop = ["washer", "tube", "cylinder", "cone"].includes(upper.kind);
  const dx = round((centered ? 0 : x / 2) - (roundTop ? 0 : w / 2));
  const dy = round((centered ? 0 : y / 2) - (roundTop ? 0 : d / 2));
  const source = [
    "module base_part() {",
    base.source,
    "}",
    "module upper_part() {",
    top.source,
    "}",
    "union() {",
    "  base_part();",
    "  translate([" + [dx, dy, z].join(",") + "]) upper_part();",
    "}",
  ].join("\n");
  return { title: top.title + " on " + base.title, source };
}
export function describe(input: string, previous?: Design): Design {
  const raw = input.trim().replace(explicit, "").trim();
  if (!raw || raw.length > 1800)
    throw Error("Describe a part in 1–1,800 characters.");
  if (/[;{}<>\\]|(?:^|[^\d])-\s*\d/.test(raw))
    throw Error("Use plain text and positive dimensions.");
  const placement = raw.match(/^(.+?)\s+on top(?: of (.+?))?[.!?]*$/i);
  if (placement) {
    const base =
      placement[2] &&
      !/^(?:it|that|the (?:model|part|block|plate))$/i.test(placement[2])
        ? describePart(placement[2])
        : previous;
    if (!base) throw new Unsupported();
    return stack(base, describePart(placement[1]!));
  }
  return describePart(raw, previous);
}
function describePart(raw: string, previous?: Design): Design {
  const stamp = engraved(raw);
  const text = normalize(stamp?.rest ?? raw).replace(/\b3[ -]?d\b/g, " ");
  if (
    /\b(slot|dovetail|joints?|thread\w*|screw|tapered|gears?|notch\w*|chamfer\w*|bevel\w*|emboss\w*|raised|hinge\w*|lid|cutout\w*|grid|legs?|hex\w*|triang\w*|star|pyramid|motor|wheel\w*|chair|airplane|logo|pattern|teeth|lattice|groove\w*|counters\w*)\b/.test(
      text,
    )
  )
    throw new Unsupported();
  const name = text.match(shapes)?.[1];
  if (name && shapes.test(text.replace(shapes, " "))) throw new Unsupported();
  const old = previous?.part;
  const edit =
    old &&
    !/\b(?:new|another|different|from scratch)\b/.test(text) &&
    (!name ||
      (/\b(?:it|this|that|the|change|modify|resize|update|same|instead)\b/.test(
        text,
      ) &&
        shape(name) === old.kind))
      ? old
      : undefined;
  const seq = text.match(
    new RegExp(
      value + "\\s*(?:x|by)\\s*" + value + "(?:\\s*(?:x|by)\\s*" + value + ")?",
    ),
  );
  if (!edit && !name && !seq?.[5]) throw new Unsupported();
  const kind = edit?.kind ?? shape(name ?? "block");
  const [x, y, z] = defaults[kind];
  const scale = (u?: string) => factors[u ?? ""] ?? 1;
  const unit = seq
    ? scale(seq[2] || seq[4] || seq[6])
    : (edit?.unit ??
      scale(text.match(new RegExp(number + "\\s*(" + units + ")"))?.[1]));
  const p: Part = edit
    ? { ...edit }
    : {
        kind,
        x,
        y,
        z,
        unit,
        wall: 2,
        hole: 5,
        holes: 0,
        radius: 0,
        bore: 0,
        depth: 0,
        inset: 0,
        color: "#779FD5",
        label: "",
      };
  const circular = ["washer", "cylinder", "cone", "tube", "sphere"].includes(
    kind,
  );
  const upright = kind === "tray" || kind === "bracket";
  let rest = seq ? text.replace(seq[0], " ") : text;
  if (edit && /\b(?:double|twice|half|halve)\b/.test(text)) {
    const multiplier = /\b(?:double|twice)\b/.test(text) ? 2 : 0.5;
    if (/\b(?:length|long|diameter)\b/.test(text))
      p.x = round(p.x * multiplier);
    else if (/\b(?:thick|thickness)\b/.test(text))
      p.z = round(p.z * multiplier);
    else if (/\b(?:height|tall)\b/.test(text) && !upright)
      p.y = round(p.y * multiplier);
    else if (/\b(?:size|scale|big|large)\b/.test(text)) {
      for (const key of [
        "x",
        "y",
        "z",
        "bore",
        "wall",
        "hole",
        "radius",
        "inset",
        "depth",
      ] as const)
        p[key] = round(p[key] * multiplier);
    } else throw new Unsupported();
  }
  if (seq) {
    const expected =
      kind === "washer" ? 3 : circular && kind !== "sphere" ? 2 : 3;
    if ((seq[5] ? 3 : 2) !== expected || kind === "sphere")
      throw Error(
        "Give the length, width and thickness, or diameter × height for a cylinder.",
      );
    const dim = (i: number) =>
      round(Number(seq[i]) * (seq[i + 1] ? scale(seq[i + 1]) : unit));
    p.x = dim(1);
    p.y = dim(3);
    if (seq[5]) p.z = dim(5);
  }
  // Consume dimensions in either order, e.g. "3 mm thick" or "thickness of 3 mm".
  function measure(key: string) {
    const prefix = new RegExp(
      "\\b(?:" + key + ")\\b\\s*(?:(?:of|to|is|=|:)\\s*)?" + value,
    );
    const suffix = new RegExp(value + "\\s*(?:in\\s+)?(?:" + key + ")\\b");
    const m = rest.match(suffix) ?? rest.match(prefix);
    if (!m) return;
    rest = rest.replace(m[0], " ");
    const n = round(Number(m[1]) * (m[2] ? scale(m[2]) : unit));
    if (n < 0.01 || n > 10000)
      throw Error("Use positive dimensions up to 10,000 mm.");
    return n;
  }
  const material = Object.keys(palette).find((key) =>
    new RegExp("\\b" + key + "\\b").test(text),
  );
  if (material) p.color = palette[material]!;
  const wall = measure("wall(?:s| thickness)?");
  if (wall) p.wall = wall;
  if (circular) {
    const inner = measure(
      "inner diameter|inside diameter|id|bore|center hole|centre hole|hole",
    );
    const dia = measure(
      "outer diameter|outside diameter|od|diameter|dia|across|wide",
    );
    const r = measure("radius");
    p.x = dia ?? (r ? round(2 * r) : p.x);
    const h = measure("height|high|tall|length|long|thick(?:ness)?|deep");
    if (kind === "washer") {
      p.y = inner ?? p.y;
      p.bore = p.y;
      p.z = h ?? p.z;
    } else {
      p.y = h ?? p.y;
      if (kind === "tube" || inner || wall) {
        if (kind === "sphere" || kind === "cone") throw new Unsupported();
        p.kind = "tube";
        p.bore =
          inner ?? (wall || !edit || seq ? round(p.x - 2 * p.wall) : p.bore);
      }
    }
  } else {
    if (wall && !upright) throw new Unsupported();
    const etch = measure("engraving depth|engraved depth");
    const length = measure("length|long|across");
    const width = measure("width|wide");
    const height = measure("height|high|tall");
    const thick = measure("thickness|thick");
    const depth = measure("depth|deep");
    if (kind === "block") {
      p.x = length ?? width ?? p.x;
      p.y = height ?? (length ? width : undefined) ?? p.y;
      p.z = thick ?? depth ?? (length && height ? width : undefined) ?? p.z;
    } else {
      const face = !length && width && (depth || (height && !upright));
      p.x = length ?? (face ? width! : p.x);
      p.y = face ? (depth ?? height!) : (width ?? depth ?? p.y);
      p.z = upright ? (height ?? p.z) : (thick ?? p.z);
      if (upright && thick) p.wall = thick;
    }
    if (kind === "cube" && (length || width || height || thick))
      p.x = p.y = p.z = length ?? width ?? height ?? thick!;
    if (
      /\b(?:remove|no|without|delete)\s+(?:the )?(?:label|text|engraving)\b/.test(
        text,
      )
    )
      p.label = "";
    else if (stamp) p.label = stamp.label;
    if (p.label) p.depth = etch ?? (edit?.depth || Math.min(3.175, p.z / 4));
    if (/\bhole[s]?\b/.test(text)) {
      const count = rest.match(
        /\b(\d+|one|two|three|four|five|six|eight)\s+(?:(?:\d+(?:\.\d+)?\s*(?:mm|in|cm)?\s*)?(?:(?:through|corner|mounting|bolt|drill|screw|diameter)\s+)*holes?)\b/,
      );
      const counts: Record<string, number> = { one: 1, two: 2, four: 4 };
      const numbered =
        count &&
        (!/^\d+$/.test(count[1]!) ||
          /holes\b/.test(count[0]) ||
          /\d\s+\d/.test(count[0]));
      if (numbered) {
        p.holes = counts[count[1]!] ?? Number(count[1]);
        rest = rest.replace(count[0], count[0].slice(count[1]!.length));
      } else p.holes = /\bholes\b|each corner/.test(text) ? 4 : 1;
      if (![1, 2, 4].includes(p.holes))
        throw Error("Choose a center hole, two holes or four corner holes.");
      p.hole =
        measure(
          "(?:(?:through|center|corner|mounting|bolt|diameter) )*holes?(?: diameter)?|diameter",
        ) ?? p.hole;
      p.inset =
        measure("inset|from (?:each |the )?edge[s]?") ??
        (p.inset || round(Math.min(p.x, p.y) / 6));
      if (/\b(?:remove|no|without|delete)\s+(?:the )?holes?/.test(text))
        p.holes = 0;
    }
    const radius = measure(
      "(?:rounded )?corners?(?: radius)?|rounding|radius|fillet",
    );
    if (radius) p.radius = radius;
    else if (/\brounded\b/.test(text))
      p.radius = round(Math.min(p.x, p.y) / 10);
  }
  if (circular && stamp) throw new Unsupported();
  const single = rest.match(new RegExp(value));
  if (
    single &&
    !seq &&
    ["sphere", "cube", "cylinder", "cone", "tube", "washer"].includes(kind)
  ) {
    const d = round(Number(single[1]) * (single[2] ? scale(single[2]) : unit));
    p.x = d;
    if (kind === "cube") p.y = p.z = d;
    rest = rest.replace(single[0], " ");
  }
  if (
    kind === "tube" &&
    single &&
    !/\b(?:inner|inside|id|bore|hole)\b/.test(text)
  )
    p.bore = round(p.x - 2 * p.wall);
  if (/\d/.test(rest) || /\b(?:missing|minus|negative)\b/.test(rest))
    throw new Unsupported();
  if (
    edit &&
    JSON.stringify(p) === JSON.stringify(edit) &&
    !stamp &&
    !/\d/.test(text)
  )
    throw new Unsupported();
  return checkedPart(p);
}

// Use the browser's on-device model only when it is already installed.
// Never start a model download or send CAD data to a hosted completion endpoint.
type LocalModel = {
  availability(): Promise<string>;
  create(options: { signal: AbortSignal }): Promise<{
    prompt(text: string, options: { signal: AbortSignal }): Promise<string>;
    destroy(): void;
  }>;
};
export async function localDesign(
  input: string,
  previous: Design | undefined,
  signal: AbortSignal,
  device = (globalThis as typeof globalThis & { LanguageModel?: LocalModel })
    .LanguageModel,
): Promise<Design> {
  try {
    return describe(input, previous);
  } catch (e) {
    if (!(e instanceof Unsupported)) throw e;
  }
  signal.throwIfAborted();
  if (!device || (await device.availability()) !== "available")
    throw Error("This description needs an installed on-device model. " + help);
  signal.throwIfAborted();
  signal = AbortSignal.any([signal, AbortSignal.timeout(30000)]);
  const session = await device.create({ signal });
  try {
    const result = await session.prompt(
      [
        "Generate only a complete, compact OpenSCAD 3D model in millimetres for the following design request. Return code only, no markdown.",
        "Use simple solid geometry and Boolean operations. Use $fn=48. No imports, external files, recursion or loops. If impossible reply UNSUPPORTED.",
        previous ? "Previous design for edits:\n" + previous.source : "",
        "User request: " + input,
      ].join("\n"),
      { signal },
    );
    const source = result
      .trim()
      .replace(/^\x60{3}(?:openscad|scad)?\s*/i, "")
      .replace(/\s*\x60{3}$/, "")
      .trim();
    if (
      source.length > 12000 ||
      !/\b(?:cube|sphere|cylinder|polyhedron|linear_extrude|rotate_extrude)\s*\(/.test(
        source,
      ) ||
      /\b(?:include|use|import|surface|for|module|function|children|let|echo|each)\b|[<>]|https?:|\$fn\s*=(?!\s*\d{1,2}\s*[;,)])/i.test(
        source,
      )
    )
      throw Error(
        "The on-device model could not create a self-contained part. Try a simpler description.",
      );
    return { source, title: "On-device design · Check dimensions" };
  } finally {
    session.destroy();
  }
}
