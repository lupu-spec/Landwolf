import test from "node:test";
import assert from "node:assert/strict";
import { cadIntent, describe, localDesign } from "../web/cad-description.ts";

const dan =
  "Create me a 12” x4” x2” block of wood that says DAN on the side of it.";
test("direct CAD requests and ordinary conversation take different paths", () => {
  for (const input of [
    dan,
    "/cad a complex assembly",
    "CAD: a toy",
    "Model a 3D chair",
    "Design a washer 30mm OD, 10mm ID and 3mm thick",
    "a 40 x 20 x 3 mm plate",
    "Make a red cube",
  ])
    assert.equal(cadIntent(input), true, input);
  for (const input of [
    "Help me write code",
    "What is a cylinder?",
    "What is the price of a 2x4?",
    "Create a table of contents",
    "Draw a picture of a wooden block",
    "Explain CAD",
    "Use the brief and cite the latest news.",
  ])
    assert.equal(cadIntent(input), false, input);
});
test("engraved wood, numeric edits and text replacements keep the other dimensions", () => {
  const block = describe(dan);
  assert.match(
    block.source,
    /length = 304\.8;\nheight = 101\.6;\nthickness = 50\.8;/,
  );
  assert.match(block.source, /label = "DAN";/);
  const longer = describe("Make it 14 inches long", block);
  assert.match(longer.source, /length = 355\.6;/);
  assert.match(longer.source, /label = "DAN";/);
  const edited = describe('Change the text to "RIVER"', longer);
  assert.match(edited.source, /label = "RIVER";/);
  assert.doesNotMatch(edited.source, /DAN/);
  assert.match(edited.source, /length = 355\.6;/);
  assert.match(
    describe(
      "Make a wooden block 1 foot long, 4 inches high and 1 1/2 inches thick with DAN engraved on the front",
    ).source,
    /thickness = 38\.1;/,
  );
});
test("parts support units, features, and conversational changes", () => {
  const plate = describe(
    "Create a 100 x 60 x 5 mm mounting plate with four 6 mm holes and 4 mm rounded corners",
  );
  assert.match(plate.source, /hole = 6;/);
  assert.match(plate.source, /radius = 4;/);
  assert.equal(plate.part.holes, 4);
  assert.match(describe("Make it 8 mm thick", plate).source, /thickness = 8;/);
  assert.match(
    describe("A hollow tube 40 mm in diameter, 80 mm tall with 3 mm walls")
      .source,
    /bore = 34;/,
  );
  assert.match(
    describe("Design a washer 30mm OD, 10mm ID and 3mm thick").source,
    /bore = 10;/,
  );
  assert.match(
    describe("Make a cylinder with a radius of 2 cm and a height of 45 mm")
      .source,
    /diameter = 40;/,
  );
  assert.match(
    describe("A sphere 3 inches in diameter").source,
    /diameter = 76\.2;/,
  );
  assert.match(describe("A 2 inch cube").source, /50\.8/);
  assert.match(
    describe("A tray 100 x 60 x 30 mm with 2 mm walls").source,
    /wall = 2;/,
  );
  assert.match(
    describe("An L-bracket 80 x 40 x 60 mm with 4 mm walls").source,
    /wall = 4;/,
  );
});
test("local parser declines unsafe, impossible and unsupported requests", () => {
  for (const bad of [
    "-10 x 2 x 1 mm block",
    "12 x 4 block",
    "0 mm sphere",
    "1/0 inch cube",
    "50000 mm ball",
    "30 x 45 x 1 mm washer",
    "10 x 10 x 2 plate with four 14 mm holes",
    '12x4x2 block saying A"; cube(42);',
    "A gearbox with moving gears",
    "a plate with 27 holes",
    "a block with dovetail joints",
    "a cube with a slot",
    "x".repeat(2500),
  ])
    assert.throws(() => describe(bad), undefined, bad);
});
test("a missing or downloadable device model never starts inference", async () => {
  const mock = {
    availability: async () => "downloadable",
    create: async () => assert.fail("no downloads"),
  };
  await assert.rejects(
    () =>
      localDesign(
        "a toy airplane",
        undefined,
        new AbortController().signal,
        mock,
      ),
    /on.device|local|CAD/i,
  );
});
test("built-in model output is validated before entering the worker", async () => {
  let closed = 0;
  const mock = (reply) => ({
    availability: async () => "available",
    create: async () => ({
      prompt: async () => reply,
      destroy: () => closed++,
    }),
  });
  const design = await localDesign(
    "a toy airplane",
    undefined,
    new AbortController().signal,
    mock("cube([3,6,8]);"),
  );
  assert.equal(design.source, "cube([3,6,8]);");
  for (const text of [
    'import("http://bad.test");',
    "include <private.scad>",
    "<script>alert(1)</script>",
    "cube(1);".repeat(3000),
  ])
    await assert.rejects(() =>
      localDesign(
        "a toy airplane",
        undefined,
        new AbortController().signal,
        mock(text),
      ),
    );
  assert.equal(closed, 5);
});

test("different descriptions of the same stock give the same geometry", () => {
  for (const request of [
    "I need a 12 inch by 4 inch by 2 inch block of wood with the word DAN engraved on it",
    '12" x 4" x 2" wood block with DAN on the side',
    "Make a 12 inch long, 4 inch tall, 2 inch thick piece of wood that says DAN",
  ]) {
    assert.equal(describe(request).source, describe(dan).source);
  }
  assert.equal(cadIntent("design a sign-in page"), false);
  assert.equal(cadIntent("make a website with a search box"), false);
  const plate = describe(
    "120 mm wide, 80 mm deep and 5 mm thick plate with four 6mm holes",
  );
  assert.equal(plate.part.x, 120);
  assert.equal(plate.part.y, 80);
  assert.equal(describe("Make it twice as long", plate).part.x, 240);
});
test("simple assemblies honor relative placement in an edit or one request", () => {
  const block = describe("100 x 50 x 10 mm plate");
  const step = describe("Put a 20 x 40 mm cylinder on top", block);
  assert.match(step.source, /translate\(\[50,25,10\]\)/);
  assert.match(step.source, /cylinder\(d=diameter/);
  assert.match(
    describe("A 20 mm cube on top of a 100 x 50 x 10 mm plate").source,
    /translate\(\[40,15,10\]\)/,
  );
  assert.throws(() => describe("a 2 mm cube on top of a sphere"));
});

test("written measurements, fractional stock and engraving depth", () => {
  const a = describe(
    "Make a wooden block twelve inches long, four inches high and two inches thick that says DAN",
  );
  assert.equal(a.source, describe(dan).source);
  const b = describe(
    "Change the engraving depth to 1/8 inch",
    describe("12 x 4 x 2 in block saying TED"),
  );
  assert.match(b.source, /depth = 3\.175;/);
  assert.equal(describe("make it twice as long", a).part.x, 609.6);
});
