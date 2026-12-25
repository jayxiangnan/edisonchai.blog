import { getManagedMeme } from "@/lib/memes/repository";
import { canPublish } from "@/lib/memes/rights";
import { getMedia } from "@/lib/database/store";
import { isAuthenticated } from "@/lib/auth/session";

export const dynamic = "force-dynamic";
export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!/^[a-f0-9-]{36}$/.test(id)) return new Response(null, { status: 404 });
  const item = getManagedMeme(id);
  if (!item || (!(item.status === "published" && canPublish(item)) && !(await isAuthenticated())))
    return new Response(null, { status: 404 });
  const media = getMedia(item.mediaKey);
  if (!media) return new Response(null, { status: 404 });
  return new Response(new Uint8Array(media.bytes), { headers: {
    "Content-Type": media.mime, "X-Content-Type-Options": "nosniff", "Cache-Control": "private, no-store",
  } });
}
