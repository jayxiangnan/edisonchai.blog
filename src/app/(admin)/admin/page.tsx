import Link from "next/link";
import { databaseContentRepository } from "@/lib/content/database-repository";
import { isAuthenticated } from "@/lib/auth/session";
import { LogoutButton } from "@/components/admin/logout-button";
import { DeletePostButton } from "@/components/admin/delete-post-button";

export const dynamic = "force-dynamic";
export const metadata = { title: "后台" };

type StatusFilter = "all" | "published" | "draft";

export default async function AdminHome({
  searchParams,
}: {
  searchParams: Promise<{ status?: string }>;
}) {
  const { status } = await searchParams;
  const authed = await isAuthenticated();
  const all = authed ? databaseContentRepository.all() : [];
  const draftCount = all.filter((item) => item.draft).length;
  const publishedCount = all.length - draftCount;
  const filter: StatusFilter =
    status === "draft" || status === "published" ? status : "all";
  const items =
    filter === "all"
      ? all
      : all.filter((item) => (filter === "draft" ? item.draft : !item.draft));

  const filters: { key: StatusFilter; label: string; href: string; count: number }[] = [
    { key: "all", label: "全部", href: "/admin", count: all.length },
    { key: "published", label: "已发布", href: "/admin?status=published", count: publishedCount },
    { key: "draft", label: "草稿箱", href: "/admin?status=draft", count: draftCount },
  ];

  return (
    <div className="admin">
      <div className="admin-head">
        <div>
          <h1>内容管理</h1>
          <p className="admin-subtitle">
            共 {all.length} 篇 · 已发布 {publishedCount} · 草稿 {draftCount}
          </p>
        </div>
        <div className="admin-nav">
          <Link href="/admin/posts/new" className="btn btn-primary btn-sm">新建文章</Link>
          <Link href="/admin/news" className="btn btn-secondary btn-sm">资讯管理</Link>
          <Link href="/admin/reading" className="btn btn-secondary btn-sm">连载阅读</Link>
          <Link href="/admin/projects" className="btn btn-secondary btn-sm">项目管理</Link>
          <Link href="/admin/memes" className="btn btn-secondary btn-sm">表情包授权</Link>
          <Link href="/admin/media" className="btn btn-secondary btn-sm">媒体库</Link>
          <Link href="/admin/comments" className="btn btn-secondary btn-sm">评论管理</Link>
          <Link href="/admin/profile" className="btn btn-secondary btn-sm">站点资料</Link>
          <Link href="/admin/life" className="btn btn-secondary btn-sm">生活轨迹</Link>
          <LogoutButton />
        </div>
      </div>

      <nav className="admin-filters" aria-label="文章状态筛选">
        {filters.map((item) => (
          <Link
            key={item.key}
            href={item.href}
            className={`admin-filter${filter === item.key ? " active" : ""}`}
            aria-current={filter === item.key ? "page" : undefined}
          >
            {item.label} <span>{item.count}</span>
          </Link>
        ))}
      </nav>

      <div className="admin-card">
        <table className="admin-table">
          <thead><tr><th>标题</th><th>分类</th><th>日期</th><th>状态</th><th>操作</th></tr></thead>
          <tbody>
            {items.length === 0 ? (
              <tr>
                <td colSpan={5} className="admin-empty">
                  暂无{filter === "draft" ? "草稿" : filter === "published" ? "已发布文章" : "文章"}。
                </td>
              </tr>
            ) : (
              items.map((item) => (
                <tr key={item.slug}>
                  <td><Link href={`/admin/posts/${encodeURIComponent(item.slug)}`}>{item.title}</Link></td>
                  <td>{item.category}</td>
                  <td>{item.date}</td>
                  <td><span className={`badge ${item.draft ? "draft" : "published"}`}>{item.draft ? "草稿" : "已发布"}</span></td>
                  <td>
                    <div className="row-actions">
                      <Link href={`/admin/posts/${encodeURIComponent(item.slug)}`}>编辑</Link>
                      {item.draft ? (
                        <Link href={`/admin/preview/${encodeURIComponent(item.slug)}`}>预览草稿 ↗</Link>
                      ) : (
                        <Link href={`/blog/${encodeURIComponent(item.slug)}`} target="_blank">查看 ↗</Link>
                      )}
                      <DeletePostButton slug={item.slug} title={item.title} />
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
