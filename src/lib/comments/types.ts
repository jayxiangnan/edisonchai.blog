import { z } from "zod";

export const commentTargetTypes = ["post", "news", "reading", "project"] as const;
export type CommentTargetType = (typeof commentTargetTypes)[number];

export const TARGET_LABELS: Record<CommentTargetType, string> = {
  post: "文章",
  news: "资讯",
  reading: "阅读",
  project: "项目",
};

export const TARGET_PREFIXES: Record<CommentTargetType, string> = {
  post: "/blog/",
  news: "/news/",
  reading: "/reading/",
  project: "/projects/",
};

export interface CommentRecord {
  id: string;
  targetType: CommentTargetType;
  targetSlug: string;
  parentId: string | null;
  replyTo?: string;
  author: string;
  body: string;
  createdAt: string;
  status: "visible" | "hidden";
  isAdmin: boolean;
}

export interface CommentView {
  id: string;
  parentId: string | null;
  replyTo?: string;
  author: string;
  body: string;
  createdAt: string;
  isAdmin: boolean;
  replies: CommentView[];
}

export const commentInputSchema = z.object({
  targetType: z.enum(commentTargetTypes),
  targetSlug: z.string().min(1).max(300),
  parentId: z.string().max(64).nullable().optional(),
  author: z.string().trim().min(1, "请填写昵称").max(24, "昵称最多 24 个字符"),
  body: z.string().trim().min(1, "评论内容不能为空").max(1000, "评论最多 1000 个字符"),
  website: z.string().max(200).optional(),
});

export type CommentInput = z.infer<typeof commentInputSchema>;

/** 目标标识规范化：阅读章节为「系列/章节」，其余为单个 slug。 */
export function normalizeTargetSlug(targetType: CommentTargetType, raw: string): string {
  const trimmed = raw.trim();
  if (targetType === "reading") {
    const parts = trimmed.split("/").map((part) => {
      try {
        return decodeURIComponent(part);
      } catch {
        return part;
      }
    }).map((part) => part.trim()).filter(Boolean);
    return parts.slice(0, 2).join("/");
  }
  try {
    return decodeURIComponent(trimmed).trim();
  } catch {
    return trimmed;
  }
}

/** 生成公开页面的目标链接；阅读章节需要分别编码系列与章节。 */
export function targetHref(targetType: CommentTargetType, targetSlug: string): string {
  if (targetType === "reading") {
    const [series, chapter] = targetSlug.split("/");
    return `/reading${series ? `/${encodeURIComponent(series)}` : ""}${chapter ? `/${encodeURIComponent(chapter)}` : ""}`;
  }
  return `${TARGET_PREFIXES[targetType]}${encodeURIComponent(targetSlug)}`;
}
