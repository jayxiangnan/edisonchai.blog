export type TocItem = { text: string; id: string; level: 2 | 3 };

export function slugify(value: string) {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^\w\u4e00-\u9fff]+/g, "-")
    .replace(/(^-|-$)/g, "");
}

export function parseHeadings(body: string): TocItem[] {
  const out: TocItem[] = [];
  for (const line of body.split("\n")) {
    const match = /^(#{2,3})\s+(.+)$/.exec(line);
    if (!match) continue;
    const level = match[1].length === 2 ? 2 : 3;
    out.push({ text: match[2].trim(), id: slugify(match[2].trim()), level });
  }
  return out;
}
