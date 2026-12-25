import { randomUUID, createHash } from "node:crypto";
import { database } from "@/lib/database/store";
import { saveManagedMeme } from "@/lib/memes/repository";
import { memeRightsSchema } from "@/lib/memes/rights";

export const runtime = "nodejs";
const types: Record<string, { ext: string; valid: (b: Buffer) => boolean }> = {
  "image/png": { ext: "png", valid: b => b.subarray(0,8).equals(Buffer.from([137,80,78,71,13,10,26,10])) },
  "image/jpeg": { ext: "jpg", valid: b => b[0] === 255 && b[1] === 216 && b[2] === 255 },
  "image/gif": { ext: "gif", valid: b => ["GIF87a","GIF89a"].includes(b.subarray(0,6).toString()) },
  "image/webp": { ext: "webp", valid: b => b.subarray(0,4).toString() === "RIFF" && b.subarray(8,12).toString() === "WEBP" },
};
const fail = (error: string, status = 400) => Response.json({ error }, { status });
export async function POST(request: Request) {
  // Only accept same-origin browser submissions. Rate-limit by the proxy-provided address.
  const origin = request.headers.get("origin");
  let originHost = "";
  try { originHost = origin ? new URL(origin).host : ""; } catch { return fail("来源无效", 403); }
  if (!originHost || originHost !== request.headers.get("host")) return fail("来源无效", 403);
  if (Number(request.headers.get("content-length") || 0) > 6 * 1024 * 1024) return fail("文件过大", 413);
  const address = (request.headers.get("x-forwarded-for") || "unknown").split(",")[0].trim();
  const key = createHash("sha256").update(address).digest("hex");
  const db = database();
  db.exec("CREATE TABLE IF NOT EXISTS meme_submission_limits (key TEXT PRIMARY KEY, window INTEGER NOT NULL, count INTEGER NOT NULL)");
  const window = Math.floor(Date.now() / 3600000);
  const row = db.prepare("SELECT window,count FROM meme_submission_limits WHERE key=?").get(key);
  if (row && Number(row.window) === window && Number(row.count) >= 5) return fail("投稿过于频繁，请稍后再试", 429);
  db.prepare("INSERT INTO meme_submission_limits(key,window,count) VALUES(?,?,1) ON CONFLICT(key) DO UPDATE SET count=CASE WHEN window=excluded.window THEN count+1 ELSE 1 END, window=excluded.window").run(key, window);
  db.prepare("DELETE FROM meme_submission_limits WHERE window < ?").run(window - 24);
  const form = await request.formData().catch(() => null);
  if (!form || form.get("consent") !== "on") return fail("请确认拥有投稿及展示授权");
  const file = form.get("file");
  if (!(file instanceof File) || !file.size || file.size > 5 * 1024 * 1024) return fail("请选择不超过 5 MB 的图片");
  const format = types[file.type];
  const bytes = Buffer.from(await file.arrayBuffer());
  if (!format || !format.valid(bytes)) return fail("图片格式不匹配");
  const id = randomUUID();
  const parsed = memeRightsSchema.safeParse({
    title: form.get("title"), tags: String(form.get("tags") || "").split(/[,，]/).map(s => s.trim()).filter(Boolean),
    category: form.get("category"), author: form.get("author"), source: form.get("source"),
    evidence: form.get("evidence"), display: true, edit: form.get("edit") === "on",
    download: form.get("download") === "on", mediaKey: `meme-${id}.${format.ext}`,
  });
  if (!parsed.success) return fail("请填写完整的作品和授权信息");
  saveManagedMeme({ ...parsed.data, id, status: "draft", createdAt: new Date().toISOString() }, bytes, file.type);
  return Response.json({ ok: true });
}
