import { NextRequest, NextResponse } from "next/server";
import { publishedViewTarget, recordView, viewKinds, type ViewKind } from "@/lib/page-views";
import { site } from "@/lib/site";

export const runtime = "nodejs";

export async function POST(request: NextRequest) {
  const origin = request.headers.get("origin");
  if (!origin || (origin !== new URL(request.url).origin && origin !== new URL(site.url).origin)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }
  const body = await request.json().catch(() => null);
  if (
    !body ||
    !viewKinds.includes(body.kind) ||
    typeof body.key !== "string" ||
    !body.key ||
    body.key.length > 200 ||
    !publishedViewTarget(body.kind as ViewKind, body.key)
  ) {
    return NextResponse.json({ error: "Invalid target" }, { status: 400 });
  }
  const views = recordView(body.kind as ViewKind, body.key);
  return NextResponse.json({ views }, { headers: { "Cache-Control": "no-store" } });
}
