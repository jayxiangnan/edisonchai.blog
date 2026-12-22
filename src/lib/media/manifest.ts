import "server-only";
import { getDocument, listDocuments, putDocument } from "@/lib/database/store";
import type { MediaAsset } from "./types";

export function readManifest() {
  return listDocuments<MediaAsset>("asset").sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}
export function upsertAsset(asset: MediaAsset) {
  putDocument("asset", asset.id, asset);
  return asset;
}
export function findAsset(pathOrId: string) {
  return (
    getDocument<MediaAsset>("asset", pathOrId) ??
    readManifest().find((item) => item.path === pathOrId)
  );
}
