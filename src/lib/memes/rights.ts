import { z } from "zod";

export const memeRightsSchema = z.object({
  title: z.string().trim().min(1).max(80),
  tags: z.array(z.string().trim().min(1).max(30)).max(20),
  category: z.enum(["影视", "动物", "情绪", "日常", "原创"]),
  author: z.string().trim().min(1).max(100),
  source: z.string().trim().min(1).max(500),
  evidence: z.string().trim().min(1).max(1000),
  display: z.boolean(),
  edit: z.boolean(),
  download: z.boolean(),
  expiresAt: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  mediaKey: z.string().regex(/^[a-zA-Z0-9_-]{1,180}\.(png|jpg|webp|gif)$/),
});

export type MemeRights = z.infer<typeof memeRightsSchema>;
export type ManagedMeme = MemeRights & { id: string; status: "draft" | "published" | "withdrawn"; createdAt: string };

export function canPublish(item: MemeRights, today = new Date().toISOString().slice(0, 10)) {
  return item.display && (!item.expiresAt || item.expiresAt >= today);
}
