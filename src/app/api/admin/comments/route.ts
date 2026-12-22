import { NextResponse } from "next/server";
import { isAuthenticated } from "@/lib/auth/session";
import { allComments, targetTitle } from "@/lib/comments/repository";
import { targetHref } from "@/lib/comments/types";

export const dynamic = "force-dynamic";

export async function GET() {
  if (!(await isAuthenticated())) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const comments = allComments().map((item) => ({
    ...item,
    title: targetTitle(item.targetType, item.targetSlug),
    href: targetHref(item.targetType, item.targetSlug),
  }));
  return NextResponse.json({ comments });
}
