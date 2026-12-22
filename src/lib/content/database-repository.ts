import "server-only";
import { getDocument, listDocuments, putDocument, deleteDocument } from "@/lib/database/store";
import { assertSafeSlug, decodeRouteSlug } from "./slug";
import type { Article, ContentRepository } from "./types";

class DatabaseContentRepository implements ContentRepository {
  all() {
    return listDocuments<Article>("post").sort((a, b) => b.date.localeCompare(a.date));
  }
  articles() {
    return this.all().filter((item) => !item.draft);
  }
  draft(slug: string) {
    return getDocument<Article>("post", decodeRouteSlug(slug));
  }
  article(slug: string) {
    const item = this.draft(slug);
    return item && !item.draft ? item : undefined;
  }
  categories() {
    return ["全部", ...new Set(this.articles().map((item) => item.category))];
  }
  async save(item: Article) {
    assertSafeSlug(item.slug);
    putDocument("post", item.slug, item);
  }
  async remove(slug: string) {
    const key = decodeRouteSlug(slug);
    assertSafeSlug(key);
    deleteDocument("post", key);
  }
}
export const databaseContentRepository = new DatabaseContentRepository();
