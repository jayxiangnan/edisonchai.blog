import "server-only";
import { databaseContentRepository } from "./database-repository";
import type { Article } from "./types";

export const repository = databaseContentRepository;

export function articles(): Article[] {
  return repository.articles();
}

export function article(slug: string): Article | undefined {
  return repository.article(slug);
}

export function categories(): string[] {
  return repository.categories();
}

export function reading(text: string): number {
  const plain = text
    .replace(/```[\s\S]*?```/g, " ")
    .replace(/!\[([^\]]*)\]\([^)]*\)/g, "$1")
    .replace(/\[([^\]]+)\]\([^)]*\)/g, "$1")
    .replace(/[#*`>_~\-|=]/g, " ");
  const cjkCharacters = (plain.match(/[\u3400-\u9fff\uf900-\ufaff]/g) ?? []).length;
  const latinWords = (plain.match(/[a-zA-Z0-9]+(?:['’-][a-zA-Z0-9]+)*/g) ?? []).length;
  // 中文约 450 字/分钟，英文约 220 词/分钟；混合内容分别折算后取整。
  return Math.max(1, Math.ceil(cjkCharacters / 450 + latinWords / 220));
}

export type { Article, ArticleMeta, ContentRepository, MediaRef } from "./types";
