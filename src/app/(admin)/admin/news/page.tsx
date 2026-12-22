import Link from "next/link";
import { isAuthenticated } from "@/lib/auth/session";
import { allNews } from "@/lib/news";
import { DeletePostButton } from "@/components/admin/delete-post-button";

export const dynamic = "force-dynamic";
export default async function AdminNews() {
  if (!(await isAuthenticated())) return null;
  return <div className="admin"><div className="admin-head"><h1>资讯管理</h1><Link href="/admin/news/new" className="btn btn-primary">新建资讯</Link></div>
    <div className="admin-card"><table className="admin-table"><thead><tr><th>标题</th><th>日期</th><th>状态</th><th>操作</th></tr></thead><tbody>
      {allNews().map((item) => <tr key={item.slug}><td>{item.title}</td><td>{item.date}</td><td>{item.draft ? "草稿" : "已发布"}</td><td><div className="row-actions"><Link href={`/admin/news/${encodeURIComponent(item.slug)}`}>编辑</Link>{!item.draft && <Link href={`/news/${encodeURIComponent(item.slug)}`}>查看</Link>}<DeletePostButton slug={item.slug} title={item.title} endpoint="/api/admin/news" noun="资讯" /></div></td></tr>)}
    </tbody></table>{!allNews().length && <p className="admin-empty">暂无资讯</p>}</div><Link href="/admin">返回后台</Link></div>;
}
