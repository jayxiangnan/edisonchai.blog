import { timingSafeEqual } from "node:crypto";
import { importNews } from "@/lib/news-import";

export const runtime = "nodejs";
export const maxDuration = 1800;

export async function POST(request: Request) {
  const secret = process.env.NEWS_IMPORT_SECRET;
  const supplied = request.headers.get("authorization") ?? "";
  const expected = secret ? `Bearer ${secret}` : "";
  const a = Buffer.from(supplied);
  const b = Buffer.from(expected);
  if (!secret || a.length !== b.length || !timingSafeEqual(a, b)) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }
  const results = await importNews();
  return Response.json({ results }, { headers: { "Cache-Control": "no-store" } });
}
