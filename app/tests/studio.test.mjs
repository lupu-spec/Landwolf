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

import { fitChats } from "../web/studio-history.ts";
test("newest chats fit by UTF-8 bytes, including delimiters, with named omissions", async () => {
  const items = ["🐺", "new", "old"];
  const fit = (bytes) =>
    fitChats(
      items,
      bytes,
      async (x) => x,
      (x) => x,
      () => true,
    );
  assert.deepEqual(await fit(12), {
    chats: items.slice(0, 2),
    omitted: ["old"],
  });
  assert.deepEqual(await fit(11), { chats: ["🐺"], omitted: ["new", "old"] });
  assert.deepEqual(await fit(0), { chats: [], omitted: items });
  assert.equal(
    await fitChats(
      items,
      12,
      async (x) => x,
      (x) => x,
      () => false,
    ),
    undefined,
  );
});

import { promptLink, driveRequest } from "../web/studio-navigation.ts";
test("public repository suggestions use complete prompt URLs only", () => {
  const repo = "https://github.com/dumblob/benchup-editor";
  assert.equal(
    promptLink("Use the repo: " + repo + ' to create a 12" block.'),
    repo,
  );
  assert.equal(promptLink("See (" + repo + ")."), repo);
  assert.equal(
    promptLink("Open github.com/a/b/blob/main/docs/demo.md"),
    "https://github.com/a/b/blob/main/docs/demo.md",
  );
  for (const url of [
    repo + "?secret=1",
    repo + "#branch",
    "http://github.com/user/repo",
    "https://github.com.other.org/a/b",
    "https://github.com:8080/a/b",
  ])
    assert.equal(promptLink(url), undefined);
  assert.equal(driveRequest("Drive the browser to the demo"), true);
  assert.equal(driveRequest("What is a browser?"), false);
});
