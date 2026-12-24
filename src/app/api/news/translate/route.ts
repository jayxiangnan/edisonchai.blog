import { NextResponse } from "next/server";
import { newsItem } from "@/lib/news";
import { translateFullNews } from "@/lib/libretranslate";
import { readJsonLimited } from "@/lib/http/read-json-limited";

const pending = new Map<string, Promise<Awaited<ReturnType<typeof translateFullNews>>>>();

export async function POST(request: Request) {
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
    !("slug" in body) ||
    typeof body.slug !== "string" ||
    body.slug.length > 200
  )
    return NextResponse.json({ error: "请求参数无效" }, { status: 400 });
  const item = newsItem(body.slug);
  if (!item) return NextResponse.json({ error: "资讯不存在" }, { status: 404 });
  if (item.translatedBody)
    return NextResponse.json({
      translated: item.translatedBody,
      title: item.title,
      pairs: item.translationPairs,
    });
  if (!process.env.LIBRETRANSLATE_URL || item.body.length > 30000)
    return NextResponse.json({ error: "翻译服务暂不可用" }, { status: 503 });
  const source = item.originalLanguage ?? (/[\u3400-\u9fff]/u.test(item.body) ? "zh" : "en");
  let task = pending.get(item.slug);
  if (!task) {
    if (pending.size >= 3)
      return NextResponse.json({ error: "翻译服务繁忙，请稍后重试" }, { status: 429 });
    task = translateFullNews(item.originalTitle || item.title, item.body, source);
    pending.set(item.slug, task);
  }
  try {
    const result = await task;
    if (!result) return NextResponse.json({ error: "翻译失败，请重试" }, { status: 502 });
    return NextResponse.json({ translated: result.body, title: result.title, pairs: result.pairs });
  } finally {
    if (pending.get(item.slug) === task) pending.delete(item.slug);
  }
}
