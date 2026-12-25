import "server-only";
import { z } from "zod";
import { deleteDocument, getDocument, listDocuments, putDocument } from "@/lib/database/store";

export const lifeTrackSchema = z.object({
  id: z.string().trim().min(1).max(120),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  title: z.string().trim().min(1).max(120),
  place: z.string().trim().max(120),
  province: z.string().trim().max(40).optional(),
  city: z.string().trim().max(40).optional(),
  district: z.string().trim().max(40).optional(),
  latitude: z.number().min(-90).max(90).nullable().optional(),
  longitude: z.number().min(-180).max(180).nullable().optional(),
  category: z.enum(["生活", "旅行", "工作", "学习", "纪念"]),
  summary: z.string().trim().min(1).max(500),
  detail: z.string().trim().max(5000),
  published: z.boolean(),
});
export type LifeTrack = z.infer<typeof lifeTrackSchema>;

export const lifeTrackRepository = {
  all() {
    return listDocuments<LifeTrack>("life-track").sort((a, b) => b.date.localeCompare(a.date));
  },
  published() {
    return this.all().filter((entry) => entry.published);
  },
  get(id: string) {
    return getDocument<LifeTrack>("life-track", id);
  },
  save(entry: LifeTrack) {
    putDocument("life-track", entry.id, lifeTrackSchema.parse(entry));
  },
  remove(id: string) {
    deleteDocument("life-track", id);
  },
};
