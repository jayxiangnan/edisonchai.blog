import { discoverableMemes, memePath } from "@/lib/memes/discovery";
export const dynamic = "force-dynamic";
import type { MetadataRoute } from "next";
import { articles } from "@/lib/content";
import { readingRepository } from "@/lib/reading/repository";
import { newsItems } from "@/lib/news";
import { publicProjects } from "@/lib/project-catalog";
import { siteUrl } from "@/lib/seo";

function date(value?: string) {
  if (!value) return undefined;
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? undefined : d;
}
export default function sitemap(): MetadataRoute.Sitemap {
  const reading = readingRepository.published();
  const entries: MetadataRoute.Sitemap = [
    ...["/", "/blog", "/about", "/projects", "/news", "/reading"].map(path => ({ url: siteUrl(path) })),
    ...discoverableMemes().map(item => ({ url: siteUrl(memePath(item.id)) })),
    ...publicProjects().map(project => ({ url: siteUrl(project.href) })),
    ...articles().map(post => ({ url: siteUrl(`/blog/${encodeURIComponent(post.slug)}`), lastModified: date(post.updated || post.date) })),
    ...newsItems().map(item => ({ url: siteUrl(`/news/${encodeURIComponent(item.slug)}`), lastModified: date(item.updated || item.date) })),
    ...reading.map(series => ({ url: siteUrl(`/reading/${encodeURIComponent(series.slug)}`), lastModified: date(series.updatedAt) })),
    ...reading.flatMap(series => series.chapters.filter(chapter => !chapter.draft).map(chapter => ({
      url: siteUrl(`/reading/${encodeURIComponent(series.slug)}/${encodeURIComponent(chapter.slug)}`), lastModified: date(chapter.updated),
    }))),
  ];
  return [...new Map(entries.map(entry => [entry.url, entry])).values()];
}
