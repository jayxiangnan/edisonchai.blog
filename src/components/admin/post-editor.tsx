"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import type { Article } from "@/lib/content/types";
import { DeletePostButton } from "./delete-post-button";
import { MarkdownEditor } from "./markdown-editor";

type NoticeKind = "draft" | "published";

type SavedNotice = {
  kind: NoticeKind;
  text: string;
  href: string;
  linkLabel: string;
  external?: boolean;
  previewHref?: string;
};

type Props = {
  initial: Article;
  categories: string[];
  isNew: boolean;
  savedNotice?: NoticeKind | null;
  section?: "posts" | "news";
};

function noticeFor(kind: NoticeKind, slug: string): SavedNotice {
  return kind === "draft"
    ? {
        kind,
        text: "草稿已保存",
        href: "/admin?status=draft",
        linkLabel: "查看草稿箱",
        previewHref: `/admin/preview/${encodeURIComponent(slug)}`,
      }
    : {
        kind,
        text: "文章已发布",
        href: `/blog/${encodeURIComponent(slug)}`,
        linkLabel: "查看文章",
        external: true,
      };
}

export function PostEditor({ initial, categories, isNew, savedNotice, section = "posts" }: Props) {
  const router = useRouter();
  const [form, setForm] = useState<Article>(initial);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState<SavedNotice | null>(() =>
    savedNotice ? noticeFor(savedNotice, initial.slug) : null,
  );

  function set<K extends keyof Article>(key: K, value: Article[K]) {
    setForm((prev) => ({ ...prev, [key]: value }));
    if (saved) setSaved(null);
  }

  async function save(draft: boolean) {
    setSaving(true);
    setError("");
    setSaved(null);
    try {
      const res = await fetch(`/api/admin/${section}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...form, draft, isNew }),
      });
      if (!res.ok) {
        const data = (await res.json()) as { error?: string };
        setError(data.error ?? "保存失败");
        return;
      }
      const data = (await res.json()) as { slug: string };
      if (isNew) {
        // 新建：跳到规范化后的编辑页，并通过 query 带回保存反馈
        router.push(`/admin/${section}/${encodeURIComponent(data.slug)}?saved=${draft ? "draft" : "published"}`);
      } else {
        // 编辑：留在当前页，显示带快捷入口的反馈并刷新服务端数据
        setSaved(noticeFor(draft ? "draft" : "published", data.slug));
        router.refresh();
      }
    } catch {
      setError("网络错误");
    } finally {
      setSaving(false);
    }
  }

  const stateLabel = isNew ? "新建" : form.draft ? "草稿" : "已发布";
  const stateClass = isNew ? "new" : form.draft ? "draft" : "published";

  return (
    <div className="admin-form">
      <div className="form-state">
        <span className={`badge ${stateClass}`}>{stateLabel}</span>
        <span className="form-state-text">
          {isNew ? "尚未创建 · 保存后进入编辑状态" : `正在编辑 · ${form.slug}`}
        </span>
        {!isNew && (
          <Link
            href={
              form.draft
                ? `/admin/preview/${encodeURIComponent(form.slug)}`
                : `/${section === "news" ? "news" : "blog"}/${encodeURIComponent(form.slug)}`
            }
            {...(form.draft ? {} : { target: "_blank", rel: "noreferrer" })}
            className="form-state-link"
          >
            {form.draft ? "预览草稿 ↗" : "查看线上文章 ↗"}
          </Link>
        )}
      </div>

      <div className="form-row">
        <div className="field"><label htmlFor="title">标题</label><input id="title" value={form.title} onChange={(e) => set("title", e.target.value)} /></div>
        <div className="field"><label htmlFor="slug">Slug</label><input id="slug" value={form.slug} onChange={(e) => set("slug", e.target.value)} disabled={!isNew} /></div>
      </div>
      <div className="field"><label htmlFor="description">摘要</label><textarea id="description" value={form.description} onChange={(e) => set("description", e.target.value)} /></div>
      <div className="form-row">
        <div className="field"><label htmlFor="date">日期</label><input id="date" type="date" value={form.date} onChange={(e) => set("date", e.target.value)} /></div>
        <div className="field"><label htmlFor="category">分类</label><select id="category" value={form.category} onChange={(e) => set("category", e.target.value)}>{categories.map((c) => <option key={c} value={c}>{c}</option>)}</select></div>
      </div>
      <div className="form-row">
        <div className="field"><label htmlFor="tags">标签（逗号分隔）</label><input id="tags" value={form.tags.join(", ")} onChange={(e) => set("tags", e.target.value.split(/[,，]/).map((x) => x.trim()).filter(Boolean))} /></div>
        <div className="field"><label htmlFor="cover">封面路径</label><input id="cover" value={form.cover ?? ""} onChange={(e) => set("cover", e.target.value || undefined)} placeholder="/media/xxx.jpg" /></div>
      </div>
      <div className="form-row">
        <div className="field"><label htmlFor="coverAlt">封面描述（alt）</label><input id="coverAlt" value={form.coverAlt ?? ""} onChange={(e) => set("coverAlt", e.target.value || undefined)} /></div>
        <div className="field"><label htmlFor="readingTime">阅读时长（分钟）</label><input id="readingTime" type="number" min={1} value={form.readingTime} onChange={(e) => set("readingTime", Number(e.target.value))} /></div>
      </div>
      <div className="field">
        <label>正文（Markdown）</label>
        <MarkdownEditor value={form.body} onChange={(v) => set("body", v)} />
      </div>
      {section === "news" && <div className="field">
        <label>媒体附件</label>
        {form.media.map((media, index) => <div className="form-row" key={index}>
          <select aria-label="媒体类型" value={media.type} onChange={(e) => set("media", form.media.map((m, i) => i === index ? { ...m, type: e.target.value as typeof m.type } : m))}>
            <option value="image">图片</option><option value="audio">音频</option><option value="video">视频</option>
          </select>
          <input aria-label="媒体路径" placeholder="从媒体库复制路径" value={media.src} onChange={(e) => set("media", form.media.map((m, i) => i === index ? { ...m, src: e.target.value } : m))} />
          <input aria-label="媒体说明" placeholder="媒体说明" value={media.alt} onChange={(e) => set("media", form.media.map((m, i) => i === index ? { ...m, alt: e.target.value } : m))} />
          <button type="button" onClick={() => set("media", form.media.filter((_, i) => i !== index))}>移除</button>
        </div>)}
        <button type="button" className="btn btn-secondary" onClick={() => set("media", [...form.media, { type: "image", src: "", alt: "" }])}>添加媒体附件</button>
      </div>}
      {error && <p className="form-error" role="alert">{error}</p>}
      {saved && (
        <div className="form-success" role="status" aria-live="polite">
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20 6L9 17l-5-5" /></svg>
          <span>{saved.text}</span>
          <Link
            href={saved.href}
            className="form-success-link"
            {...(saved.external ? { target: "_blank", rel: "noreferrer" } : {})}
          >
            {saved.linkLabel} {saved.external ? "↗" : "→"}
          </Link>
          {saved.previewHref && (
            <Link href={saved.previewHref} className="form-success-link">预览草稿 ↗</Link>
          )}
          <button type="button" className="form-success-close" onClick={() => setSaved(null)} aria-label="关闭提示">×</button>
        </div>
      )}
      <div className="form-actions">
        <button className="btn btn-primary" onClick={() => save(false)} disabled={saving}>
          {saving ? "保存中…" : isNew ? "发布文章" : "保存并发布"}
        </button>
        <button className="btn btn-secondary" onClick={() => save(true)} disabled={saving}>
          {saving ? "保存中…" : isNew ? "保存草稿" : "更新草稿"}
        </button>
        <Link href="/admin" className="btn btn-ghost">退出编辑</Link>
        {!isNew && <DeletePostButton slug={form.slug} title={form.title} variant="button" redirectTo={section === "news" ? "/admin/news" : "/admin"} endpoint={`/api/admin/${section}`} noun={section === "news" ? "资讯" : "文章"} />}
      </div>
    </div>
  );
}
