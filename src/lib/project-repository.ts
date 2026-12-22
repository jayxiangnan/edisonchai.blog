import "server-only";
import type { Project } from "./projects";
import { assertSafeSlug, decodeRouteSlug } from "./content/slug";
import { getDocument, listDocuments, putDocument, deleteDocument } from "@/lib/database/store";

export const projectRepository = {
  all() {
    return listDocuments<Project>("project").sort(
      (a, b) => a.order - b.order || a.title.localeCompare(b.title),
    );
  },
  get(slug: string) {
    return getDocument<Project>("project", decodeRouteSlug(slug));
  },
  save(item: Project, isNew: boolean) {
    assertSafeSlug(item.slug);
    if (isNew && getDocument("project", item.slug)) throw new Error("SLUG_CONFLICT");
    putDocument("project", item.slug, item);
  },
  remove(slug: string) {
    const key = decodeRouteSlug(slug);
    assertSafeSlug(key);
    deleteDocument("project", key);
  },
};
