import { NextResponse, type NextRequest } from "next/server";
import { revalidatePath } from "next/cache";
import { isAuthenticated } from "@/lib/auth/session";
import { normalizeSlug, isValidSlug } from "@/lib/content/slug";
import { readingRepository } from "@/lib/reading/repository";
import { seriesInputSchema } from "@/lib/reading/types";

export const dynamic = "force-dynamic";

export async function POST(request: NextRequest) {
  if (!(await isAuthenticated())) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  let body: Record<string, unknown>;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const isNew = body.isNew === true;
  const rawSlug = typeof body.slug === "string" ? normalizeSlug(body.slug) : "";
  const parsed = seriesInputSchema.safeParse({ ...body, slug: rawSlug });
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid series", issues: parsed.error.issues }, { status: 400 });
  }
  if (!isValidSlug(parsed.data.slug)) {
    return NextResponse.json({ error: "slug 含非法字符" }, { status: 400 });
  }

  const existing = readingRepository.get(parsed.data.slug);
  if (isNew && existing) return NextResponse.json({ error: "slug 已被占用，请更换后重试" }, { status: 409 });
  if (!isNew && (!existing || existing.slug !== parsed.data.slug)) {
    return NextResponse.json({ error: "编辑时不能修改系列 slug" }, { status: 400 });
  }

  const today = new Date().toISOString().slice(0, 10);
  const series = {
    ...parsed.data,
    createdAt: !isNew && existing ? existing.createdAt : today,
    updatedAt: today,
  };
  try {
    readingRepository.saveSeries(series, isNew);
  } catch (error) {
    if (error instanceof Error && error.message === "SLUG_CONFLICT") {
      return NextResponse.json({ error: "slug 已被占用，请更换后重试" }, { status: 409 });
    }
    throw error;
  }

  revalidatePath("/reading");
  revalidatePath(`/reading/${series.slug}`);
  return NextResponse.json({ ok: true, slug: series.slug });
}
