import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { isAuthenticated } from "@/lib/auth/session";
import { readingRepository } from "@/lib/reading/repository";
import { decodeRouteSlug } from "@/lib/content/slug";

export const dynamic = "force-dynamic";

export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ series: string; chapter: string }> },
) {
  if (!(await isAuthenticated())) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const { series, chapter } = await params;
  const item = readingRepository.chapter(series, chapter);
  if (!item) return NextResponse.json({ error: "章节不存在" }, { status: 404 });
  const seriesItem = readingRepository.get(series);
  readingRepository.removeChapter(decodeRouteSlug(series), decodeRouteSlug(chapter));
  revalidatePath("/reading");
  if (seriesItem) {
    revalidatePath(`/reading/${seriesItem.slug}`);
    revalidatePath(`/reading/${seriesItem.slug}/${item.slug}`);
  }
  return NextResponse.json({ ok: true });
}
