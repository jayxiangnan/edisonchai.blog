import { NextResponse } from "next/server";
import { mediaInfo, mediaSlice } from "@/lib/database/store";
import { detectType } from "@/lib/media/types";

export const dynamic = "force-dynamic";
type Context = { params: Promise<{ file: string }> };

async function serve(request: Request, { params }: Context, head: boolean) {
  const { file } = await params;
  if (file.startsWith("meme-") || !/^[a-zA-Z0-9._-]+$/.test(file) || file.includes(".."))
    return new NextResponse(null, { status: 400 });
  const media = mediaInfo(file);
  if (!media || !detectType(media.mime)) return new NextResponse(null, { status: 404 });
  const size = media.size;
  const headers = new Headers({
    "Content-Type": media.mime,
    "X-Content-Type-Options": "nosniff",
    "Cache-Control": "public, max-age=3600",
    "Accept-Ranges": "bytes",
    "Content-Length": String(size),
  });
  let start = 0,
    end = size - 1,
    status = 200;
  const range = request.headers.get("range");
  if (range) {
    const match = /^bytes=(\d*)-(\d*)$/.exec(range);
    if (!match || (!match[1] && !match[2]) || size === 0)
      return new NextResponse(null, {
        status: 416,
        headers: { "Content-Range": `bytes */${size}` },
      });
    if (!match[1]) start = Math.max(0, size - Number(match[2]));
    else {
      start = Number(match[1]);
      if (match[2]) end = Math.min(end, Number(match[2]));
    }
    if (!Number.isSafeInteger(start) || !Number.isSafeInteger(end) || start > end || start >= size)
      return new NextResponse(null, {
        status: 416,
        headers: { "Content-Range": `bytes */${size}` },
      });
    status = 206;
    headers.set("Content-Range", `bytes ${start}-${end}/${size}`);
    headers.set("Content-Length", String(end - start + 1));
  }
  return new NextResponse(
    head ? null : new Uint8Array(mediaSlice(file, start, end - start + 1) ?? []),
    { status, headers },
  );
}
export function GET(request: Request, context: Context) {
  return serve(request, context, false);
}
export function HEAD(request: Request, context: Context) {
  return serve(request, context, true);
}
