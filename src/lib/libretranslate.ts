import "server-only";

type Language = "en" | "zh";

/** The URL and optional key are server-only deployment configuration. */
export async function translateNews(title: string, body: string, source: Language) {
  const base = process.env.LIBRETRANSLATE_URL;
  if (!base) return undefined;
  try {
    const endpoint = new URL("translate", `${base.replace(/\/+$/, "")}/`);
    if (!["http:", "https:"].includes(endpoint.protocol)) return undefined;
    const response = await fetch(endpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        q: [title, body],
        source,
        target: source === "en" ? "zh" : "en",
        format: "text",
        ...(process.env.LIBRETRANSLATE_API_KEY
          ? { api_key: process.env.LIBRETRANSLATE_API_KEY }
          : {}),
      }),
      signal: AbortSignal.timeout(120000),
      redirect: "error",
      cache: "no-store",
    });
    if (!response.ok) return undefined;
    const result: unknown = await response.json();
    if (!result || typeof result !== "object" || !("translatedText" in result)) return undefined;
    const values = result.translatedText;
    if (
      !Array.isArray(values) ||
      values.length !== 2 ||
      !values.every((value) => typeof value === "string" && value.trim())
    )
      return undefined;
    return { title: values[0].trim().slice(0, 500), body: values[1].trim().slice(0, 5000) };
  } catch {
    return undefined;
  }
}

/** Translate bounded chunks to respect local model request limits. Preserve paragraph order. */
export async function translateFullNews(title: string, body: string, source: Language) {
  const paragraphs = body
    .split(/\n\s*\n/)
    .map((part) => part.trim())
    .filter(Boolean);
  if (!paragraphs.length) return undefined;
  // Bound concurrency so a local translation model can make progress without
  // overwhelming its worker pool. Preserve source order in the result.
  const pairs: { original: string; translated: string }[] = new Array(paragraphs.length);
  let cursor = 0;
  let translatedTitle: string | undefined;
  let failed = false;
  async function worker() {
    while (!failed) {
      const index = cursor++;
      if (index >= paragraphs.length) return;
      const result = await translateParagraph(title, paragraphs[index], source);
      if (!result) { failed = true; return; }
      translatedTitle ??= result.title;
      pairs[index] = { original: paragraphs[index], translated: result.body };
    }
  }
  await Promise.all(Array.from({ length: Math.min(3, paragraphs.length) }, worker));
  if (failed || !translatedTitle) return undefined;
  return { title: translatedTitle, body: pairs.map((pair) => pair.translated).join("\n\n"), pairs };
}

async function translateParagraph(title: string, body: string, source: Language) {
  const chunks: string[] = [];
  let remaining = body;
  while (remaining.length > 1200) {
    const boundary = Math.max(remaining.lastIndexOf("\n", 1200), remaining.lastIndexOf(". ", 1200));
    const end = boundary > 600 ? boundary + 1 : 1200;
    chunks.push(remaining.slice(0, end).trim());
    remaining = remaining.slice(end).trim();
  }
  if (remaining) chunks.push(remaining);
  if (!chunks.length) return undefined;
  const first = await translateNews(title, chunks[0], source);
  if (!first) return undefined;
  const parts = [first.body];
  for (const chunk of chunks.slice(1)) {
    const part = await translateNews(title, chunk, source);
    if (!part) return undefined;
    parts.push(part.body);
  }
  return { title: first.title, body: parts.join("\n\n") };
}
