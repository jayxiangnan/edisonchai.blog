import "server-only";
import fs from "node:fs";
import path from "node:path";
import matter from "gray-matter";
import { z } from "zod";
import { assertSafeSlug, decodeRouteSlug, isValidSlug } from "@/lib/content/slug";
import { reading } from "@/lib/content";
import type { ReadingChapter, ReadingSeries, ReadingSeriesDetail } from "@/lib/reading/types";
import { contentPath, assertWritableStorage } from "@/lib/storage-paths";
import { snapshotFile } from "@/lib/content-snapshots";

const root = contentPath("series");

const storedSeriesSchema = z.object({
  title: z.string(),
  slug: z.string(),
  description: z.string(),
  cover: z.string().optional(),
  featured: z.boolean().default(false),
  order: z.number().default(99),
  createdAt: z.string(),
  updatedAt: z.string(),
});

function seriesDir(slug: string): string {
  return path.join(root, slug);
}

function metaPath(slug: string): string {
  return path.join(seriesDir(slug), "series.json");
}

function chaptersDir(slug: string): string {
  return path.join(seriesDir(slug), "chapters");
}

function normalizeDate(value: unknown, fallback: string): string {
  if (value instanceof Date) return value.toISOString().slice(0, 10);
  return typeof value === "string" && value.trim() ? value.slice(0, 10) : fallback;
}

function serializeChapter(chapter: ReadingChapter): string {
  const { body, ...meta } = chapter;
  const clean = Object.fromEntries(Object.entries(meta).filter(([, value]) => value !== undefined));
  return matter.stringify(body, clean);
}

function readChapterFile(file: string, index: number): ReadingChapter | undefined {
  try {
    const raw = matter(fs.readFileSync(file, "utf8"));
    const fallbackTitle = path.basename(file).replace(/\.(md|markdown)$/i, "");
    const title =
      typeof raw.data.title === "string" && raw.data.title.trim() ? raw.data.title : fallbackTitle;
    const slug = typeof raw.data.slug === "string" && raw.data.slug.trim() ? raw.data.slug : title;
    const today = new Date().toISOString().slice(0, 10);
    return {
      title,
      slug,
      summary: typeof raw.data.summary === "string" ? raw.data.summary : "",
      body: raw.content.trim(),
      order: typeof raw.data.order === "number" ? raw.data.order : index + 1,
      draft: raw.data.draft === true || raw.data.draft === "true" || raw.data.status === "draft",
      updated: normalizeDate(raw.data.updated ?? raw.data.date, today),
      readingTime: reading(raw.content),
    };
  } catch {
    return undefined;
  }
}

function readMeta(slug: string): ReadingSeries | undefined {
  const file = metaPath(slug);
  if (!fs.existsSync(file)) return undefined;
  try {
    const parsed = storedSeriesSchema.safeParse(JSON.parse(fs.readFileSync(file, "utf8")));
    return parsed.success ? parsed.data : undefined;
  } catch {
    return undefined;
  }
}

function readChapters(slug: string): ReadingChapter[] {
  const dir = chaptersDir(slug);
  if (!fs.existsSync(dir)) return [];
  return fs
    .readdirSync(dir)
    .filter((file) => /\.(md|markdown)$/i.test(file))
    .sort((a, b) => a.localeCompare(b, "zh-CN", { numeric: true }))
    .map((file, index) => readChapterFile(path.join(dir, file), index))
    .filter((item): item is ReadingChapter => Boolean(item))
    .sort((a, b) => a.order - b.order || a.title.localeCompare(b.title, "zh-CN"));
}

function writeMeta(series: ReadingSeries): void {
  assertWritableStorage();
  assertSafeSlug(series.slug);
  if (!isValidSlug(series.slug)) throw new Error("INVALID_SLUG");
  fs.mkdirSync(path.dirname(metaPath(series.slug)), { recursive: true });
  snapshotFile(metaPath(series.slug), "series");
  fs.writeFileSync(metaPath(series.slug), `${JSON.stringify(series, null, 2)}\n`, "utf8");
}

