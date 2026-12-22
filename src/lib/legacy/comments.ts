import "server-only";
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { contentPath, assertWritableStorage } from "@/lib/storage-paths";
import { snapshotFile } from "@/lib/content-snapshots";
import { article } from "@/lib/content";
import { newsItem } from "@/lib/news";
import { readingRepository } from "@/lib/reading/repository";
import { projectRepository } from "@/lib/project-repository";
import type {
  CommentInput,
  CommentRecord,
  CommentTargetType,
  CommentView,
} from "@/lib/comments/types";

const root = contentPath("comments");

function fileFor(type: CommentTargetType, slug: string): string {
  const hash = crypto.createHash("sha256").update(`${type}:${slug}`).digest("hex").slice(0, 24);
  return path.join(root, `${hash}.json`);
}

function cleanText(value: string): string {
  // 剔除控制字符，保留换行与制表符，避免终端/日志注入与隐形字符
  return value.replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/g, "").trim();
}

function readList(file: string): CommentRecord[] {
  if (!fs.existsSync(file)) return [];
  try {
    const parsed = JSON.parse(fs.readFileSync(file, "utf8"));
    return Array.isArray(parsed) ? (parsed as CommentRecord[]) : [];
  } catch {
    return [];
  }
}

function writeList(file: string, items: CommentRecord[]): void {
  assertWritableStorage();
  snapshotFile(file, "comments");
  fs.mkdirSync(path.dirname(file), { recursive: true });
  const temp = `${file}.${process.pid}.${crypto.randomBytes(4).toString("hex")}.tmp`;
  fs.writeFileSync(temp, `${JSON.stringify(items, null, 2)}\n`, "utf8");
  fs.renameSync(temp, file);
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
  const visible = readList(fileFor(type, slug)).filter((item) => item.status === "visible");
  const byId = new Map(visible.map((item) => [item.id, item]));
  const roots: CommentView[] = [];
  const replies = new Map<string, CommentView[]>();

  for (const item of visible) {
    const parent = item.parentId ? byId.get(item.parentId) : undefined;
    const key = parent ? (parent.parentId ?? parent.id) : null;
    if (key) {
      const list = replies.get(key) ?? [];
      list.push({ ...item, replies: [] });
      replies.set(key, list);
    } else {
      roots.push({ ...item, replies: [] });
    }
  }

  for (const rootItem of roots) {
    rootItem.replies = (replies.get(rootItem.id) ?? []).sort((a, b) =>
      a.createdAt.localeCompare(b.createdAt),
    );
  }
  return roots.sort((a, b) => a.createdAt.localeCompare(b.createdAt));
}

export function allComments(): CommentRecord[] {
  if (!fs.existsSync(root)) return [];
  return fs
    .readdirSync(root)
    .filter((file) => file.endsWith(".json"))
    .flatMap((file) => readList(path.join(root, file)))
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

export function addComment(input: CommentInput, options: { isAdmin: boolean }): CommentRecord {
  const file = fileFor(input.targetType, input.targetSlug);
  const items = readList(file);
  const author = cleanText(input.author).slice(0, 24);
  const body = cleanText(input.body).slice(0, 1000);
  if (!author || !body) throw new Error("INVALID_CONTENT");

  let parentId: string | null = null;
  let replyTo: string | undefined;
  if (input.parentId) {
    const parent = items.find((item) => item.id === input.parentId && item.status === "visible");
    if (!parent) throw new Error("PARENT_NOT_FOUND");
    // 评论最多两层：回复评论的回复时归入同一线程，并记录被回复者
    parentId = parent.parentId ?? parent.id;
    replyTo = parent.author;
  }

  const record: CommentRecord = {
    id: crypto.randomUUID(),
    targetType: input.targetType,
    targetSlug: input.targetSlug,
    parentId,
    ...(replyTo && replyTo !== author ? { replyTo } : {}),
    author: options.isAdmin ? author || "Edison" : author,
    body,
    createdAt: new Date().toISOString(),
    status: "visible",
    isAdmin: options.isAdmin,
  };

  writeList(file, [...items, record]);
  return record;
}

export function setCommentStatus(id: string, status: "visible" | "hidden"): boolean {
  const files = fs.existsSync(root)
    ? fs.readdirSync(root).filter((file) => file.endsWith(".json"))
    : [];
  for (const file of files) {
    const full = path.join(root, file);
    const items = readList(full);
    const index = items.findIndex((item) => item.id === id);
    if (index < 0) continue;
    items[index] = { ...items[index], status };
    writeList(full, items);
    return true;
  }
  return false;
}

export function removeComment(id: string): boolean {
  const files = fs.existsSync(root)
    ? fs.readdirSync(root).filter((file) => file.endsWith(".json"))
    : [];
  for (const file of files) {
    const full = path.join(root, file);
    const items = readList(full);
    if (!items.some((item) => item.id === id)) continue;
    // 删除顶层评论时一并清理其下回复
    const next = items.filter((item) => item.id !== id && item.parentId !== id);
    if (next.length) writeList(full, next);
    else fs.unlinkSync(full);
    return true;
  }
  return false;
}
