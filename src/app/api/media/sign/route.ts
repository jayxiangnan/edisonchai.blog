import { NextResponse, type NextRequest } from "next/server";
import { isAuthenticated } from "@/lib/auth/session";
import { detectType, MEDIA_LIMITS, type MediaAsset } from "@/lib/media/types";
import { storage } from "@/lib/media";
import { upsertAsset } from "@/lib/media/manifest";
import { readJsonLimited } from "@/lib/http/read-json-limited";

export const dynamic = "force-dynamic";

export async function POST(request: NextRequest) {
  if (!(await isAuthenticated())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const parsedBody = await readJsonLimited(request, 4096);
  if (!parsedBody.ok) {
    return NextResponse.json(
      { error: parsedBody.status === 413 ? "Request too large" : "Invalid JSON" },
      { status: parsedBody.status },
    );
  }
  if (
    !parsedBody.value ||
    typeof parsedBody.value !== "object" ||
    Array.isArray(parsedBody.value)
  ) {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }
  const body = parsedBody.value as {
    name?: unknown;
    mime?: unknown;
    size?: unknown;
    alt?: unknown;
  };

  const { name, mime, size, alt } = body;
  if (
    typeof name !== "string" ||
    name.trim().length === 0 ||
    name.length > 255 ||
    typeof mime !== "string" ||
    typeof size !== "number" ||
    !Number.isSafeInteger(size) ||
    size <= 0 ||
    (alt !== undefined && (typeof alt !== "string" || alt.length > 500))
  ) {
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
    alt: typeof alt === "string" ? alt : "",
    createdAt: new Date().toISOString(),
  };
  upsertAsset(asset);

  return NextResponse.json(ticket);
}
