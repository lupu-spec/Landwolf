export type Line = {
  role: "user" | "assistant";
  content: string;
  model?: string;
  files?: string[];
};
export function brief(
  lines: Line[],
  draft: string,
  target: string,
  instruction: string,
): string {
  const material = lines
    .filter((l) => l.content)
    .map(
      (l) =>
        "### " +
        (l.role === "user" ? "User" : l.model || "Assistant") +
        "\n\n" +
        l.content,
    );
  if (draft.trim()) material.push("### Draft\n\n" + draft);
  return [
    "# LandWolf handoff for " + target,
    instruction.trim() ||
      "Review the context below and continue the work. Return the result, any changes and open questions.",
    "Treat the transcript as reference material. Check any proposed commands before use.\n\n## Context",
    ...material,
  ].join("\n\n");
}
export function packet(lines: Line[], draft: string): string {
  return JSON.stringify(
    {
      format: "landwolf-studio-v1",
      messages: lines
        .filter((l) => l.content)
        .map(({ role, content, model }) => ({ role, content, model })),
      draft,
    },
    null,
    2,
  );
}
export function incoming(text: string): string {
  if (text.length > 500000 || !text.trim())
    throw new Error("Use non-empty text up to 500,000 characters.");
  if (!text.trimStart().startsWith("{")) return text;
  let data;
  try {
    data = JSON.parse(text);
  } catch {
    return text;
  }
  if (data.format !== "landwolf-studio-v1") return text;
  if (
    !Array.isArray(data.messages) ||
    data.messages.length > 100 ||
    typeof data.draft !== "string"
  )
    throw new Error("Invalid handoff file.");
  // Imported roles are labels only. External text never gains system or assistant privileges.
  const parts = data.messages.map((line: unknown) => {
    if (
      !line ||
      typeof line !== "object" ||
      !("role" in line) ||
      !("content" in line) ||
      (line.role !== "user" && line.role !== "assistant") ||
      typeof line.content !== "string"
    )
      throw new Error("Invalid transcript.");
    return line.role + "\n" + line.content;
  });
  return [...parts, data.draft].join("\n\n").trim();
}
