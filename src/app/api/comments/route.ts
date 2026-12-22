import { NextResponse, type NextRequest } from "next/server";
import { isAuthenticated } from "@/lib/auth/session";
import { commentInputSchema, commentTargetTypes, normalizeTargetSlug, type CommentTargetType } from "@/lib/comments/types";
import { addComment, targetExists, visibleComments } from "@/lib/comments/repository";
import { allowComment, clientIp } from "@/lib/comments/rate-limit";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const params = request.nextUrl.searchParams;
  const type = params.get("type") ?? "";
  const slug = params.get("slug") ?? "";
  if (!commentTargetTypes.includes(type as CommentTargetType) || !slug.trim()) {
    return NextResponse.json({ error: "参数无效" }, { status: 400 });
  }
  const normalized = normalizeTargetSlug(type as CommentTargetType, slug);
  if (!normalized) return NextResponse.json({ error: "参数无效" }, { status: 400 });

  const comments = visibleComments(type as CommentTargetType, normalized);
  const total = comments.reduce((sum, item) => sum + 1 + item.replies.length, 0);
  return NextResponse.json({ comments, total });
}

export async function POST(request: NextRequest) {
  const body = await request.json().catch(() => null);
  const parsed = commentInputSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "请检查评论内容" }, { status: 400 });
  }

  // 隐藏蜜罐字段：机器人填写后静默拒绝
  if (parsed.data.website?.trim()) {
    return NextResponse.json({ ok: true });
  }

  const targetSlug = normalizeTargetSlug(parsed.data.targetType, parsed.data.targetSlug);
  if (!targetSlug || !targetExists(parsed.data.targetType, targetSlug)) {
    return NextResponse.json({ error: "目标内容不存在" }, { status: 404 });
  }

  if (!allowComment(clientIp(request.headers), parsed.data.body)) {
    return NextResponse.json({ error: "提交过于频繁，请稍后再试" }, { status: 429 });
  }

  try {
    const record = addComment(
      { ...parsed.data, targetSlug },
      { isAdmin: await isAuthenticated() },
    );
    const comments = visibleComments(parsed.data.targetType, targetSlug);
    const total = comments.reduce((sum, item) => sum + 1 + item.replies.length, 0);
    return NextResponse.json({ ok: true, id: record.id, comments, total }, { status: 201 });
  } catch (error) {
    const message = error instanceof Error ? error.message : "";
    const status = message === "PARENT_NOT_FOUND" ? 400 : 500;
    return NextResponse.json(
      { error: status === 400 ? "回复的评论不存在" : "评论保存失败，请稍后重试" },
      { status },
    );
  }
}
