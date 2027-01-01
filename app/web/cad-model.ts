// SPDX-License-Identifier: GPL-3.0-only
export const MAX_SOURCE = 65536;
export const example = "12 x 4 x 2 in block saying L91";
const syntax =
  "Try 12 x 4 x 2 in block saying L91, 80 x 50 x 8 mm box, or 20 x 40 mm cylinder (diameter × height).";

// A small, predictable set of dimensioned commands. No code supplied in a label
// is ever evaluated. All templates emit millimetres and editable literal fields.
export function quickPart(input: string): string {
  const text = input
    .trim()
    .replace(/[″“”"]/g, " in ")
    .replace(/×/g, "x");
  if (text.length > 240) throw Error(syntax);
  const match =
    /^(?:make (?:me )?a )?(\d+(?:\.\d+)?)\s*(mm|in(?:ches)?)?\s*x\s*(\d+(?:\.\d+)?)\s*(mm|in(?:ches)?)?(?:\s*x\s*(\d+(?:\.\d+)?)\s*(mm|in(?:ches)?)?)?\s+(block|box|cylinder)(?: of wood)?(?: (?:that says|saying|engraved with) ([a-z0-9][a-z0-9 _-]{0,31}?)(?: on the side(?: of it)?)?)?\.?$/i.exec(
      text,
    );
  if (!match) throw Error(syntax);
  const [, a, u, b, v, c, w, kind, label] = match;
  const units = [u, v, w]
    .filter(Boolean)
    .map((unit) => (unit!.toLowerCase() === "mm" ? 1 : 25.4));
  const factor = units[0] ?? 1;
  const dims = [a, b, c].filter(Boolean).map((n) => Number(n) * factor);
  if (units.some((n) => n !== factor) || dims.some((n) => n < 0.1 || n > 10000))
    throw Error("Use one unit and dimensions from 0.1 to 10,000 mm.");
  const unitsLine = "// All dimensions in millimetres.\n";
  const mm = (i: number) => Number(dims[i]!.toFixed(6));
  if (kind!.toLowerCase() === "cylinder") {
    if (c || label) throw Error(syntax);
    return (
      unitsLine +
      "diameter = " +
      mm(0) +
      ";\nheight = " +
      mm(1) +
      ";\n$fn = 96;\ncylinder(d=diameter, h=height);\n"
    );
  }
  if (!c) throw Error(syntax);
  const size =
    unitsLine +
    "length = " +
    mm(0) +
    ";\nheight = " +
    mm(1) +
    ";\nthickness = " +
    mm(2) +
    ";\n";
  if (!label) return size + "cube([length, thickness, height]);\n";
  return (
    size +
    "label = " +
    JSON.stringify(label) +
    ";\ndepth = " +
    Math.min(3.175, mm(2) / 4) +
    ";\n" +
    'assert(depth > 0 && depth < thickness, "Check engraving depth");\n' +
    "difference() {\n" +
    '  color("#C58C58") cube([length, thickness, height]);\n' +
    '  color("#4E2816") translate([length/2,depth,height/2]) rotate([90,0,0])\n' +
    "    linear_extrude(depth+0.1) offset(delta=min(height*0.012,length*0.015/max(1,len(label))))\n" +
    '      text(label, font="Geist", size=min(height*0.6,length*0.74/max(1,len(label))),\n' +
    '           halign="center", valign="center", $fn=64);\n' +
    "}\n"
  );
}

// Write the change into the source so Save SCAD always reflects the current form.
export function setLiteral(
  source: string,
  name: string,
  value: string | boolean | number,
): string {
  if (
    !/^[a-zA-Z_$][\w$]*$/.test(name) ||
    (typeof value === "number" && !Number.isFinite(value))
  )
    throw Error("Invalid parameter.");
  const literal = JSON.stringify(value);
  const expression = new RegExp(
    "^(" +
      name.replaceAll("$", "\\$") +
      '[ \\t]*=[ \\t]*)(?:-?\\d+(?:\\.\\d+)?|true|false|"(?:[^"\\\\\\n]|\\\\.)*")([ \\t]*;)',
    "m",
  );
  if (!expression.test(source)) throw Error("Edit this value in the source.");
  const next = source.replace(
    expression,
    (_, prefix, suffix) => prefix + literal + suffix,
  );
  if (next.length > MAX_SOURCE) throw Error("The source exceeds 64 KiB.");
  return next;
}
