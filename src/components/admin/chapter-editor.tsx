"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { MarkdownEditor } from "./markdown-editor";
import { DeletePostButton } from "./delete-post-button";
import type { ReadingChapter, ReadingSeries } from "@/lib/reading/types";
import type { ParsedMarkdown } from "@/lib/reading/types";

type Props = {
  series: ReadingSeries;
  chapter?: ReadingChapter;
  isNew: boolean;
};

export function ChapterEditor({ series, chapter, isNew }: Props) {
  const router = useRouter();
  const [form, setForm] = useState({
    title: chapter?.title ?? "",
    slug: chapter?.slug ?? "",
    summary: chapter?.summary ?? "",
    body: chapter?.body ?? "",
    order: chapter?.order ?? 99,
    draft: chapter?.draft ?? false,
  });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [saved, setSaved] = useState("");
  const [importing, setImporting] = useState(false);
  const [importedName, setImportedName] = useState("");

  async function importMarkdown(file?: File) {
    if (!file) return;
    setImporting(true);
    setError("");
    try {
      const content = await file.text();
      const res = await fetch("/api/admin/reading/parse", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ files: [{ filename: file.name, content }] }),
      });
      const data = (await res.json().catch(() => ({}))) as { error?: string; files?: ParsedMarkdown[] };
      if (!res.ok || !data.files?.[0]) throw new Error(data.error ?? "文件解析失败");
      const parsed = data.files[0];
      setForm((current) => ({
        ...current,
        title: parsed.title,
        slug: parsed.slug,
        summary: parsed.summary,
        body: parsed.body,
        order: parsed.order,
        draft: parsed.draft,
      }));
      setImportedName(file.name);
      setSaved(`已识别 ${file.name}，可继续编辑`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "文件解析失败");
    } finally {
      setImporting(false);
    }
  }

  async function submit(event: FormEvent) {
    event.preventDefault();
    setSaving(true);
    setError("");
    setSaved("");
    try {
      const res = await fetch("/api/admin/reading/chapters", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...form, seriesSlug: series.slug, isNew }),
      });
      const data = (await res.json().catch(() => ({}))) as { error?: string; slug?: string };
      if (!res.ok) throw new Error(data.error ?? "保存失败，请重试");
      setSaved(form.draft ? "草稿已保存" : "章节已发布");
      router.refresh();
      if (isNew && data.slug) router.push(`/admin/reading/${encodeURIComponent(series.slug)}/chapters/${encodeURIComponent(data.slug)}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "保存失败，请重试");
    } finally {
      setSaving(false);
    }
  }

  const seriesHref = `/admin/reading/${encodeURIComponent(series.slug)}`;

  return (
    <form className="form-stack" onSubmit={submit}>
      <div className="admin-card form-card">
        <div className="form-state">
          <span className={`badge ${isNew ? "draft" : form.draft ? "draft" : "published"}`}>{isNew ? "新建章节" : form.draft ? "草稿" : "已发布"}</span>
          <span>{isNew ? "尚未创建 · 保存后进入编辑状态" : `正在编辑 · ${series.title} / ${chapter?.slug}`}</span>
          {!isNew && !form.draft && (
            <Link href={`/reading/${encodeURIComponent(series.slug)}/${encodeURIComponent(form.slug)}`} target="_blank" rel="noreferrer" className="form-state-link">查看线上章节 ↗</Link>
          )}
        </div>

        <div className="field">
          <label htmlFor="chapter-title">章节标题</label>
          <input id="chapter-title" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} placeholder="例如：01 · 项目初始化" required />
        </div>
        <div className="form-row">
          <div className="field">
            <label htmlFor="chapter-slug">Slug</label>
            <input id="chapter-slug" value={form.slug} onChange={(e) => setForm({ ...form, slug: e.target.value })} placeholder="chapter-01" required disabled={!isNew} />
          </div>
          <div className="field">
            <label htmlFor="chapter-order">章节顺序</label>
            <input id="chapter-order" type="number" min={0} max={999} value={form.order} onChange={(e) => setForm({ ...form, order: Number(e.target.value) })} />
          </div>
        </div>
        <div className="field">
          <label htmlFor="chapter-summary">章节摘要</label>
          <textarea id="chapter-summary" value={form.summary} onChange={(e) => setForm({ ...form, summary: e.target.value })} placeholder="显示在章节目录中的一句话说明。" />
        </div>
        <label className="form-check">
          <input type="checkbox" checked={form.draft} onChange={(e) => setForm({ ...form, draft: e.target.checked })} />
          保存为草稿（不在公开目录与阅读页显示）
        </label>
      </div>

      <div className="admin-card form-card">
        <div className="reading-import-single">
          <div>
            <strong>从 Markdown 文件识别</strong>
            <p>选择 .md / .markdown 文件，自动读取 frontmatter 与正文，再进入下方编辑预览。</p>
          </div>
          <label className="btn btn-secondary reading-file-button">
            {importing ? "识别中…" : importedName ? "重新选择文件" : "选择 MD 文件"}
            <input type="file" accept=".md,.markdown,text/markdown,text/plain" disabled={importing} onChange={(e) => void importMarkdown(e.target.files?.[0])} />
          </label>
        </div>
        {importedName && <p className="form-success">已识别：{importedName}</p>}
        <div className="field">
          <label>章节正文</label>
          <MarkdownEditor value={form.body} onChange={(body) => setForm({ ...form, body })} />
        </div>
      </div>

      {error && <p className="form-error" role="alert">{error}</p>}
      {saved && <p className="form-success" role="status">{saved}</p>}
      <div className="form-actions">
        <button type="submit" className="btn btn-primary" disabled={saving}>{saving ? "保存中…" : form.draft ? "保存草稿" : "保存并发布"}</button>
        <Link href={seriesHref} className="btn btn-secondary">返回系列管理</Link>
        {!isNew && chapter && (
          <DeletePostButton
            slug={chapter.slug}
            title={chapter.title}
            variant="button"
            endpoint={`/api/admin/reading/chapters/${encodeURIComponent(series.slug)}`}
            noun="章节"
            redirectTo={seriesHref}
          />
        )}
      </div>
    </form>
  );
}
