import type { MetadataRoute } from "next";
import { articles } from "@/lib/content";
import { site } from "@/lib/site";

export default function sitemap(): MetadataRoute.Sitemap {
  return ["", "/blog", "/about", "/projects"]
    .map((url) => ({ url: `${site.url}${url}`, lastModified: new Date() }))
    .concat(
      articles().map((p) => ({
        url: `${site.url}/blog/${p.slug}`,
        lastModified: new Date(p.updated || p.date),
      })),
    );
}
