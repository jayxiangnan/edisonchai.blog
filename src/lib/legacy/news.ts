import "server-only";
import fs from "node:fs";
import path from "node:path";
import matter from "gray-matter";
import { articleSchema, type Article } from "@/lib/content/types";
import { isValidSlug, decodeRouteSlug } from "@/lib/content/slug";
import { contentPath, assertWritableStorage } from "@/lib/storage-paths";
import { assertSafeSlug } from "@/lib/content/slug";
import { snapshotFile } from "@/lib/content-snapshots";

const directory = contentPath("news");

export function allNews(): Article[] {
  if (!fs.existsSync(directory)) return [];
  return fs
    .readdirSync(directory)
    .filter((file) => file.endsWith(".mdx"))
    .map((file) => {
      const { data, content } = matter(fs.readFileSync(path.join(directory, file), "utf8"));
      if (data.date instanceof Date) data.date = data.date.toISOString().slice(0, 10);
      const meta = articleSchema.parse(data);
      if (!isValidSlug(meta.slug)) throw new Error(`资讯 slug 无效：${file}`);
      return { ...meta, body: content };
    })
    .sort((a, b) => b.date.localeCompare(a.date));
}

export function newsItems() {
  return allNews().filter((item) => !item.draft);
}

export function newsItem(slug: string) {
  return newsItems().find((item) => item.slug === slug || item.slug === decodeRouteSlug(slug));
}

export function saveNews(item: Article, isNew: boolean) {
  assertWritableStorage();
  assertSafeSlug(item.slug);
  const file = path.join(directory, `${item.slug}.mdx`);
  if (isNew && fs.existsSync(file)) throw new Error("SLUG_CONFLICT");
  fs.mkdirSync(directory, { recursive: true });
  snapshotFile(file, "news");
  const { body, ...meta } = item;
  fs.writeFileSync(file, matter.stringify(body, meta), "utf8");
}

export function removeNews(slug: string) {
  assertWritableStorage();
  const resolved = decodeRouteSlug(slug);
  assertSafeSlug(resolved);
  const file = path.join(directory, `${resolved}.mdx`);
  snapshotFile(file, "news");
  if (fs.existsSync(file)) fs.unlinkSync(file);
}
