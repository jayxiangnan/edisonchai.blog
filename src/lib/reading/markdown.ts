import matter from "gray-matter";
import { normalizeSlug } from "@/lib/content/slug";
import type { ParsedMarkdown } from "./types";

function asString(value: unknown, fallback = ""): string {
  return typeof value === "string" || typeof value === "number" ? String(value).trim() : fallback;
}

function asOrder(value: unknown, fallback: number): number {
  const parsed = typeof value === "number" ? value : Number.parseInt(asString(value), 10);
  return Number.isFinite(parsed) && parsed >= 0 ? parsed : fallback;
}

function titleFromFilename(filename: string): string {
  return filename
    .replace(/\.(md|markdown)$/i, "")
    .replace(/^\s*\d+\s*[-_.、]?\s*/, "")
    .replace(/[-_]+/g, " ")
    .trim();
}

/**
 * 识别 .md / .markdown 文件：解析 YAML frontmatter，并兼容用文件名编号排序的系列文章。
 * 支持的字段：title / slug / summary / order / draft / date / updated。
 */
export function parseMarkdownFile(filename: string, raw: string, fallbackOrder = 1): ParsedMarkdown {
  const parsed = matter(raw);
  const title = asString(parsed.data.title, titleFromFilename(filename) || "未命名章节");
  const slug = normalizeSlug(asString(parsed.data.slug, title));
  const filenameOrder = /^\s*(\d+)/.exec(filename)?.[1];
  const summary = asString(parsed.data.summary ?? parsed.data.description);
  const draftValue = parsed.data.draft;
  const draft = draftValue === true || draftValue === "true" || parsed.data.status === "draft";
  const order = asOrder(parsed.data.order, filenameOrder ? Number(filenameOrder) : fallbackOrder);

  return {
    filename,
    title,
    slug,
    summary,
    order,
    draft,
    body: parsed.content.trim(),
  };
}
