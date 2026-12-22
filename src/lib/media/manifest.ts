import "server-only";
import fs from "node:fs";
import path from "node:path";
import { mediaAssetSchema, type MediaAsset } from "./types";
import { contentPath, assertWritableStorage } from "@/lib/storage-paths";
import { snapshotFile } from "@/lib/content-snapshots";

const file = contentPath("media", "manifest.json");

export function readManifest(): MediaAsset[] {
  if (!fs.existsSync(file)) return [];
  try {
    const raw = JSON.parse(fs.readFileSync(file, "utf8")) as unknown[];
    return raw.flatMap((item) => {
      const parsed = mediaAssetSchema.safeParse(item);
      return parsed.success ? [parsed.data] : [];
    });
  } catch {
    return [];
  }
}

export function writeManifest(items: MediaAsset[]) {
  assertWritableStorage();
  snapshotFile(file, "media-manifest");
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, JSON.stringify(items, null, 2) + "\n", "utf8");
}

export function upsertAsset(asset: MediaAsset) {
  const items = readManifest().filter((x) => x.id !== asset.id);
  items.unshift(asset);
  writeManifest(items);
  return asset;
}

export function findAsset(pathOrId: string) {
  return readManifest().find((x) => x.path === pathOrId || x.id === pathOrId);
}
