"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { MarkdownEditor } from "./markdown-editor";
import type { ParsedMarkdown } from "@/lib/reading/types";

type Props = { seriesSlug: string };

export function ReadingImportPanel({ seriesSlug }: Props) {
  const router = useRouter();
  const [drafts, setDrafts] = useState<ParsedMarkdown[]>([]);
  const [expanded, setExpanded] = useState<number | null>(null);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  function update(index: number, patch: Partial<ParsedMarkdown>) {
    setDrafts((current) => current.map((item, i) => (i === index ? { ...item, ...patch } : item)));
  }

  async function selectFiles(files: FileList | null) {
    if (!files?.length) return;
    setLoading(true);
    setError("");
    setSuccess("");
    try {
      const payload = await Promise.all(
        Array.from(files).map(async (file) => ({ filename: file.name, content: await file.text() })),
      );
      const res = await fetch("/api/admin/reading/parse", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ files: payload }),
      });
      const data = (await res.json().catch(() => ({}))) as { error?: string; files?: ParsedMarkdown[] };
      if (!res.ok || !data.files) throw new Error(data.error ?? "文件解析失败");
      setDrafts(data.files);
      setExpanded(data.files.length === 1 ? 0 : null);
      setSuccess(`已识别 ${data.files.length} 个 Markdown 文件，请确认标题、顺序与正文后导入。`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "文件解析失败");
    } finally {
      setLoading(false);
    }
  }

  async function importChapters() {
    setSaving(true);
    setError("");
    setSuccess("");
    try {
      const res = await fetch("/api/admin/reading/chapters/batch", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          seriesSlug,
          chapters: drafts.map((item) => ({
            title: item.title,
            slug: item.slug,
            summary: item.summary,
            body: item.body,
            order: item.order,
            draft: item.draft,
          })),
        }),
      });
      const data = (await res.json().catch(() => ({}))) as { error?: string; count?: number };
      if (!res.ok) throw new Error(data.error ?? "导入失败，请重试");
      setSuccess(`已导入 ${data.count ?? drafts.length} 个章节。`);
      setDrafts([]);
      setExpanded(null);
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "导入失败，请重试");
    } finally {
      setSaving(false);
    }
  }

  return (
    <section className="admin-card reading-import-panel">
      <div className="reading-import-head">
        <div>
          <h2>批量导入 Markdown</h2>
          <p>支持 .md / .markdown，自动识别标题、slug、摘要、顺序与 frontmatter，并在导入前排版预览。</p>
        </div>
        <label className="btn btn-secondary reading-file-button">
          {loading ? "正在识别…" : "选择文件"}
          <input type="file" accept=".md,.markdown,text/markdown,text/plain" multiple disabled={loading} onChange={(e) => void selectFiles(e.target.files)} />
        </label>
      </div>

      <div className="reading-import-hint">
        <code>---</code>
        <code>title: 章节标题</code>
        <code>slug: chapter-01</code>
        <code>summary: 一句话摘要</code>
        <code>order: 1</code>
        <code>draft: false</code>
        <code>---</code>
      </div>

      {error && <p className="form-error" role="alert">{error}</p>}
      {success && <p className="form-success" role="status">{success}</p>}

      {drafts.length > 0 && (
        <div className="reading-import-list">
          {drafts.map((draft, index) => (
            <article className="reading-import-item" key={`${draft.filename}-${index}`}>
              <div className="reading-import-file">
                <span>{String(index + 1).padStart(2, "0")}</span>
                <strong>{draft.filename}</strong>
                <button type="button" className="btn btn-ghost btn-sm" onClick={() => setExpanded(expanded === index ? null : index)}>
                  {expanded === index ? "收起编辑" : "编辑与预览"}
                </button>
              </div>
              <div className="form-row">
                <div className="field">
                  <label>标题</label>
                  <input value={draft.title} onChange={(e) => update(index, { title: e.target.value })} />
                </div>
                <div className="field">
                  <label>Slug</label>
                  <input value={draft.slug} onChange={(e) => update(index, { slug: e.target.value })} />
                </div>
              </div>
              <div className="form-row">
                <div className="field">
                  <label>顺序</label>
                  <input type="number" min={0} max={999} value={draft.order} onChange={(e) => update(index, { order: Number(e.target.value) })} />
                </div>
                <div className="field">
                  <label>摘要</label>
                  <input value={draft.summary} onChange={(e) => update(index, { summary: e.target.value })} />
                </div>
              </div>
              <label className="form-check">
                <input type="checkbox" checked={draft.draft} onChange={(e) => update(index, { draft: e.target.checked })} />
                作为草稿导入
              </label>
              {expanded === index && (
                <div className="reading-import-editor">
                  <MarkdownEditor value={draft.body} onChange={(body) => update(index, { body })} />
                </div>
              )}
            </article>
          ))}
          <div className="form-actions">
            <button type="button" className="btn btn-primary" onClick={importChapters} disabled={saving}>
              {saving ? "导入中…" : `确认导入 ${drafts.length} 章`}
            </button>
            <button type="button" className="btn btn-secondary" onClick={() => { setDrafts([]); setExpanded(null); }}>取消</button>
          </div>
        </div>
      )}
    </section>
  );
}
