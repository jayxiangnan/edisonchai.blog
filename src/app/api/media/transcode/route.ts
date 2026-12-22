import { NextResponse, type NextRequest } from "next/server";
import { revalidatePath } from "next/cache";
import { mediaAssetSchema } from "@/lib/media/types";
import { upsertAsset } from "@/lib/media/manifest";

export const dynamic = "force-dynamic";

/**
 * 转码回调：外部转码服务完成后调用，更新清单中的媒体元数据。
 * 生产环境应校验签名头，此处复用 REVALIDATE_SECRET。
 */
export async function POST(request: NextRequest) {
  const secret = process.env.REVALIDATE_SECRET;
  const supplied = request.headers.get("x-revalidate-secret");
  if (!secret || supplied !== secret) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  let body: Record<string, unknown>;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const parsed = mediaAssetSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid asset" }, { status: 400 });
  }

  upsertAsset(parsed.data);
  revalidatePath("/");
  revalidatePath("/blog");
  return NextResponse.json({ ok: true });
}
