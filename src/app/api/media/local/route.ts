import { NextResponse, type NextRequest } from "next/server";
import { isAuthenticated } from "@/lib/auth/session";
import { localProvider } from "@/lib/media/local-provider";
import { MEDIA_LIMITS, detectType } from "@/lib/media/types";

export const dynamic = "force-dynamic";

/** 本地 provider 的接收端点：签名后由客户端 PUT 文件。 */
export async function PUT(request: NextRequest) {
  if (!(await isAuthenticated())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const key = request.nextUrl.searchParams.get("key");
  const mime = request.headers.get("content-type") ?? "";
  // key 由 sign 接口生成；只允许安全文件名，避免路径穿越
  if (!key || key.startsWith("meme-") || key.includes("/") || key.includes("..") || key.length > 200) {
    return NextResponse.json({ error: "Invalid key" }, { status: 400 });
  }

  const type = detectType(mime);
  if (!type) return NextResponse.json({ error: "Unsupported media type" }, { status: 415 });

  const bytes = Buffer.from(await request.arrayBuffer());
  if (bytes.length > MEDIA_LIMITS[type].max) {
    return NextResponse.json({ error: "File too large" }, { status: 413 });
  }

  localProvider.write(key, bytes, mime);
  return NextResponse.json({ ok: true, path: `/media/${key}` });
}
