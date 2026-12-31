import test from "node:test";
import assert from "node:assert/strict";
import { quickPart, setLiteral } from "../web/cad-model.ts";

test("inch commands produce editable millimetres and a centered recessed label", () => {
  const source = quickPart(
    "12” x4” x2” block of wood that says DAN on the side of it.",
  );
  assert.match(
    source,
    /length = 304\.8;\nheight = 101\.6;\nthickness = 50\.8;/,
  );
  assert.ok(source.includes('label = "DAN";\ndepth = 3.175;'));
  assert.ok(source.includes("length/2,depth,height/2"));
  assert.ok(
    quickPart("0.1 × 10000 mm cylinder").includes(
      "diameter = 0.1;\nheight = 10000;",
    ),
  );
  assert.ok(quickPart("10 x 20 x 30 box").includes("thickness = 30;"));
});
test("reject ambiguous units, unsafe labels and shapes outside the local grammar", () => {
  for (const value of [
    "",
    "0 x 50 mm cylinder",
    "2 in x 5 mm cylinder",
    "10 x 10001 mm cylinder",
    "1 x 2 block",
    "2x3x4 cylinder",
    '1x2x3 box saying A"; cube(5);',
    "x".repeat(241),
  ])
    assert.throws(() => quickPart(value));
});
test("controls update literals, preserving source and escaping strings", () => {
  assert.equal(
    setLiteral("// a\nwidth = 30; // [0:2:80]\nheight = width;", "width", 42),
    "// a\nwidth = 42; // [0:2:80]\nheight = width;",
  );
  assert.equal(
    setLiteral('name = "part";', "name", 'A"\\B'),
    'name = "A\\"\\\\B";',
  );
  assert.equal(setLiteral("$fn = 60;", "$fn", 90), "$fn = 90;");
  assert.equal(setLiteral("hole = false;", "hole", true), "hole = true;");
  assert.throws(() => setLiteral("r = 2*h;", "r", 3));
  assert.throws(() => setLiteral("r = 2;", "r", NaN));
  assert.throws(() => setLiteral("r = 2;", "r.*", 2));
});
