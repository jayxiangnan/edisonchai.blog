import "server-only";
import { z } from "zod";
import { getDocument, putDocument } from "./store";

export const profileSchema = z.object({
  name: z.string().trim().min(1).max(100),
  description: z.string().trim().min(1).max(300),
  headline: z.string().trim().min(1).max(200),
  introduction: z.array(z.string().trim().min(1).max(2000)).min(1).max(8),
  location: z.string().trim().max(100),
  email: z.email(),
  github: z.url().refine((value) => value.startsWith("https://github.com/")),
});
export type SiteProfile = z.infer<typeof profileSchema>;
export function getProfile() {
  return getDocument<SiteProfile>("settings", "profile");
}
export function saveProfile(profile: SiteProfile) {
  putDocument("settings", "profile", profileSchema.parse(profile));
}