export const readingRepository = {
  all(): ReadingSeriesDetail[] {
    if (!fs.existsSync(root)) return [];
    return fs
      .readdirSync(root, { withFileTypes: true })
      .filter((entry) => entry.isDirectory())
      .map((entry) => readMeta(entry.name))
      .filter((item): item is ReadingSeries => Boolean(item))
      .map((series) => ({ ...series, chapters: readChapters(series.slug) }))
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
    const resolved = decodeRouteSlug(slug);
    const series = readMeta(slug) ?? readMeta(resolved);
    return series ? { ...series, chapters: readChapters(series.slug) } : undefined;
  },

  saveSeries(series: ReadingSeries, isNew: boolean): void {
    const resolved = decodeRouteSlug(series.slug);
    if (isNew && readMeta(resolved)) throw new Error("SLUG_CONFLICT");
    writeMeta(series);
  },

  removeSeries(slug: string): void {
    assertWritableStorage();
    const resolved = decodeRouteSlug(slug);
    assertSafeSlug(resolved);
    snapshotFile(metaPath(resolved), "series");
    const dir = chaptersDir(resolved);
    if (fs.existsSync(dir))
      for (const file of fs.readdirSync(dir))
        snapshotFile(path.join(dir, file), `chapters-${resolved}`);
    fs.rmSync(seriesDir(resolved), { recursive: true, force: true });
  },

  chapter(seriesSlug: string, chapterSlug: string): ReadingChapter | undefined {
    const series = this.get(seriesSlug);
    if (!series) return undefined;
    const resolved = decodeRouteSlug(chapterSlug);
    return series.chapters.find((item) => item.slug === chapterSlug || item.slug === resolved);
  },

  saveChapter(seriesSlug: string, chapter: ReadingChapter, isNew: boolean): void {
    assertWritableStorage();
    const resolvedSeries = decodeRouteSlug(seriesSlug);
    if (!readMeta(resolvedSeries)) throw new Error("SERIES_NOT_FOUND");
    assertSafeSlug(chapter.slug);
    if (!isValidSlug(chapter.slug)) throw new Error("INVALID_SLUG");
    if (isNew && this.chapter(resolvedSeries, chapter.slug)) throw new Error("SLUG_CONFLICT");

    fs.mkdirSync(chaptersDir(resolvedSeries), { recursive: true });
    const file = path.join(chaptersDir(resolvedSeries), `${chapter.slug}.md`);
    snapshotFile(file, `chapters-${resolvedSeries}`);
    fs.writeFileSync(file, serializeChapter(chapter), "utf8");
  },

  saveChapters(seriesSlug: string, chapters: ReadingChapter[]): void {
    assertWritableStorage();
    const resolvedSeries = decodeRouteSlug(seriesSlug);
    if (!readMeta(resolvedSeries)) throw new Error("SERIES_NOT_FOUND");
    fs.mkdirSync(chaptersDir(resolvedSeries), { recursive: true });
    const slugs = new Set<string>();
    // 先完整预检，避免批量导入中途冲突导致只写入一部分章节。
    for (const chapter of chapters) {
      assertSafeSlug(chapter.slug);
      if (!isValidSlug(chapter.slug)) throw new Error("INVALID_SLUG");
      if (slugs.has(chapter.slug)) throw new Error("SLUG_CONFLICT");
      if (this.chapter(resolvedSeries, chapter.slug)) throw new Error("SLUG_CONFLICT");
      slugs.add(chapter.slug);
    }
    for (const chapter of chapters) {
      fs.writeFileSync(
        path.join(chaptersDir(resolvedSeries), `${chapter.slug}.md`),
        serializeChapter(chapter),
        "utf8",
      );
    }
  },

  removeChapter(seriesSlug: string, chapterSlug: string): void {
    assertWritableStorage();
    const resolvedSeries = decodeRouteSlug(seriesSlug);
    const resolvedChapter = decodeRouteSlug(chapterSlug);
    assertSafeSlug(resolvedChapter);
    const chapter = this.chapter(resolvedSeries, resolvedChapter);
    if (!chapter) return;
    const file = path.join(chaptersDir(resolvedSeries), `${chapter.slug}.md`);
    if (fs.existsSync(file)) {
      snapshotFile(file, `chapters-${resolvedSeries}`);
      fs.unlinkSync(file);
    }
  },
};
