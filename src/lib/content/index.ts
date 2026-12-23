import "server-only";
import { databaseContentRepository } from "./database-repository";
import type { Article } from "./types";
import { readingMinutes } from "@/lib/reading-time";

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
  return readingMinutes(text);
}

export type { Article, ArticleMeta, ContentRepository, MediaRef } from "./types";
