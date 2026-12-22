import "server-only";
import path from "node:path";

// Mount a persistent volume here in production. Existing local files remain the default.
export function contentPath(...segments: string[]) {
  return path.join(process.env.CONTENT_STORAGE_DIR || path.join(process.cwd(), "content"), ...segments);
}

export function assertWritableStorage() {
  if (process.env.NODE_ENV === "production" && !process.env.CONTENT_STORAGE_DIR && process.env.ALLOW_LOCAL_CONTENT_WRITES !== "true") {
    throw new Error("请配置持久化 CONTENT_STORAGE_DIR 后再写入内容");
  }
}
