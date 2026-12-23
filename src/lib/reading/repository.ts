import "server-only";
import { assertSafeSlug, decodeRouteSlug } from "@/lib/content/slug";
import {
  getDocument,
  listDocuments,
  putDocument,
  deleteDocument,
  transaction,
} from "@/lib/database/store";
import type { ReadingChapter, ReadingSeries, ReadingSeriesDetail } from "./types";
import { readingMinutes } from "@/lib/reading-time";

function chapters(slug: string) {
  return listDocuments<ReadingChapter>("chapter", slug)
    .map((chapter) => ({
      ...chapter,
      readingTime: readingMinutes(chapter.body),
    }))
    .sort((a, b) => a.order - b.order || a.title.localeCompare(b.title, "zh-CN"));
}

export const readingRepository = {
  all(): ReadingSeriesDetail[] {
    return listDocuments<ReadingSeries>("series")
      .map((series) => ({ ...series, chapters: chapters(series.slug) }))
      .sort((a, b) => a.order - b.order || a.title.localeCompare(b.title, "zh-CN"));
  },
  published(): ReadingSeriesDetail[] {
    return this.all()
      .map((series) => ({
        ...series,
        chapters: series.chapters.filter((chapter) => !chapter.draft),
      }))
      .filter((series) => series.chapters.length > 0);
  },
  get(slug: string): ReadingSeriesDetail | undefined {
    const key = decodeRouteSlug(slug);
    const series = getDocument<ReadingSeries>("series", key);
    return series ? { ...series, chapters: chapters(key) } : undefined;
  },
  saveSeries(series: ReadingSeries, isNew: boolean) {
    assertSafeSlug(series.slug);
    if (isNew && this.get(series.slug)) throw new Error("SLUG_CONFLICT");
    putDocument("series", series.slug, series);
  },
  removeSeries(slug: string) {
    const key = decodeRouteSlug(slug);
    assertSafeSlug(key);
    transaction(() => {
      for (const chapter of chapters(key)) deleteDocument("chapter", chapter.slug, key);
      deleteDocument("series", key);
    });
  },
  chapter(seriesSlug: string, chapterSlug: string) {
    const key = decodeRouteSlug(seriesSlug);
    if (!this.get(key)) return undefined;
    return getDocument<ReadingChapter>("chapter", decodeRouteSlug(chapterSlug), key);
  },
  saveChapter(seriesSlug: string, chapter: ReadingChapter, isNew: boolean) {
    const key = decodeRouteSlug(seriesSlug);
    assertSafeSlug(chapter.slug);
    if (!this.get(key)) throw new Error("SERIES_NOT_FOUND");
    if (isNew && this.chapter(key, chapter.slug)) throw new Error("SLUG_CONFLICT");
    putDocument("chapter", chapter.slug, chapter, key);
  },
  saveChapters(seriesSlug: string, items: ReadingChapter[]) {
    const key = decodeRouteSlug(seriesSlug);
    transaction(() => {
      if (!this.get(key)) throw new Error("SERIES_NOT_FOUND");
      const seen = new Set<string>();
      for (const chapter of items) {
        assertSafeSlug(chapter.slug);
        if (seen.has(chapter.slug) || this.chapter(key, chapter.slug))
          throw new Error("SLUG_CONFLICT");
        seen.add(chapter.slug);
      }
      for (const chapter of items) putDocument("chapter", chapter.slug, chapter, key);
    });
  },
  removeChapter(seriesSlug: string, chapterSlug: string) {
    const key = decodeRouteSlug(seriesSlug);
    const chapter = decodeRouteSlug(chapterSlug);
    assertSafeSlug(key);
    assertSafeSlug(chapter);
    deleteDocument("chapter", chapter, key);
  },
};
