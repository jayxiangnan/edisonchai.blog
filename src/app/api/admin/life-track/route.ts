import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { isAuthenticated } from "@/lib/auth/session";
import { lifeTrackRepository, lifeTrackSchema } from "@/lib/life-track";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  if (!(await isAuthenticated())) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  let body: unknown;
  try { body = await request.json(); } catch { return NextResponse.json({ error: "Invalid JSON" }, { status: 400 }); }
  const parsed = lifeTrackSchema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: "请检查填写内容" }, { status: 400 });
  lifeTrackRepository.save(parsed.data);
  revalidatePath("/");
  revalidatePath("/life");
  revalidatePath("/admin/life");
  return NextResponse.json({ ok: true });
}

export async function DELETE(request: Request) {
  if (!(await isAuthenticated())) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const { id } = await request.json() as { id?: string };
  if (!id || !lifeTrackRepository.get(id)) return NextResponse.json({ error: "记录不存在" }, { status: 404 });
  lifeTrackRepository.remove(id);
  revalidatePath("/");
  revalidatePath("/life");
  revalidatePath("/admin/life");
  return NextResponse.json({ ok: true });
}
