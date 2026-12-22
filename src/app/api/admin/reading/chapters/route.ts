import { NextResponse, type NextRequest } from "next/server";
import { revalidatePath } from "next/cache";
import { isAuthenticated } from "@/lib/auth/session";
import { normalizeSlug, isValidSlug } from "@/lib/content/slug";
import { reading } from "@/lib/content";
import { readingRepository } from "@/lib/reading/repository";
import { chapterInputSchema } from "@/lib/reading/types";

export const dynamic = "force-dynamic";

export async function POST(request: NextRequest) {
  if (!(await isAuthenticated())) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  let body: Record<string, unknown>;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const seriesSlug = typeof body.seriesSlug === "string" ? body.seriesSlug : "";
  const series = readingRepository.get(seriesSlug);
  if (!series) return NextResponse.json({ error: "系列不存在" }, { status: 404 });

  const isNew = body.isNew === true;
  const rawSlug = typeof body.slug === "string" ? normalizeSlug(body.slug) : "";
  const parsed = chapterInputSchema.safeParse({ ...body, slug: rawSlug });
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid chapter", issues: parsed.error.issues }, { status: 400 });
  }
  if (!isValidSlug(parsed.data.slug)) {
    return NextResponse.json({ error: "slug 含非法字符" }, { status: 400 });
  }

  const existing = readingRepository.chapter(series.slug, parsed.data.slug);
  if (isNew && existing) return NextResponse.json({ error: "slug 已被占用，请更换后重试" }, { status: 409 });
  if (!isNew && !existing) return NextResponse.json({ error: "章节不存在" }, { status: 404 });

  const chapter = {
    ...parsed.data,
    updated: new Date().toISOString().slice(0, 10),
    readingTime: reading(parsed.data.body),
  };

  try {
    readingRepository.saveChapter(series.slug, chapter, isNew);
  } catch (error) {
    if (error instanceof Error && error.message === "SLUG_CONFLICT") {
      return NextResponse.json({ error: "slug 已被占用，请更换后重试" }, { status: 409 });
    }
    throw error;
  }

  revalidatePath("/reading");
  revalidatePath(`/reading/${series.slug}`);
  revalidatePath(`/reading/${series.slug}/${chapter.slug}`);
  return NextResponse.json({ ok: true, slug: chapter.slug });
}
