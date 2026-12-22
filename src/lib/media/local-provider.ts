import "server-only";
import path from "node:path";
import crypto from "node:crypto";
import type { StorageProvider, UploadTicket } from "./types";
import { deleteMedia, putMedia } from "@/lib/database/store";

function safeName(name: string) {
  return path.basename(name).replace(/[^a-zA-Z0-9._-]/g, "-") || "file";
}
export class LocalStorageProvider implements StorageProvider {
  async signUpload(input: { name: string; mime: string; size: number }): Promise<UploadTicket> {
    const id = `${Date.now()}-${crypto.randomUUID()}-${safeName(input.name)}`;
    return {
      uploadUrl: `/api/media/local?key=${encodeURIComponent(id)}`,
      publicPath: `/media/${id}`,
      method: "PUT",
      headers: {},
      expiresAt: new Date(Date.now() + 600000).toISOString(),
    };
  }
  async remove(publicPath: string) {
    deleteMedia(path.basename(publicPath));
  }
  url(publicPath: string) {
    return publicPath;
  }
  write(key: string, bytes: Buffer, mime: string) {
    putMedia(key, mime, bytes);
  }
}
export const localProvider = new LocalStorageProvider();
