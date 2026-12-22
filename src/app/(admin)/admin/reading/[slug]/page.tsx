import Link from "next/link";
import { notFound } from "next/navigation";
import { readingRepository } from "@/lib/reading/repository";
import { SeriesEditor } from "@/components/admin/series-editor";
import { ReadingImportPanel } from "@/components/admin/reading-import-panel";
import { DeletePostButton } from "@/components/admin/delete-post-button";

export const dynamic = "force-dynamic";

type Props = { params: Promise<{ slug: string }> };

export default async function AdminReadingSeriesPage({ params }: Props) {
  const { slug } = await params;
  const series = readingRepository.get(slug);
  if (!series) notFound();
  const published = series.chapters.filter((chapter) => !chapter.draft).length;
  const base = `/admin/reading/${encodeURIComponent(series.slug)}`;

  return (
    <div className="admin">
      <div className="admin-head">
        <div>
          <h1>{series.title}</h1>
          <p className="admin-subtitle">{series.chapters.length} 个章节 · 已发布 {published} · 草稿 {series.chapters.length - published}</p>
        </div>
        <div className="admin-nav">
          <Link href={`${base}/chapters/new`} className="btn btn-primary btn-sm">新建章节</Link>
          <Link href="/admin/reading" className="btn btn-secondary btn-sm">全部系列</Link>
          {published > 0 && <Link href={`/reading/${encodeURIComponent(series.slug)}`} target="_blank" className="btn btn-secondary btn-sm">查看公开页 ↗</Link>}
        </div>
      </div>

      <SeriesEditor series={series} isNew={false} />

      <section className="admin-card">
        <div className="admin-card-head">
          <div>
            <h2>章节目录</h2>
            <p>按顺序显示；草稿仅在后台可见。</p>
          </div>
          <Link href={`${base}/chapters/new`} className="btn btn-secondary btn-sm">新建章节</Link>
        </div>
        <table className="admin-table">
          <thead><tr><th>顺序</th><th>章节</th><th>状态</th><th>更新时间</th><th>操作</th></tr></thead>
          <tbody>
            {series.chapters.length === 0 ? (
              <tr><td colSpan={5} className="admin-empty">还没有章节，可新建或从下方批量导入 Markdown。</td></tr>
            ) : series.chapters.map((chapter, index) => (
              <tr key={chapter.slug}>
                <td>{String(index + 1).padStart(2, "0")}<span className="admin-cell-sub">order {chapter.order}</span></td>
                <td>
                  <Link href={`${base}/chapters/${encodeURIComponent(chapter.slug)}`}>{chapter.title}</Link>
                  <small className="admin-cell-sub">{chapter.summary || chapter.slug}</small>
                </td>
                <td><span className={`badge ${chapter.draft ? "draft" : "published"}`}>{chapter.draft ? "草稿" : "已发布"}</span></td>
                <td>{chapter.updated}</td>
                <td>
                  <div className="row-actions">
                    <Link href={`${base}/chapters/${encodeURIComponent(chapter.slug)}`}>编辑</Link>
                    {!chapter.draft && <Link href={`/reading/${encodeURIComponent(series.slug)}/${encodeURIComponent(chapter.slug)}`} target="_blank">阅读 ↗</Link>}
                    <DeletePostButton
                      slug={chapter.slug}
                      title={chapter.title}
                      endpoint={`/api/admin/reading/chapters/${encodeURIComponent(series.slug)}`}
                      noun="章节"
                    />
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>

      <ReadingImportPanel seriesSlug={series.slug} />

      <div className="admin-danger-zone">
        <div>
          <strong>删除整个系列</strong>
          <p>会同时移除系列信息与全部章节文件，此操作不可撤销。</p>
        </div>
        <DeletePostButton slug={series.slug} title={series.title} variant="button" endpoint="/api/admin/reading/series" noun="系列" redirectTo="/admin/reading" />
      </div>
    </div>
  );
}
