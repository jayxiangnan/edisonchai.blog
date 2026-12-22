import { NextResponse, type NextRequest } from "next/server";
import { revalidatePath } from "next/cache";
import { isAuthenticated } from "@/lib/auth/session";
import { articleInputSchema } from "@/lib/content/types";
import { normalizeSlug } from "@/lib/content/slug";
import { saveNews } from "@/lib/news";

export async function POST(request: NextRequest) {
  if (!(await isAuthenticated())) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const body = await request.json().catch(() => null);
  if (!body || typeof body !== "object") return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  const parsed = articleInputSchema.safeParse({ ...body, slug: typeof body.slug === "string" ? normalizeSlug(body.slug) : "" });
  if (!parsed.success) return NextResponse.json({ error: "请检查资讯字段" }, { status: 400 });
  try {
    saveNews(parsed.data, body.isNew === true);
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error && error.message === "SLUG_CONFLICT" ? "Slug 已被占用" : "内容存储写入失败，请检查部署配置" }, { status: 409 });
  }
  revalidatePath("/news");
  revalidatePath(`/news/${parsed.data.slug}`);
  return NextResponse.json({ ok: true, slug: parsed.data.slug });
}
