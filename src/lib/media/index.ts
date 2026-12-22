import "server-only";
import { localProvider } from "./local-provider";

export const storage = localProvider;
export { readManifest, writeManifest, upsertAsset, findAsset } from "./manifest";
export { validateMediaReferences } from "./references";
export { MEDIA_LIMITS, detectType } from "./types";
export type { MediaAsset, UploadTicket } from "./types";
