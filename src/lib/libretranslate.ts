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
