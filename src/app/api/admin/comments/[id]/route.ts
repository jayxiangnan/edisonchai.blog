import { NextResponse, type NextRequest } from "next/server";
import { isAuthenticated } from "@/lib/auth/session";
import { removeComment, setCommentStatus } from "@/lib/comments/repository";

export async function PATCH(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  if (!(await isAuthenticated())) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const { id } = await params;
  const body = await request.json().catch(() => null);
  const status = body?.status;
  if (status !== "visible" && status !== "hidden") {
    return NextResponse.json({ error: "状态无效" }, { status: 400 });
  }
  if (!setCommentStatus(id, status)) return NextResponse.json({ error: "评论不存在" }, { status: 404 });
  return NextResponse.json({ ok: true });
}

export async function DELETE(_request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  if (!(await isAuthenticated())) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const { id } = await params;
  if (!removeComment(id)) return NextResponse.json({ error: "评论不存在" }, { status: 404 });
  return NextResponse.json({ ok: true });
}
