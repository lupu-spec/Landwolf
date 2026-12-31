// A URL in user text is a suggestion. The owner chooses whether to open it.
export function promptLink(draft: string) {
  const links =
    draft.match(/(?:^|[\s(<[])(?:https:\/\/|github\.com\/)[^\s<>"'`]+/gi) || [];
  for (const match of links.slice(0, 20)) {
    const value = match.replace(/^[\s(<[]/, "").replace(/[)\].,;:!?]+$/, "");
    if (value.length > 2048 || /[\\?#\p{Cc}\p{Cf}]/u.test(value)) continue;
    try {
      const url = new URL(
        /^github\.com\//i.test(value) ? "https://" + value : value,
      );
      if (url.username || url.password || url.port || value.includes("@"))
        continue;
      if (
        url.hostname === "github.com" &&
        /^\/[a-z0-9][a-z0-9-]{0,38}\/[a-z0-9_.-]{1,100}(?:\/(?:tree|blob)\/[^/]+(?:\/.*)?)?\/?$/i.test(
          url.pathname,
        )
      )
        return url.href;
      if (
        /\b(?:open|browse|visit|navigate to|read|drive|use the browser)\b/i.test(
          draft,
        ) &&
        url.hostname !== "github.com"
      )
        return url.href;
    } catch {
      /* A malformed URL stays ordinary chat text. */
    }
  }
}

export function driveRequest(draft: string) {
  return /\b(?:drive|use|open|control|steer) (?:the |a |my )?browser|(?:browse|open|visit|go to) (?:the )?(?:github|repo|website|site)\b|^\/browse\b/i.test(
    draft,
  );
}

export const stepFence =
  /(?:^|\n)```(?:landwolf|json)[ \t]*\r?\n(\{[^\r\n]{1,1500}\})[ \t]*\r?\n```\s*$/;
