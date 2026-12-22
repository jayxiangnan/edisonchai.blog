import "server-only";
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { assertWritableStorage, contentPath } from "@/lib/storage-paths";

// Preserve the previous file before an update or deletion. Snapshots stay outside public/.
export function snapshotFile(file: string, kind: string) {
  if (!fs.existsSync(file)) return;
  assertWritableStorage();
  const bytes = fs.readFileSync(file);
  const digest = crypto.createHash("sha256").update(bytes).digest("hex");
  const dir = contentPath(".history", kind.replace(/[^a-z0-9-]/gi, "-"));
  fs.mkdirSync(dir, { recursive: true, mode: 0o700 });
  const name = `${Date.now()}-${digest.slice(0, 12)}-${path.basename(file)}`;
  fs.writeFileSync(path.join(dir, name), bytes, { flag: "wx", mode: 0o600 });
}
