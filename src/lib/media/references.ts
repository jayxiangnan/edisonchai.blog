import "server-only";
import fs from "node:fs";
import path from "node:path";
import type { Article } from "@/lib/content/types";
import { readManifest } from "./manifest";

/** 校验文章引用的媒体：清单存在、文件存在、图片需 alt。 */
export function validateMediaReferences(articles: Article[]): string[] {
  const errors: string[] = [];
  const assets = readManifest();
  const publicDir = path.join(process.cwd(), "public");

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
      const disk = path.join(publicDir, asset.path.replace(/^\//, ""));
      if (!fs.existsSync(disk)) {
        errors.push(`${article.slug}: 媒体文件缺失 ${asset.path}`);
      }
    }
  }
  return errors;
}
