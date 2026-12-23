import { z } from "zod";
import { isValidSlug } from "./slug";

export const mediaRefSchema = z.object({
  src: z.string().min(1),
  type: z.enum(["image", "audio", "video"]),
  alt: z.string().default(""),
  duration: z.number().int().nonnegative().optional(),
  poster: z.string().optional(),
  caption: z.string().optional(),
});

export const articleSchema = z.object({
  title: z.string().min(1),
  slug: z.string().min(1),
  description: z.string().min(1),
  date: z.string().min(1),
  updated: z.string().optional(),
  category: z.string().min(1),
  tags: z.array(z.string()),
  featured: z.boolean().default(false),
  draft: z.boolean().default(false),
  readingTime: z.number().int().positive(),
  cover: z.string().optional(),
  coverAlt: z.string().optional(),
  media: z.array(mediaRefSchema).default([]),
  scheduledAt: z.string().optional(),
  sourceUrl: z.string().url().optional(),
  sourceName: z.string().optional(),
  originalLanguage: z.enum(["en", "zh"]).optional(),
  originalTitle: z.string().optional(),
  contentScope: z.enum(["full", "excerpt"]).optional(),
  translatedBody: z.string().optional(),
  translationPairs: z.array(z.object({ original: z.string(), translated: z.string() })).optional(),
});

/** 日期必须是真实存在的 YYYY-MM-DD。 */
const isoDate = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, "日期格式应为 YYYY-MM-DD")
  .refine((v) => {
    const d = new Date(`${v}T00:00:00Z`);
    return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === v;
  }, "日期无效");

/**
 * 写操作（后台创建/编辑）专用 schema，比读取用的 articleSchema 更严格：
 * - slug 必须是安全格式（防路径穿越）
 * - 日期必须是合法 YYYY-MM-DD
 * - 正文必填
 * - body 是文章 markdown 内容，不在 frontmatter 中
 */
export const articleInputSchema = articleSchema.extend({
  slug: z.string().refine(isValidSlug, "slug 含非法字符（不接受 / \\ .. 或控制字符）"),
  date: isoDate,
  updated: isoDate.optional(),
  scheduledAt: isoDate.optional(),
  // 分类：允许中英文/数字/空格，禁止尖括号等注入字符，限制长度
  category: z
    .string()
    .min(1)
    .max(30)
    .regex(/^[^\u0000-\u001f<>\\/]+$/, "分类含非法字符"),
  body: z.string().min(1, "正文不能为空"),
});

export type Article = z.infer<typeof articleSchema> & { body: string };
export type ArticleMeta = z.infer<typeof articleSchema>;
export type MediaRef = z.infer<typeof mediaRefSchema>;

export interface ContentRepository {
  articles(): Article[];
  article(slug: string): Article | undefined;
  save(article: Article): Promise<void>;
  remove(slug: string): Promise<void>;
  categories(): string[];
}
