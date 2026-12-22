import Link from "next/link";
import { projectRepository } from "@/lib/project-repository";
import { DeleteProjectButton } from "@/components/admin/delete-post-button";

export const dynamic = "force-dynamic";
export const metadata = { title: "项目管理" };

export default function AdminProjects() {
  const projects = projectRepository.all();
  return (
    <div className="admin">
      <div className="admin-head">
        <div>
          <h1>项目管理</h1>
          <p className="admin-subtitle">共 {projects.length} 个项目 · 数据保存在 content/projects.json</p>
        </div>
        <div className="admin-nav">
          <Link href="/admin" className="btn btn-secondary btn-sm">文章管理</Link>
          <Link href="/admin/posts/new" className="btn btn-primary btn-sm">新建文章</Link>
        </div>
      </div>

      <div className="admin-card">
        <table className="admin-table">
          <thead><tr><th>标题</th><th>类型</th><th>状态</th><th>排序</th><th>操作</th></tr></thead>
          <tbody>
            {projects.length === 0 ? (
              <tr><td colSpan={5} className="admin-empty">暂无项目，点击右上角「新建项目」开始。</td></tr>
            ) : (
              projects.map((project) => (
                <tr key={project.slug}>
                  <td>
                    <Link href={`/admin/projects/${encodeURIComponent(project.slug)}`}>{project.title}</Link>
                    <div className="admin-row-sub">{project.slug}</div>
                  </td>
                  <td>{project.type}</td>
                  <td><span className={`badge ${project.details?.status === "已归档" ? "" : "published"}`}>{project.details?.status ?? "—"}</span></td>
                  <td>{project.order}</td>
                  <td>
                    <div className="row-actions">
                      <Link href={`/admin/projects/${encodeURIComponent(project.slug)}`}>编辑</Link>
                      <Link href={`/projects/${encodeURIComponent(project.slug)}`} target="_blank">查看 ↗</Link>
                      <DeleteProjectButton slug={project.slug} title={project.title} />
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      <div style={{ marginTop: 20 }}>
        <Link href="/admin/projects/new" className="btn btn-primary">新建项目</Link>
      </div>
    </div>
  );
}
