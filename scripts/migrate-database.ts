import fs from "node:fs";
import path from "node:path";
import { fileRepository } from "@/lib/content/file-repository";
import { allNews } from "@/lib/legacy/news";
import { projectRepository } from "@/lib/legacy/projects";
import { readingRepository } from "@/lib/legacy/reading";
import { allComments } from "@/lib/legacy/comments";
import { contentPath } from "@/lib/storage-paths";
import { getDocument, putDocument, getMedia, putMedia, transaction } from "@/lib/database/store";
import { site } from "@/lib/site";
import { mediaAssetSchema } from "@/lib/media/types";

const apply = process.argv.includes("--apply");
const posts = fileRepository.all();
const news = allNews();
const projects = projectRepository.all();
const series = readingRepository.all();
const comments = allComments();
const manifest = contentPath("media", "manifest.json");
const assets = fs.existsSync(manifest)
  ? (JSON.parse(fs.readFileSync(manifest, "utf8")) as unknown[]).map((item) =>
      mediaAssetSchema.parse(item),
    )
  : [];
const mediaRoot = process.env.MEDIA_STORAGE_DIR || path.join(process.cwd(), "public", "media");
const media = assets.map((asset) => {
  const file = path.join(mediaRoot, path.basename(asset.path));
  if (!fs.existsSync(file)) throw new Error(`缺少媒体文件：${asset.path}`);
  return { asset, file };
});
console.log(
  `待迁移：文章 ${posts.length}，资讯 ${news.length}，项目 ${projects.length}，系列 ${series.length}，章节 ${series.reduce((n, s) => n + s.chapters.length, 0)}，评论 ${comments.length}，媒体 ${assets.length}`,
);
if (!apply) {
  console.log("预览完成。确认源目录及数据库路径后，添加 --apply 执行迁移。");
} else {
  let inserted = 0,
    skipped = 0;
  function insert(kind: string, key: string, value: unknown, parent = "") {
    if (getDocument(kind, key, parent)) {
      skipped++;
      return;
    }
    putDocument(kind, key, value, parent);
    inserted++;
  }
  transaction(() => {
    insert("settings", "profile", {
      name: site.name,
      description: site.description,
      email: site.email,
      github: site.github,
      location: "银川",
      headline: "写代码，也写下那些在工作与生活里慢慢变清楚的事。",
      introduction: [
        "我在银川，关心产品如何变得更有用，也关心工具是否为人留出了呼吸的空间。比起追逐每一个新名词，我更愿意在真实的问题前多停留一会儿。",
        "这里会有软件开发、产品设计、学习方法与平常生活。它们看似分散，却都和同一个问题有关：如何更清醒地生活与创造。",
      ],
    });
    for (const item of posts) insert("post", item.slug, item);
    for (const item of news) insert("news", item.slug, item);
    for (const item of projects) insert("project", item.slug, item);
    for (const { chapters, ...item } of series) {
      insert("series", item.slug, item);
      for (const chapter of chapters) insert("chapter", chapter.slug, chapter, item.slug);
    }
    for (const item of comments)
      insert("comment", item.id, item, `${item.targetType}:${item.targetSlug}`);
    for (const { asset, file } of media) {
      insert("asset", asset.id, asset);
      const key = path.basename(asset.path);
      if (!getMedia(key)) putMedia(key, asset.mime, fs.readFileSync(file));
    }
  });
  console.log(`迁移完成，新增 ${inserted} 条，跳过已有 ${skipped} 条。源文件未删除。`);
}
