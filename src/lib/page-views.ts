import "server-only";
import { database } from "@/lib/database/store";

export const viewKinds = ["blog", "projects", "news", "reading"] as const;
export type ViewKind = (typeof viewKinds)[number];

export function totalViews(kind: ViewKind): number {
  const row = database()
    .prepare("SELECT COALESCE(SUM(views), 0) AS total FROM page_views WHERE kind=?")
    .get(kind);
  return Number(row?.total ?? 0);
}

export function viewCounts(kind: ViewKind): Record<string, number> {
  return Object.fromEntries(
    database()
      .prepare("SELECT key, views FROM page_views WHERE kind=?")
      .all(kind)
      .map((row) => [String(row.key), Number(row.views)]),
  );
}

export function recordView(kind: ViewKind, key: string) {
  const row = database()
    .prepare(
      "INSERT INTO page_views(kind,key,views) VALUES(?,?,1) ON CONFLICT(kind,key) DO UPDATE SET views=views+1 RETURNING views",
    )
    .get(kind, key);
  return Number(row?.views ?? 0);
}

export function publishedViewTarget(kind: ViewKind, key: string): boolean {
  // Resolve through the same public repositories as the detail pages.
  if (kind === "blog") return Boolean(articlesForViews().find((item) => item.slug === key));
  if (kind === "projects") return Boolean(projectRepository.get(key));
  if (kind === "news") return newsItems().some((item) => item.slug === key);
  return readingRepository.published().some((item) => item.slug === key);
}

import { articles as articlesForViews } from "@/lib/content";
import { projectRepository } from "@/lib/project-repository";
import { newsItems } from "@/lib/news";
import { readingRepository } from "@/lib/reading/repository";
