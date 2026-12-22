import { NextResponse, type NextRequest } from "next/server";
import { isAuthenticated } from "@/lib/auth/session";
import { detectType, MEDIA_LIMITS, type MediaAsset } from "@/lib/media/types";
import { storage } from "@/lib/media";
import { upsertAsset } from "@/lib/media/manifest";

export const dynamic = "force-dynamic";

export async function POST(request: NextRequest) {
  if (!(await isAuthenticated())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  let body: { name?: string; mime?: string; size?: number; alt?: string };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const { name, mime, size, alt } = body;
  if (!name || !mime || typeof size !== "number") {
    return NextResponse.json({ error: "name, mime and size are required" }, { status: 400 });
  }

  const type = detectType(mime);
  if (!type) return NextResponse.json({ error: "Unsupported media type" }, { status: 415 });
  if (size > MEDIA_LIMITS[type].max) {
    return NextResponse.json({ error: "File too large" }, { status: 413 });
  }

  const ticket = await storage.signUpload({ name, mime, size });
  const asset: MediaAsset = {
    id: ticket.publicPath.split("/").pop() ?? name,
    path: ticket.publicPath,
    type,
    mime,
    size,
    alt: alt ?? "",
    createdAt: new Date().toISOString(),
  };
  upsertAsset(asset);

  return NextResponse.json(ticket);
}
