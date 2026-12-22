import { z } from "zod";

export type ReadingSeries = {
  title: string;
  slug: string;
  description: string;
  cover?: string;
  featured: boolean;
  order: number;
  createdAt: string;
  updatedAt: string;
};

export type ReadingChapter = {
  title: string;
  slug: string;
  summary: string;
  body: string;
  order: number;
  draft: boolean;
  updated: string;
  readingTime: number;
};

export type ReadingSeriesDetail = ReadingSeries & {
  chapters: ReadingChapter[];
};

export const seriesInputSchema = z.object({
  title: z.string().trim().min(1, "系列标题必填").max(100),
  slug: z.string().trim().min(1, "slug 必填").max(120),
  description: z.string().trim().min(1, "系列简介必填").max(600),
  cover: z.string().trim().max(500).optional().transform((value) => (value ? value : undefined)),
  featured: z.boolean().default(false),
  order: z.number().int().min(0).max(999).default(99),
});

export const chapterInputSchema = z.object({
  title: z.string().trim().min(1, "章节标题必填").max(120),
  slug: z.string().trim().min(1, "slug 必填").max(120),
  summary: z.string().trim().max(600).optional().default(""),
  body: z.string().min(1, "章节正文不能为空").max(300000),
  order: z.number().int().min(0).max(999).default(99),
  draft: z.boolean().default(false),
});

export type SeriesInput = z.infer<typeof seriesInputSchema>;
export type ChapterInput = z.infer<typeof chapterInputSchema>;

export type ParsedMarkdown = {
  filename: string;
  title: string;
  slug: string;
  summary: string;
  order: number;
  draft: boolean;
  body: string;
};
