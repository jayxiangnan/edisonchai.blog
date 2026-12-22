import "server-only";
import path from "node:path";
import { mediaInfo } from "@/lib/database/store";
import type { Article } from "@/lib/content/types";
import { readManifest } from "./manifest";

/** 校验文章引用的媒体：清单存在、文件存在、图片需 alt。 */
export function validateMediaReferences(articles: Article[]): string[] {
  const errors: string[] = [];
  const assets = readManifest();

  for (const article of articles) {
    const refs = [...article.media];
    if (article.cover) {
      refs.push({ src: article.cover, type: "image", alt: article.coverAlt ?? "" });
    }
    for (const ref of refs) {
      if (ref.type === "image" && !ref.alt) {
        errors.push(`${article.slug}: 图片 ${ref.src} 缺少 alt`);
      }
      const asset = assets.find((x) => x.path === ref.src);
      if (!asset) {
        errors.push(`${article.slug}: 媒体 ${ref.src} 不在清单中`);
        continue;
      }
      if (!mediaInfo(path.basename(asset.path))) {
        errors.push(`${article.slug}: 媒体文件缺失 ${asset.path}`);
      }
    }
  }
  return errors;
}
