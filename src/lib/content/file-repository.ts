import "server-only";
import fs from "node:fs";
import path from "node:path";
import matter from "gray-matter";
import { articleSchema, type Article, type ContentRepository } from "./types";
import { assertSafeSlug, decodeRouteSlug } from "./slug";
import { contentPath, assertWritableStorage } from "@/lib/storage-paths";
import { snapshotFile } from "@/lib/content-snapshots";

const dir = contentPath("posts");

function normalizeDates(data: Record<string, unknown>) {
  const asDate = (v: unknown) => (v instanceof Date ? v.toISOString().slice(0, 10) : v);
  return {
    ...data,
    date: asDate(data.date),
    updated: asDate(data.updated),
  };
}

function serialize(article: Article) {
  const { body, ...meta } = article;
  // gray-matter 无法序列化 undefined；剔除可选字段的空值再写入 frontmatter
  const clean = Object.fromEntries(
    Object.entries(meta).filter(([, value]) => value !== undefined)
  );
  return matter.stringify(body, clean);
}

export class FileContentRepository implements ContentRepository {
  articles(): Article[] {
    if (!fs.existsSync(dir)) return [];
    return fs
      .readdirSync(dir)
      .filter((x) => x.endsWith(".mdx"))
      .map((file) => {
        const raw = matter(fs.readFileSync(path.join(dir, file), "utf8"));
        return { ...articleSchema.parse(normalizeDates(raw.data)), body: raw.content };
      })
      .filter((x) => !x.draft)
      .sort((a, b) => b.date.localeCompare(a.date));
  }

  all(): Article[] {
    if (!fs.existsSync(dir)) return [];
    return fs
      .readdirSync(dir)
      .filter((x) => x.endsWith(".mdx"))
      .map((file) => {
        const raw = matter(fs.readFileSync(path.join(dir, file), "utf8"));
        return { ...articleSchema.parse(normalizeDates(raw.data)), body: raw.content };
      })
      .sort((a, b) => b.date.localeCompare(a.date));
  }

  article(slug: string): Article | undefined {
    return this.articles().find((x) => x.slug === slug || x.slug === decodeRouteSlug(slug));
  }

  draft(slug: string): Article | undefined {
    return this.all().find((x) => x.slug === slug || x.slug === decodeRouteSlug(slug));
  }

  async save(article: Article): Promise<void> {
    assertWritableStorage();
    // 兜底：无论调用方是谁，slug 含路径分隔符/.. 一律拒绝，防止写入内容目录之外
    assertSafeSlug(article.slug);
    fs.mkdirSync(dir, { recursive: true });
    snapshotFile(path.join(dir, `${article.slug}.mdx`), "posts");
    fs.writeFileSync(path.join(dir, `${article.slug}.mdx`), serialize(article), "utf8");
  }

  async remove(slug: string): Promise<void> {
    assertWritableStorage();
    const resolved = decodeRouteSlug(slug);
    assertSafeSlug(resolved);
    const file = path.join(dir, `${resolved}.mdx`);
    snapshotFile(file, "posts");
    if (fs.existsSync(file)) fs.unlinkSync(file);
  }

  categories(): string[] {
    return ["全部", ...Array.from(new Set(this.articles().map((x) => x.category)))];
  }
}

export const fileRepository = new FileContentRepository();
