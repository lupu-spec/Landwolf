/** Count encoded JSON bytes, including separators. The caller supplies newest first. */
export async function fitChats<T, R>(
  items: T[],
  space: number,
  pack: (item: T) => Promise<R>,
  title: (item: T) => string,
  current: () => boolean,
) {
  const chats: R[] = [],
    omitted: string[] = [];
  const encoder = new TextEncoder();
  for (const item of items) {
    if (!current()) return;
    const record = await pack(item);
    const cost =
      encoder.encode(JSON.stringify(record)).length + (chats.length ? 1 : 0);
    if (cost > space) omitted.push(title(item).slice(0, 60));
    else {
      chats.push(record);
      space -= cost;
    }
  }
  return { chats, omitted };
}
