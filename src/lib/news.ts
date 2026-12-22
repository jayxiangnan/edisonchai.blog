import "server-only";
import type { Article } from "@/lib/content/types";
import { assertSafeSlug, decodeRouteSlug } from "@/lib/content/slug";
import { getDocument, listDocuments, putDocument, deleteDocument } from "@/lib/database/store";

export function allNews() {
  return listDocuments<Article>("news").sort((a, b) => b.date.localeCompare(a.date));
}
export function newsItems() {
  return allNews().filter((item) => !item.draft);
}
export function newsItem(slug: string) {
  const item = getDocument<Article>("news", decodeRouteSlug(slug));
  return item && !item.draft ? item : undefined;
}
export function saveNews(item: Article, isNew: boolean) {
  assertSafeSlug(item.slug);
  if (isNew && getDocument("news", item.slug)) throw new Error("SLUG_CONFLICT");
  putDocument("news", item.slug, item);
}
export function removeNews(slug: string) {
  const key = decodeRouteSlug(slug);
  assertSafeSlug(key);
  deleteDocument("news", key);
}
