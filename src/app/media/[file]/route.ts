import { NextResponse } from "next/server";
import fs from "node:fs/promises";
import path from "node:path";
import { mediaDirectory } from "@/lib/media/local-provider";

export const dynamic = "force-dynamic";
const mime: Record<string, string> = { jpg: "image/jpeg", jpeg: "image/jpeg", png: "image/png", webp: "image/webp", avif: "image/avif", gif: "image/gif", mp3: "audio/mpeg", m4a: "audio/mp4", wav: "audio/wav", ogg: "audio/ogg", webm: "video/webm", mp4: "video/mp4" };

export async function GET(_request: Request, { params }: { params: Promise<{ file: string }> }) {
  const { file } = await params;
  if (!/^[a-zA-Z0-9._-]+$/.test(file) || file.includes("..")) return new NextResponse(null, { status: 400 });
  const type = mime[path.extname(file).slice(1).toLowerCase()];
  if (!type) return new NextResponse(null, { status: 415 });
  try {
    const bytes = await fs.readFile(path.join(mediaDirectory, file));
    return new NextResponse(new Uint8Array(bytes), { headers: { "Content-Type": type, "X-Content-Type-Options": "nosniff", "Cache-Control": "public, max-age=3600" } });
  } catch { return new NextResponse(null, { status: 404 }); }
}
