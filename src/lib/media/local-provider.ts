import "server-only";
import fs from "node:fs";
import path from "node:path";
import type { StorageProvider, UploadTicket } from "./types";
import { assertWritableStorage } from "@/lib/storage-paths";

const publicDir = process.env.MEDIA_STORAGE_DIR || path.join(process.cwd(), "public", "media");

function safeName(name: string) {
  const base = path.basename(name).replace(/[^a-zA-Z0-9._-]/g, "-");
  return base || "file";
}

/** 默认 provider：文件落在 public/media。适合单机或构建后只读场景。 */
export class LocalStorageProvider implements StorageProvider {
  async signUpload({ name, mime, size }: { name: string; mime: string; size: number }): Promise<UploadTicket> {
    assertWritableStorage();
    if (process.env.NODE_ENV === "production" && !process.env.MEDIA_STORAGE_DIR && process.env.ALLOW_LOCAL_CONTENT_WRITES !== "true") {
      throw new Error("请配置持久化 MEDIA_STORAGE_DIR 后再上传媒体");
    }
    void mime;
    void size;
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}-${safeName(name)}`;
    return {
      uploadUrl: `/api/media/local?key=${encodeURIComponent(id)}`,
      publicPath: `/media/${id}`,
      method: "PUT",
      headers: {},
      expiresAt: new Date(Date.now() + 10 * 60 * 1000).toISOString(),
    };
  }

  async remove(publicPath: string): Promise<void> {
    assertWritableStorage();
    const file = path.join(publicDir, path.basename(publicPath));
    if (fs.existsSync(file)) fs.unlinkSync(file);
  }

  url(publicPath: string): string {
    return publicPath;
  }

  write(key: string, bytes: Buffer) {
    assertWritableStorage();
    fs.mkdirSync(publicDir, { recursive: true });
    fs.writeFileSync(path.join(publicDir, safeName(key)), bytes);
  }
}

export const localProvider = new LocalStorageProvider();

export { publicDir as mediaDirectory };
