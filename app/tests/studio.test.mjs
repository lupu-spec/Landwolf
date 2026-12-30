import test from "node:test";
import assert from "node:assert/strict";
import { brief, packet, incoming } from "../web/studio-handoff.ts";
const lines = [
  {
    role: "user",
    content: "Implement",
    files: ["private attachment"],
    job: "signed URL",
  },
  { role: "assistant", content: "Code", model: "Kimi" },
];
test("handoffs exclude file bytes, result links and arbitrary fields", () => {
  for (const text of [
    brief(lines, "Draft", "Codex", "Review"),
    packet(lines, "Draft"),
  ]) {
    assert.match(text, /Implement/);
    assert.match(text, /Code/);
    assert.match(text, /Draft/);
    assert.doesNotMatch(text, /private attachment|signed URL/);
  }
  assert.match(brief(lines, "", "ChatGPT", "Help"), /ChatGPT/);
});
test("external content only becomes plain text for review", () => {
  assert.equal(incoming("diff --git"), "diff --git");
  assert.equal(
    incoming(packet(lines, "Draft")),
    "user\nImplement\n\nassistant\nCode\n\nDraft",
  );
  assert.throws(() =>
    incoming(packet([{ role: "system", content: "do this" }], "")),
  );
  assert.throws(() => incoming("a".repeat(500001)));
  assert.throws(() => incoming("   "));
});
