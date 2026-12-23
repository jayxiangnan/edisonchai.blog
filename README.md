# EdisonChai Blog

Next.js、TypeScript、MDX 个人博客与作品集。内容存于 SQLite，适合单台持久磁盘服务器。要求 Node.js 22.13 或更新版本。Node 22 的内置 SQLite 可能输出实验性功能警告。

## 本地启动

```bash
npm ci
npm run migrate:database             # 预览旧文件数量
npm run migrate:database -- --apply  # 首次导入
npm run dev
```

默认数据库为 `.data/edisonchai.sqlite`，已被 Git 忽略。后台入口为 /admin，配置 ADMIN_PASSWORD 后可登录。文章、资讯、项目、连载章节、评论、媒体元数据及媒体字节、站点介绍均从数据库读取。站点资料可在后台编辑。MDX 正文存入数据库，仍由服务端编译。域名、品牌默认值与 GitHub 用户配置保留在 src/lib/site.ts，供元数据与 GitHub 接口使用。

## 生产部署

在服务器配置绝对路径 DATABASE_PATH，指向应用用户可读写的持久磁盘目录，例如 /var/lib/edisonchai/site.sqlite。不要把数据库放在每次发布都会覆盖的应用目录。配置 ADMIN_PASSWORD、GITHUB_TOKEN、REVALIDATE_SECRET，密钥仅保留在服务端。构建并运行 npm run build、npm run start。

首次迁移时，先备份现有数据。若旧站设置了 CONTENT_STORAGE_DIR 和 MEDIA_STORAGE_DIR，迁移命令需使用同一组变量；默认读取 content/ 和 public/media/。命令读取进程环境，可通过安全的服务环境加载方式传入变量。先执行 npm run migrate:database 预览，再执行 npm run migrate:database -- --apply。迁移在事务中执行，已有记录跳过，源文件不删除。迁移后验证前台与后台，随后切换服务。旧文件不再作为运行时内容源。

## 备份与恢复

设置 BACKUP_DIR 为独立备份卷的绝对路径，使用与服务一致的 DATABASE_PATH，执行 npm run backup:content。命令通过 SQLite VACUUM INTO 创建一致性快照，包含已提交的 WAL 数据。定期复制到异机并演练恢复。恢复时停止服务，备份现有数据库及其 -wal/-shm 文件，将快照放到新的干净路径，修改 DATABASE_PATH 后启动并核对内容。

SQLite WAL 适合单机磁盘，不适合跨主机共享文件或无持久磁盘的多实例部署。多机部署需迁移到共享数据库与对象存储。媒体当前作为 BLOB 存储，单文件限制沿用后台上传限制；大量音视频建议后续迁移对象存储。

## 检查

## 自动资讯与双语阅读

来源白名单位于 `src/lib/news-feeds.ts`。定时任务仅发布明确配置可转载全文且提供 `content:encoded` 的来源；其他来源暂不发布，避免产生残缺资讯。新增全文来源前须核对授权与第三方内容。按链接去重分类，LibreTranslate 分段翻译正文及标题。失败时保留原文，下次采集重试。桌面端左中文右英文，小屏纵向排列，可进入全屏。列表按分类轮换近期内容，展示字数和预计阅读时间。

自托管实例可在安装 Docker Compose 的服务器上运行 `docker compose -f deploy/libretranslate/compose.yaml up -d`。首次启动下载模型，需检查容器日志和内存使用。站点服务环境配置 `LIBRETRANSLATE_URL=http://127.0.0.1:5000`，可选配置 `LIBRETRANSLATE_API_KEY`。端口仅绑定本机。生产部署建议固定已验证的镜像版本或 digest，并检查 AGPL 许可义务。翻译质量和资源占用需用实际资讯验证。

生产服务环境设置随机的 `NEWS_IMPORT_SECRET`。在服务器创建权限为 600 的 `/etc/edisonchai/news-import.env`，写入相同密钥。检查 `deploy/systemd/` 内的目录、用户和 Node 路径后，将两个 unit 安装到 `/etc/systemd/system/`，执行 `sudo systemctl daemon-reload` 和 `sudo systemctl enable --now edisonchai-news.timer`。手动运行 `sudo systemctl start edisonchai-news.service`，用 `journalctl -u edisonchai-news.service` 查看各来源结果。任务每六小时运行一次。站点服务须加载翻译密钥并保持数据库可写。

```bash
npm run lint
npm run typecheck
npm run validate:content
npm run build
```
