export const dynamic = "force-dynamic";

import type { MetadataRoute } from "next";
import { articles } from "@/lib/content";
import { readingRepository } from "@/lib/reading/repository";
import { site } from "@/lib/site";

export default function sitemap(): MetadataRoute.Sitemap {
  const reading = readingRepository.published();
  const readingEntries: MetadataRoute.Sitemap = [
    { url: `${site.url}/reading`, lastModified: new Date() },
    ...reading.map((series) => ({
      url: `${site.url}/reading/${encodeURIComponent(series.slug)}`,
      lastModified: new Date(series.updatedAt),
    })),
    ...reading.flatMap((series) =>
      series.chapters.map((chapter) => ({
        url: `${site.url}/reading/${encodeURIComponent(series.slug)}/${encodeURIComponent(chapter.slug)}`,
        lastModified: new Date(chapter.updated),
      })),
    ),
  ];

  return [
    ...["", "/blog", "/about", "/projects"].map((url) => ({ url: `${site.url}${url}`, lastModified: new Date() })),
    ...articles().map((post) => ({
      url: `${site.url}/blog/${post.slug}`,
      lastModified: new Date(post.updated || post.date),
    })),
    ...readingEntries,
  ];
}
