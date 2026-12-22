"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import type { ReadingSeries } from "@/lib/reading/types";

type Props = {
  series?: ReadingSeries;
  isNew: boolean;
};

export function SeriesEditor({ series, isNew }: Props) {
  const router = useRouter();
  const [form, setForm] = useState({
    title: series?.title ?? "",
    slug: series?.slug ?? "",
    description: series?.description ?? "",
    cover: series?.cover ?? "",
    featured: series?.featured ?? false,
    order: series?.order ?? 99,
  });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [saved, setSaved] = useState("");

  async function submit(event: FormEvent) {
    event.preventDefault();
    setSaving(true);
    setError("");
    setSaved("");
    try {
      const res = await fetch("/api/admin/reading/series", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...form, isNew }),
      });
      const data = (await res.json().catch(() => ({}))) as { error?: string; slug?: string };
      if (!res.ok) throw new Error(data.error ?? "保存失败，请重试");
      setSaved(isNew ? "系列已创建" : "系列已更新");
      router.refresh();
      if (isNew && data.slug) router.push(`/admin/reading/${encodeURIComponent(data.slug)}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "保存失败，请重试");
    } finally {
      setSaving(false);
    }
  }

  return (
    <form className="admin-card form-card" onSubmit={submit}>
      <div className="form-state">
        <span className={`badge ${isNew ? "draft" : "published"}`}>{isNew ? "新建" : "编辑"}</span>
        <span>{isNew ? "尚未创建 · 保存后进入章节管理" : `正在编辑 · ${series?.slug}`}</span>
        {!isNew && series && (
          <Link href={`/reading/${encodeURIComponent(series.slug)}`} target="_blank" rel="noreferrer" className="form-state-link">查看公开页 ↗</Link>
        )}
      </div>

      <div className="field">
        <label htmlFor="series-title">系列标题</label>
        <input id="series-title" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} placeholder="例如：从零实现一个博客系统" required />
      </div>
      <div className="form-row">
        <div className="field">
          <label htmlFor="series-slug">Slug</label>
          <input id="series-slug" value={form.slug} onChange={(e) => setForm({ ...form, slug: e.target.value })} placeholder="blog-system" required disabled={!isNew} />
          {!isNew && <small>创建后不可修改，避免目录链接失效。</small>}
        </div>
        <div className="field">
          <label htmlFor="series-order">排序</label>
          <input id="series-order" type="number" min={0} max={999} value={form.order} onChange={(e) => setForm({ ...form, order: Number(e.target.value) })} />
        </div>
      </div>
      <div className="field">
        <label htmlFor="series-description">系列简介</label>
        <textarea id="series-description" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} placeholder="这个系列会讲什么，适合谁阅读。" required />
      </div>
      <div className="field">
        <label htmlFor="series-cover">封面路径（可选）</label>
        <input id="series-cover" value={form.cover} onChange={(e) => setForm({ ...form, cover: e.target.value })} placeholder="/media/reading-cover.jpg" />
      </div>
      <label className="form-check">
        <input type="checkbox" checked={form.featured} onChange={(e) => setForm({ ...form, featured: e.target.checked })} />
        在连载列表中标记为精选
      </label>

      {error && <p className="form-error" role="alert">{error}</p>}
      {saved && <p className="form-success" role="status">{saved}</p>}
      <div className="form-actions">
        <button type="submit" className="btn btn-primary" disabled={saving}>{saving ? "保存中…" : isNew ? "创建系列" : "保存修改"}</button>
        <Link href="/admin/reading" className="btn btn-secondary">返回列表</Link>
      </div>
    </form>
  );
}
