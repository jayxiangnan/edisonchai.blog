import Link from "next/link";
import { readingRepository } from "@/lib/reading/repository";
import { isAuthenticated } from "@/lib/auth/session";
import { LogoutButton } from "@/components/admin/logout-button";
import { DeletePostButton } from "@/components/admin/delete-post-button";

export const dynamic = "force-dynamic";
export const metadata = { title: "连载管理" };

export default async function AdminReadingPage() {
  const authed = await isAuthenticated();
  const series = authed ? readingRepository.all() : [];

  return (
    <div className="admin">
      <div className="admin-head">
        <div>
          <h1>阅读模块</h1>
          <p className="admin-subtitle">共 {series.length} 个系列 · {series.reduce((sum, item) => sum + item.chapters.length, 0)} 个章节</p>
        </div>
        <div className="admin-nav">
          <Link href="/admin/reading/new" className="btn btn-primary btn-sm">新建系列</Link>
          <Link href="/admin" className="btn btn-secondary btn-sm">内容管理</Link>
          <Link href="/admin/projects" className="btn btn-secondary btn-sm">项目管理</Link>
          <Link href="/admin/media" className="btn btn-secondary btn-sm">媒体库</Link>
          <LogoutButton />
        </div>
      </div>

      <div className="admin-card">
        <table className="admin-table">
          <thead><tr><th>系列</th><th>章节</th><th>状态</th><th>更新时间</th><th>操作</th></tr></thead>
          <tbody>
            {series.length === 0 ? (
              <tr><td colSpan={5} className="admin-empty">暂无系列，先创建一个连载目录。</td></tr>
            ) : series.map((item) => {
              const published = item.chapters.filter((chapter) => !chapter.draft).length;
              return (
                <tr key={item.slug}>
                  <td>
                    <Link href={`/admin/reading/${encodeURIComponent(item.slug)}`}>{item.title}</Link>
                    <small className="admin-cell-sub">{item.slug}</small>
                  </td>
                  <td>{item.chapters.length} 章<span className="admin-cell-sub">已发布 {published}</span></td>
                  <td><span className={`badge ${published ? "published" : "draft"}`}>{published ? "已发布" : "未发布"}</span></td>
                  <td>{item.updatedAt}</td>
                  <td>
                    <div className="row-actions">
                      <Link href={`/admin/reading/${encodeURIComponent(item.slug)}`}>管理</Link>
                      {published > 0 && <Link href={`/reading/${encodeURIComponent(item.slug)}`} target="_blank">查看 ↗</Link>}
                      <DeletePostButton slug={item.slug} title={item.title} endpoint="/api/admin/reading/series" noun="系列" />
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
