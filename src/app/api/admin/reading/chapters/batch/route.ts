import { NextResponse, type NextRequest } from "next/server";
import { revalidatePath } from "next/cache";
import { isAuthenticated } from "@/lib/auth/session";
import { normalizeSlug, isValidSlug } from "@/lib/content/slug";
import { reading } from "@/lib/content";
import { readingRepository } from "@/lib/reading/repository";
import { chapterInputSchema, type ChapterInput } from "@/lib/reading/types";

export const dynamic = "force-dynamic";

export async function POST(request: NextRequest) {
  if (!(await isAuthenticated())) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  let body: { seriesSlug?: unknown; chapters?: unknown };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const seriesSlug = typeof body.seriesSlug === "string" ? body.seriesSlug : "";
  const series = readingRepository.get(seriesSlug);
  if (!series) return NextResponse.json({ error: "系列不存在" }, { status: 404 });
  if (!Array.isArray(body.chapters) || body.chapters.length === 0) {
    return NextResponse.json({ error: "没有可导入的章节" }, { status: 400 });
  }
  if (body.chapters.length > 50) {
    return NextResponse.json({ error: "单次最多导入 50 个文件" }, { status: 400 });
  }

  const chapters: ChapterInput[] = [];
  for (const [index, raw] of body.chapters.entries()) {
    if (!raw || typeof raw !== "object") {
      return NextResponse.json({ error: `第 ${index + 1} 个章节格式不正确` }, { status: 400 });
    }
    const record = raw as Record<string, unknown>;
    const slug = typeof record.slug === "string" ? normalizeSlug(record.slug) : "";
    const parsed = chapterInputSchema.safeParse({ ...record, slug });
    if (!parsed.success) {
      return NextResponse.json({ error: `第 ${index + 1} 个章节校验失败`, issues: parsed.error.issues }, { status: 400 });
    }
    if (!isValidSlug(parsed.data.slug)) {
      return NextResponse.json({ error: `第 ${index + 1} 个章节 slug 含非法字符` }, { status: 400 });
    }
    chapters.push(parsed.data);
  }

  const today = new Date().toISOString().slice(0, 10);
  try {
    readingRepository.saveChapters(series.slug, chapters.map((chapter) => ({
      ...chapter,
      updated: today,
      readingTime: reading(chapter.body),
    })));
  } catch (error) {
    if (error instanceof Error && error.message === "SLUG_CONFLICT") {
      return NextResponse.json({ error: "存在重复或已占用的章节 slug，请修改后再导入" }, { status: 409 });
    }
    throw error;
  }

  revalidatePath("/reading");
  revalidatePath(`/reading/${series.slug}`);
  return NextResponse.json({ ok: true, count: chapters.length });
}
