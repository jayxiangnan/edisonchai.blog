import { NextResponse } from "next/server";
import { readingRepository } from "@/lib/reading/repository";
import { translateFullNews } from "@/lib/libretranslate";
import { readJsonLimited } from "@/lib/http/read-json-limited";

// Limit expensive translation work to one request per server process.
let translating = false;
const cache = new Map<
  string,
  { pairs: { original: string; translated: string }[]; title: string; source: "zh" | "en" }
>();

export async function POST(request: Request) {
  if (!process.env.LIBRETRANSLATE_URL) {
    return NextResponse.json({ error: "翻译服务尚未配置" }, { status: 503 });
  }
  const parsedBody = await readJsonLimited(request, 2048);
  if (!parsedBody.ok) {
    return NextResponse.json(
      { error: parsedBody.status === 413 ? "请求过大" : "请求格式无效" },
      { status: parsedBody.status },
    );
  }
  const body = parsedBody.value;
  if (
    !body ||
    typeof body !== "object" ||
    !("series" in body) ||
    !("chapter" in body) ||
    typeof body.series !== "string" ||
    typeof body.chapter !== "string" ||
    body.series.length > 200 ||
    body.chapter.length > 200
  ) {
    return NextResponse.json({ error: "请求参数无效" }, { status: 400 });
  }
  const chapter = readingRepository.chapter(body.series, body.chapter);
  const series = readingRepository.get(body.series);
  if (!chapter || chapter.draft || !series) {
    return NextResponse.json({ error: "章节不存在" }, { status: 404 });
  }
  if (chapter.body.length > 30000) {
    return NextResponse.json({ error: "章节过长，请联系站长分段翻译" }, { status: 413 });
  }
  const key = JSON.stringify([body.series, body.chapter, chapter.title, chapter.body]);
  const cached = cache.get(key);
  if (cached) return NextResponse.json(cached);
  if (translating) return NextResponse.json({ error: "翻译服务繁忙，请稍后重试" }, { status: 429 });
  translating = true;
  try {
    const source = /[\u3400-\u9fff]/u.test(chapter.body) ? "zh" : "en";
    const result = await translateFullNews(chapter.title, chapter.body, source);
    if (!result) return NextResponse.json({ error: "翻译失败，请稍后重试" }, { status: 502 });
    const value = { pairs: result.pairs, title: result.title, source } satisfies {
      pairs: { original: string; translated: string }[];
      title: string;
      source: "zh" | "en";
    };
    if (cache.size >= 20) cache.delete(cache.keys().next().value!);
    cache.set(key, value);
    return NextResponse.json(value);
  } finally {
    translating = false;
  }
}
