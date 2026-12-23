// Count visible prose and code once. Markdown syntax, URLs and image embeds are excluded.
export function readingStats(markdown: string) {
  let codeLines = 0;
  let codeCharacters = 0;
  const prose = markdown
    .replace(/^---\r?\n[\s\S]*?\r?\n---(?:\r?\n|$)/, " ")
    .replace(
      /(^|\n)\s*(\x60{3,}|~{3,})[^\n]*\n([\s\S]*?)(?:\n\s*\2[^\n]*(?=\n|$)|$)/g,
      (_match, _prefix, _fence, code: string) => {
        codeLines += code
          .split("\n")
          .reduce((sum, line) => sum + Math.ceil(line.trim().length / 80), 0);
        codeCharacters += (code.match(/[\p{L}\p{N}]/gu) ?? []).length;
        return " ";
      },
    )
    .replace(/!\[[^\]]*\]\([^)]*\)/g, " ")
    .replace(/\[([^\]]+)\]\([^)]*\)/g, "$1")
    .replace(/<[^>]*>/g, " ")
    .replace(/https?:\/\/\S+/g, " ")
    .replace(/\x60([^\x60]+)\x60/g, "$1")
    .replace(/\{\/\*[\s\S]*?\*\/\}/g, " ");
  const han = (prose.match(/\p{Script=Han}/gu) ?? []).length;
  const words = (prose.match(/[a-zA-Z0-9]+(?:['’-][a-zA-Z0-9]+)*/g) ?? []).length;
  const characters = (prose.match(/[\p{L}\p{N}]/gu) ?? []).length + codeCharacters;
  // Baseline estimates for technical reading, including a short code-review allowance.
  const seconds = (han / 300) * 60 + (words / 180) * 60 + codeLines * 2;
  return { characters, seconds, minutes: Math.max(1, Math.ceil(seconds / 60)) };
}

export function readingSeconds(markdown: string): number {
  return readingStats(markdown).seconds;
}

export function readingMinutes(markdown: string): number {
  return readingStats(markdown).minutes;
}

export function seriesMinutes(chapters: Array<{ body: string }>): number {
  return Math.max(
    1,
    Math.ceil(chapters.reduce((sum, chapter) => sum + readingSeconds(chapter.body), 0) / 60),
  );
}
