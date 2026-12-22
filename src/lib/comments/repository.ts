import "server-only";
import crypto from "node:crypto";
import {
  allDocuments,
  listDocuments,
  putDocument,
  deleteDocument,
  transaction,
} from "@/lib/database/store";
import { article } from "@/lib/content";
import { newsItem } from "@/lib/news";
import { readingRepository } from "@/lib/reading/repository";
import { projectRepository } from "@/lib/project-repository";
import type { CommentInput, CommentRecord, CommentTargetType, CommentView } from "./types";

function cleanText(value: string) {
  return value.replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/g, "").trim();
}
function parentKey(type: CommentTargetType, slug: string) {
  return `${type}:${slug}`;
}
function readList(type: CommentTargetType, slug: string) {
  return listDocuments<CommentRecord>("comment", parentKey(type, slug));
}

export function targetExists(type: CommentTargetType, slug: string): boolean {
  try {
    switch (type) {
      case "post":
        return Boolean(article(slug));
      case "news":
        return Boolean(newsItem(slug));
      case "reading": {
        const [series, chapter] = slug.split("/");
        return Boolean(series && chapter && readingRepository.chapter(series, chapter));
      }
      case "project":
        return Boolean(projectRepository.get(slug));
    }
  } catch {
    return false;
  }
}

export function targetTitle(type: CommentTargetType, slug: string): string {
  try {
    switch (type) {
      case "post":
        return article(slug)?.title ?? slug;
      case "news":
        return newsItem(slug)?.title ?? slug;
      case "reading": {
        const [series, chapter] = slug.split("/");
        const item = series && chapter ? readingRepository.chapter(series, chapter) : undefined;
        const meta = series ? readingRepository.get(series) : undefined;
        return item ? `${meta?.title ?? series} · ${item.title}` : slug;
      }
      case "project":
        return projectRepository.get(slug)?.title ?? slug;
    }
  } catch {
    return slug;
  }
}

export function visibleComments(type: CommentTargetType, slug: string): CommentView[] {
  const visible = readList(type, slug).filter((item) => item.status === "visible");
  const roots = visible
    .filter((item) => !item.parentId)
    .map((item) => ({ ...item, replies: [] as CommentView[] }));
  for (const item of visible) {
    if (item.parentId)
      roots.find((root) => root.id === item.parentId)?.replies.push({ ...item, replies: [] });
  }
  for (const root of roots) root.replies.sort((a, b) => a.createdAt.localeCompare(b.createdAt));
  return roots.sort((a, b) => a.createdAt.localeCompare(b.createdAt));
}
export function allComments() {
  return allDocuments<CommentRecord>("comment").sort((a, b) =>
    b.createdAt.localeCompare(a.createdAt),
  );
}
export function addComment(input: CommentInput, options: { isAdmin: boolean }): CommentRecord {
  return transaction(() => {
    const items = readList(input.targetType, input.targetSlug);
    const author = cleanText(input.author).slice(0, 24);
    const body = cleanText(input.body).slice(0, 1000);
    if (!author || !body) throw new Error("INVALID_CONTENT");
    let parentId: string | null = null;
    let replyTo: string | undefined;
    if (input.parentId) {
      const parent = items.find((item) => item.id === input.parentId && item.status === "visible");
      if (!parent) throw new Error("PARENT_NOT_FOUND");
      parentId = parent.parentId ?? parent.id;
      replyTo = parent.author;
    }
    const record: CommentRecord = {
      id: crypto.randomUUID(),
      targetType: input.targetType,
      targetSlug: input.targetSlug,
      parentId,
      ...(replyTo && replyTo !== author ? { replyTo } : {}),
      author,
      body,
      createdAt: new Date().toISOString(),
      status: "visible",
      isAdmin: options.isAdmin,
    };
    putDocument("comment", record.id, record, parentKey(input.targetType, input.targetSlug));
    return record;
  });
}
export function setCommentStatus(id: string, status: "visible" | "hidden") {
  return transaction(() => {
    const item = allComments().find((comment) => comment.id === id);
    if (!item) return false;
    putDocument("comment", id, { ...item, status }, parentKey(item.targetType, item.targetSlug));
    return true;
  });
}
export function removeComment(id: string) {
  return transaction(() => {
    const item = allComments().find((comment) => comment.id === id);
    if (!item) return false;
    const parent = parentKey(item.targetType, item.targetSlug);
    for (const comment of readList(item.targetType, item.targetSlug)) {
      if (comment.id === id || comment.parentId === id)
        deleteDocument("comment", comment.id, parent);
    }
    return true;
  });
}
