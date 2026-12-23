import "server-only";
import type { Article } from "@/lib/content/types";
import { assertSafeSlug, decodeRouteSlug } from "@/lib/content/slug";
import { getDocument, listDocuments, putDocument, deleteDocument } from "@/lib/database/store";
import { newsCategories } from "@/lib/news-feeds";

export function allNews() {
  return listDocuments<Article>("news").sort((a, b) => b.date.localeCompare(a.date));
}
export function newsItems() {
  return allNews().filter((item) => !item.draft);
}

// Rotate recent stories across categories so a busy feed cannot dominate the front page.
export function recentNews() {
  const items = newsItems();
  const groups = newsCategories.map((category) =>
    items.filter((item) => item.category === category),
  );
  const result: Article[] = [];
  for (let index = 0; groups.some((group) => index < group.length); index++) {
    for (const group of groups) if (group[index]) result.push(group[index]);
  }
  return [
    ...result,
    ...items.filter((item) => !newsCategories.some((category) => category === item.category)),
  ];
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
