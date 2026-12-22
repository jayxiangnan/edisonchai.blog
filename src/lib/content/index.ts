import "server-only";
import { fileRepository } from "./file-repository";
import type { Article } from "./types";

export const repository = fileRepository;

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
  return Math.max(1, Math.ceil(text.replace(/[#*`\n]/g, " ").split(/\s+/).length / 220));
}

export type { Article, ArticleMeta, ContentRepository, MediaRef } from "./types";
