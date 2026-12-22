import Link from "next/link";
import { redirect } from "next/navigation";
import { isAuthenticated } from "@/lib/auth/session";
import { allComments, targetTitle } from "@/lib/comments/repository";
import { TARGET_LABELS, targetHref } from "@/lib/comments/types";
import { CommentActions } from "@/components/admin/comment-actions";

export const dynamic = "force-dynamic";
export const metadata = { title: "评论管理" };

type StatusFilter = "all" | "visible" | "hidden";

function formatDate(value: string): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return new Intl.DateTimeFormat("zh-CN", {
    timeZone: "Asia/Shanghai",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).format(date);
}

export default async function AdminComments({
  searchParams,
}: {
  searchParams: Promise<{ status?: string }>;
}) {
  if (!(await isAuthenticated())) redirect("/admin/login");
  const { status } = await searchParams;
  const filter: StatusFilter = status === "visible" || status === "hidden" ? status : "all";
  const all = allComments();
  const visibleCount = all.filter((item) => item.status === "visible").length;
  const hiddenCount = all.length - visibleCount;
  const items = filter === "all" ? all : all.filter((item) => item.status === filter);

  const filters: { key: StatusFilter; label: string; href: string; count: number }[] = [
    { key: "all", label: "全部", href: "/admin/comments", count: all.length },
    { key: "visible", label: "显示中", href: "/admin/comments?status=visible", count: visibleCount },
    { key: "hidden", label: "已隐藏", href: "/admin/comments?status=hidden", count: hiddenCount },
  ];

  return (
    <div className="admin">
      <div className="admin-head">
        <div>
          <h1>评论管理</h1>
          <p className="admin-subtitle">
            共 {all.length} 条 · 显示中 {visibleCount} · 已隐藏 {hiddenCount}
          </p>
        </div>
        <div className="admin-nav">
          <Link href="/admin">返回后台</Link>
          <Link href="/">站点首页 ↗</Link>
        </div>
      </div>

      <nav className="admin-filters" aria-label="评论状态筛选">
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
          <thead>
            <tr><th>评论内容</th><th>所属内容</th><th>作者</th><th>时间</th><th>状态</th><th>操作</th></tr>
          </thead>
          <tbody>
            {items.length === 0 ? (
              <tr><td colSpan={6} className="admin-empty">暂无{filter === "visible" ? "显示中" : filter === "hidden" ? "已隐藏" : ""}评论。</td></tr>
            ) : (
              items.map((item) => (
                <tr key={item.id}>
                  <td>
                    <div>{item.body.length > 140 ? `${item.body.slice(0, 140)}…` : item.body}</div>
                    <span className="admin-cell-sub">
                      {item.parentId ? "回复" : "评论"}
                      {item.replyTo ? ` · 回复 @${item.replyTo}` : ""}
                      {item.isAdmin ? " · 作者" : ""}
                    </span>
                  </td>
                  <td>
                    <span className="admin-cell-sub" style={{ marginTop: 0 }}>{TARGET_LABELS[item.targetType]}</span>
                    <Link href={targetHref(item.targetType, item.targetSlug)} target="_blank" title={targetTitle(item.targetType, item.targetSlug)}>
                      {targetTitle(item.targetType, item.targetSlug).slice(0, 26)} ↗
                    </Link>
                  </td>
                  <td>{item.author}</td>
                  <td>{formatDate(item.createdAt)}</td>
                  <td><span className={`badge ${item.status === "visible" ? "published" : "draft"}`}>{item.status === "visible" ? "显示中" : "已隐藏"}</span></td>
                  <td><CommentActions id={item.id} status={item.status} author={item.author} /></td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
