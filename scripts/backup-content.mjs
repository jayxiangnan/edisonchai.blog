import { cp, mkdir, readdir, stat, writeFile } from "node:fs/promises";
import path from "node:path";

const destination = process.env.BACKUP_DIR;
if (!destination || !path.isAbsolute(destination)) throw new Error("请设置绝对路径 BACKUP_DIR");
const content = path.resolve(process.env.CONTENT_STORAGE_DIR || "content");
const media = path.resolve(process.env.MEDIA_STORAGE_DIR || "public/media");
for (const source of [content, media]) {
  if (destination === source || destination.startsWith(`${source}${path.sep}`)) throw new Error("备份目录必须位于数据目录之外");
}
await mkdir(destination, { recursive: true, mode: 0o700 });
const folder = path.join(destination, new Date().toISOString().replace(/[:.]/g, "-"));
await mkdir(folder, { mode: 0o700 });
const included = [];
for (const [name, source] of [["content", content], ["media", media]]) {
  try { await stat(source); } catch (error) { if (error.code === "ENOENT") continue; throw error; }
  await cp(source, path.join(folder, name), { recursive: true, errorOnExist: true, force: false });
  included.push(name);
}
await writeFile(path.join(folder, "backup.json"), JSON.stringify({ createdAt: new Date().toISOString(), included }, null, 2), { mode: 0o600 });
console.log(`备份完成 ${folder} (${included.join(", ")})`);
