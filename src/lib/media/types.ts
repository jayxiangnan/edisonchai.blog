import { z } from "zod";

export const mediaAssetSchema = z.object({
  id: z.string().min(1),
  path: z.string().min(1),
  type: z.enum(["image", "audio", "video"]),
  mime: z.string().min(1),
  size: z.number().int().nonnegative(),
  alt: z.string().default(""),
  width: z.number().int().positive().optional(),
  height: z.number().int().positive().optional(),
  duration: z.number().nonnegative().optional(),
  createdAt: z.string().min(1),
});

export type MediaAsset = z.infer<typeof mediaAssetSchema>;

export type UploadTicket = {
  uploadUrl: string;
  publicPath: string;
  method: "PUT";
  headers: Record<string, string>;
  expiresAt: string;
};

export interface StorageProvider {
  signUpload(input: { name: string; mime: string; size: number }): Promise<UploadTicket>;
  remove(path: string): Promise<void>;
  url(path: string): string;
}

export const MEDIA_LIMITS = {
  image: {
    max: 10 * 1024 * 1024,
    mime: ["image/jpeg", "image/png", "image/webp", "image/avif", "image/gif"],
  },
  audio: {
    max: 50 * 1024 * 1024,
    mime: ["audio/mpeg", "audio/mp4", "audio/webm", "audio/wav", "audio/ogg"],
  },
  video: { max: 200 * 1024 * 1024, mime: ["video/mp4", "video/webm", "application/x-mpegURL"] },
} as const;

export type MediaType = keyof typeof MEDIA_LIMITS;

export function detectType(mime: string): MediaType | null {
  for (const type of Object.keys(MEDIA_LIMITS) as MediaType[]) {
    if ((MEDIA_LIMITS[type].mime as readonly string[]).includes(mime)) return type;
  }
  return null;
}
