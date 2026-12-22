import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { isAuthenticated } from "@/lib/auth/session";
import { removeNews } from "@/lib/news";

export async function DELETE(_request: Request, { params }: { params: Promise<{ slug: string }> }) {
  if (!(await isAuthenticated())) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const { slug } = await params;
  try { removeNews(slug); } catch { return NextResponse.json({ error: "删除失败，请检查存储配置" }, { status: 400 }); }
  revalidatePath("/news");
  revalidatePath(`/news/${slug}`);
  return NextResponse.json({ ok: true });
}
