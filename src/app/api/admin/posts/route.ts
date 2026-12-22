import { NextResponse, type NextRequest } from "next/server";
import { revalidatePath } from "next/cache";
import { isAuthenticated } from "@/lib/auth/session";
import { repository } from "@/lib/content";
import { articleInputSchema } from "@/lib/content/types";
import { normalizeSlug, isValidSlug } from "@/lib/content/slug";
import { reading } from "@/lib/content";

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

  // slug 先规范化（去空白、空格转连字符、剔除危险字符），再严格校验
  const rawSlug = typeof body.slug === "string" ? normalizeSlug(body.slug) : "";
  const parsed = articleInputSchema.safeParse({ ...body, slug: rawSlug });
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid article", issues: parsed.error.issues }, { status: 400 });
  }

  const data = parsed.data;
  if (!isValidSlug(data.slug)) {
    return NextResponse.json({ error: "slug 含非法字符" }, { status: 400 });
  }

  // 新建时 slug 冲突检测：同名文章已存在则拒绝，避免静默覆盖
  if (isNew && repository.draft(data.slug)) {
    return NextResponse.json({ error: "slug 已被占用，请更换后重试" }, { status: 409 });
  }

  // 编辑已存在文章时维护 updated 日期；新建不设置
  const existing = repository.draft(data.slug);
  const today = new Date().toISOString().slice(0, 10);
  const article = {
    ...data,
    updated: !isNew && existing ? today : data.updated,
    readingTime: data.readingTime || reading(data.body),
  };

  await repository.save(article);

  if (!article.draft) {
    revalidatePath("/");
    revalidatePath("/blog");
    revalidatePath(`/blog/${article.slug}`);
    revalidatePath("/sitemap.xml");
    revalidatePath("/rss.xml");
  }

  return NextResponse.json({ ok: true, slug: article.slug });
}
