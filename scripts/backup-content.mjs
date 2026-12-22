import { DatabaseSync } from "node:sqlite";
import { mkdirSync, existsSync, chmodSync } from "node:fs";
import path from "node:path";

const destination = process.env.BACKUP_DIR;
if (!destination || !path.isAbsolute(destination)) throw new Error("请设置绝对路径 BACKUP_DIR");
const source = path.resolve(process.env.DATABASE_PATH || ".data/edisonchai.sqlite");
if (!existsSync(source)) throw new Error("数据库不存在，请先迁移内容");
mkdirSync(destination, { recursive: true, mode: 0o700 });
const folder = path.join(destination, new Date().toISOString().replace(/[:.]/g, "-"));
mkdirSync(folder, { mode: 0o700 });
const target = path.join(folder, "edisonchai.sqlite");
const db = new DatabaseSync(source, { readOnly: true });
try {
  // SQLite produces a consistent snapshot including committed WAL transactions.
  db.prepare("VACUUM INTO ?").run(target);
  chmodSync(target, 0o600);
} finally {
  db.close();
}
console.log(`数据库备份完成 ${target}`);
