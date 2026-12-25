import { NextResponse } from "next/server";
import { randomUUID } from "node:crypto";
import { isAuthenticated } from "@/lib/auth/session";
import { managedMemes, getManagedMeme, saveManagedMeme } from "@/lib/memes/repository";
import { memeRightsSchema, canPublish } from "@/lib/memes/rights";

export const runtime = "nodejs";
const formats: Record<string, { ext: string; check: (b: Buffer) => boolean }> = {
  "image/png": { ext: "png", check: b => b.subarray(0, 8).equals(Buffer.from([137,80,78,71,13,10,26,10])) },
  "image/jpeg": { ext: "jpg", check: b => b[0] === 255 && b[1] === 216 && b[2] === 255 },
  "image/gif": { ext: "gif", check: b => ["GIF87a","GIF89a"].includes(b.subarray(0,6).toString()) },
  "image/webp": { ext: "webp", check: b => b.subarray(0,4).toString() === "RIFF" && b.subarray(8,12).toString() === "WEBP" },
};
const fail = (error: string, status = 400) => NextResponse.json({ error }, { status });

export async function GET() {
  if (!(await isAuthenticated())) return fail("请先登录", 401);
  return NextResponse.json({ items: managedMemes() });
}
export async function POST(request: Request) {
  if (!(await isAuthenticated())) return fail("请先登录", 401);
  if (Number(request.headers.get("content-length") || 0) > 6 * 1024 * 1024) return fail("文件过大", 413);
  const form = await request.formData().catch(() => null);
  if (!form) return fail("无法读取表单");
  const file = form.get("file");
  if (!(file instanceof File) || file.size > 5 * 1024 * 1024 || !file.size) return fail("请选择不超过 5 MB 的图片");
  const format = formats[file.type];
  const bytes = Buffer.from(await file.arrayBuffer());
  if (!format || !format.check(bytes)) return fail("图片格式不匹配");
  const id = randomUUID();
  const parsed = memeRightsSchema.safeParse({
    title: form.get("title"), tags: String(form.get("tags") || "").split(/[,，]/).map(s => s.trim()).filter(Boolean),
    category: form.get("category"), author: form.get("author"), source: form.get("source"),
    evidence: form.get("evidence"), display: form.get("display") === "on", edit: form.get("edit") === "on",
    download: form.get("download") === "on", expiresAt: String(form.get("expiresAt") || "") || undefined,
    mediaKey: `meme-${id}.${format.ext}`,
  });
  if (!parsed.success) return fail("请填写完整的素材来源和授权凭证");
  const item = { ...parsed.data, id, status: "draft" as const, createdAt: new Date().toISOString() };
  saveManagedMeme(item, bytes, file.type);
  return NextResponse.json({ ok: true, item });
}
export async function PATCH(request: Request) {
  if (!(await isAuthenticated())) return fail("请先登录", 401);
  const body = await request.json().catch(() => null) as { id?: string; status?: string } | null;
  const item = body?.id ? getManagedMeme(body.id) : undefined;
  if (!item) return fail("素材不存在", 404);
  if (body?.status !== "published" && body?.status !== "withdrawn") return fail("状态无效");
  if (body.status === "published" && !canPublish(item)) return fail("缺少展示授权或授权已过期");
  saveManagedMeme({ ...item, status: body.status });
  return NextResponse.json({ ok: true });
}
