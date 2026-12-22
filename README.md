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

```bash
npm run lint
npm run typecheck
npm run validate:content
npm run build
```
