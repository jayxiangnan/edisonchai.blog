# EdisonChai Blog

一个使用 Next.js、TypeScript、Tailwind CSS 与本地 MDX 构建的个人独立博客。

## 开始

```bash
npm install
npm run dev
```

打开 `http://localhost:3000`。生产环境使用 `npm run build && npm run start`。

## 写文章

在 `content/posts/` 新建 `.mdx` 文件。Frontmatter 必填字段：

```yaml
title: 文章标题
slug: url-slug
description: 文章摘要
date: 2026-09-22
category: 技术
tags: [标签]
featured: false
draft: false
readingTime: 5
```

`draft: true` 的内容不会出现在站点、RSS 或 sitemap 中。运行 `npm run validate:content` 可校验所有已发布文章的元数据。

## 个性化配置

- 站点名称、个人介绍与外部链接：`src/components/site.tsx`、`src/app/page.tsx`
- 域名与默认 SEO：`src/app/layout.tsx`、`src/app/sitemap.ts`
- 项目数据：`src/lib/projects.ts`
- 文章内容：`content/posts/*.mdx`

## 公网部署与内容管理

后台入口为 `/admin`，通过 `ADMIN_PASSWORD` 登录。文章、项目、资讯、阅读连载、媒体和评论均使用文件存储。此版本适用于单实例、持久磁盘部署。无持久磁盘的无服务器环境不能可靠保存后台修改。

生产环境设置 `CONTENT_STORAGE_DIR` 和 `MEDIA_STORAGE_DIR` 为已挂载的绝对路径。启动前将仓库的 `content/` 和 `public/media/` 分别复制到对应目录。配置 `ADMIN_PASSWORD`、`GITHUB_TOKEN` 和 `REVALIDATE_SECRET`，密钥仅放服务端。媒体目录通过 `/media/文件名` 提供访问。生产写入默认要求持久化配置。

内容更新前会在内容目录的 `.history/` 保存旧文件。备份整个内容与媒体目录时，设置 `BACKUP_DIR` 为独立备份卷的绝对路径，执行 `npm run backup:content`。建议用系统定时任务执行并定期演练恢复。恢复时先停止服务，备份当前数据，再从备份目录恢复所需文件并启动服务。

登录限速仅在单进程内生效，需由反向代理覆盖客户端的 `X-Forwarded-For`。多实例部署前需要共享数据库、对象存储和共享限速服务。当前尚未接入 PostgreSQL 或云对象存储。请将站点域名配置为正式域名，并启用 HTTPS。

## 质量检查

```bash
npm run lint
npm run typecheck
npm run validate:content
npm run build
```
