import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { isAuthenticated } from "@/lib/auth/session";
import { readingRepository } from "@/lib/reading/repository";
import { decodeRouteSlug } from "@/lib/content/slug";

export const dynamic = "force-dynamic";

export async function DELETE(_request: Request, { params }: { params: Promise<{ slug: string }> }) {
  if (!(await isAuthenticated())) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const { slug } = await params;
  const series = readingRepository.get(slug);
  if (!series) return NextResponse.json({ error: "系列不存在" }, { status: 404 });
  readingRepository.removeSeries(decodeRouteSlug(slug));
  revalidatePath("/reading");
  revalidatePath(`/reading/${series.slug}`);
  return NextResponse.json({ ok: true });
}
