"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import type { Project } from "@/lib/projects";
import { PROJECT_STATUSES, PROJECT_TYPES } from "@/lib/projects";
import { DeleteProjectButton } from "./delete-post-button";

type FormState = {
  title: string;
  slug: string;
  summary: string;
  detail: string;
  type: Project["type"];
  status: Project["details"] extends { status?: infer S } ? NonNullable<S> : string;
  technologies: string;
  background: string;
  problem: string;
  approach: string;
  contribution: string;
  repositoryUrl: string;
  demoUrl: string;
  articleUrl: string;
  featured: boolean;
  order: number;
};

type Props = {
  initial: Project;
  isNew: boolean;
  savedNotice?: boolean;
};

function toForm(project: Project): FormState {
  return {
    title: project.title,
    slug: project.slug,
    summary: project.summary,
    detail: project.detail,
    type: project.type,
    status: project.details?.status ?? "持续维护",
    technologies: project.technologies.join(", "),
    background: project.details?.background ?? "",
    problem: project.details?.problem ?? "",
    approach: project.details?.approach ?? "",
    contribution: project.details?.contribution ?? "",
    repositoryUrl: project.repositoryUrl ?? "",
    demoUrl: project.demoUrl ?? "",
    articleUrl: project.articleUrl ?? "",
    featured: project.featured,
    order: project.order,
  };
}

export function ProjectEditor({ initial, isNew, savedNotice }: Props) {
  const router = useRouter();
  const [form, setForm] = useState<FormState>(() => toForm(initial));
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(Boolean(savedNotice));

  function set<K extends keyof FormState>(key: K, value: FormState[K]) {
    setForm((prev) => ({ ...prev, [key]: value }));
    if (saved) setSaved(false);
  }

  async function save() {
    setSaving(true);
    setError("");
    setSaved(false);
    try {
      const res = await fetch("/api/admin/projects", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...form,
          technologies: form.technologies.split(/[,，]/).map((x) => x.trim()).filter(Boolean),
          isNew,
        }),
      });
      if (!res.ok) {
        const data = (await res.json()) as { error?: string };
        setError(data.error ?? "保存失败");
        return;
      }
      const data = (await res.json()) as { slug: string };
      if (isNew) {
        router.push(`/admin/projects/${encodeURIComponent(data.slug)}?saved=1`);
      } else {
        setSaved(true);
        router.refresh();
      }
    } catch {
      setError("网络错误");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="admin-form">
      <div className="form-state">
        <span className={`badge ${isNew ? "new" : "published"}`}>{isNew ? "新建" : "编辑中"}</span>
        <span className="form-state-text">
          {isNew ? "尚未创建 · 保存后进入编辑状态" : `正在编辑 · ${form.slug}`}
        </span>
        {!isNew && (
          <Link href={`/projects/${encodeURIComponent(form.slug)}`} target="_blank" rel="noreferrer" className="form-state-link">
            查看项目 ↗
          </Link>
        )}
      </div>

      <div className="form-row">
        <div className="field"><label htmlFor="title">标题</label><input id="title" value={form.title} onChange={(e) => set("title", e.target.value)} /></div>
        <div className="field"><label htmlFor="slug">Slug</label><input id="slug" value={form.slug} onChange={(e) => set("slug", e.target.value)} disabled={!isNew} /></div>
      </div>
      <div className="field"><label htmlFor="summary">一句话简介</label><textarea id="summary" value={form.summary} onChange={(e) => set("summary", e.target.value)} /></div>
      <div className="field"><label htmlFor="detail">项目概览</label><textarea id="detail" value={form.detail} onChange={(e) => set("detail", e.target.value)} /></div>
      <div className="form-row">
        <div className="field">
          <label htmlFor="type">类型</label>
          <select id="type" value={form.type} onChange={(e) => set("type", e.target.value as Project["type"])}>
            {PROJECT_TYPES.map((type) => <option key={type} value={type}>{type}</option>)}
          </select>
        </div>
        <div className="field">
          <label htmlFor="status">状态</label>
          <select id="status" value={form.status} onChange={(e) => set("status", e.target.value as FormState["status"])}>
            {PROJECT_STATUSES.map((status) => <option key={status} value={status}>{status}</option>)}
          </select>
        </div>
      </div>
      <div className="form-row">
        <div className="field"><label htmlFor="technologies">技术栈（逗号分隔）</label><input id="technologies" value={form.technologies} onChange={(e) => set("technologies", e.target.value)} /></div>
        <div className="field"><label htmlFor="order">排序（数字越小越靠前）</label><input id="order" type="number" min={0} value={form.order} onChange={(e) => set("order", Number(e.target.value))} /></div>
      </div>

      <div className="field"><label htmlFor="background">背景</label><textarea id="background" value={form.background} onChange={(e) => set("background", e.target.value)} /></div>
      <div className="field"><label htmlFor="problem">问题</label><textarea id="problem" value={form.problem} onChange={(e) => set("problem", e.target.value)} /></div>
      <div className="field"><label htmlFor="approach">做法</label><textarea id="approach" value={form.approach} onChange={(e) => set("approach", e.target.value)} /></div>
      <div className="field"><label htmlFor="contribution">我的角色</label><textarea id="contribution" value={form.contribution} onChange={(e) => set("contribution", e.target.value)} /></div>

      <div className="form-row">
        <div className="field"><label htmlFor="repositoryUrl">代码仓库 URL</label><input id="repositoryUrl" value={form.repositoryUrl} onChange={(e) => set("repositoryUrl", e.target.value)} placeholder="https://github.com/..." /></div>
        <div className="field"><label htmlFor="demoUrl">在线演示 URL</label><input id="demoUrl" value={form.demoUrl} onChange={(e) => set("demoUrl", e.target.value)} placeholder="https://..." /></div>
      </div>
      <div className="form-row">
        <div className="field"><label htmlFor="articleUrl">相关文章（站内路径或 URL）</label><input id="articleUrl" value={form.articleUrl} onChange={(e) => set("articleUrl", e.target.value)} placeholder="/blog/..." /></div>
        <div className="field inline-check">
          <label htmlFor="featured">首页精选</label>
          <input id="featured" type="checkbox" checked={form.featured} onChange={(e) => set("featured", e.target.checked)} />
        </div>
      </div>

      {error && <p className="form-error" role="alert">{error}</p>}
      {saved && (
        <div className="form-success" role="status" aria-live="polite">
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20 6L9 17l-5-5" /></svg>
          <span>{isNew ? "项目已创建" : "项目已保存"}</span>
          <Link href={`/projects/${encodeURIComponent(form.slug)}`} className="form-success-link" target="_blank" rel="noreferrer">查看项目 ↗</Link>
          <button type="button" className="form-success-close" onClick={() => setSaved(false)} aria-label="关闭提示">×</button>
        </div>
      )}
      <div className="form-actions">
        <button className="btn btn-primary" onClick={save} disabled={saving}>
          {saving ? "保存中…" : isNew ? "创建项目" : "保存项目"}
        </button>
        <Link href="/admin/projects" className="btn btn-ghost">退出编辑</Link>
        {!isNew && <DeleteProjectButton slug={form.slug} title={form.title} variant="button" redirectTo="/admin/projects" />}
      </div>
    </div>
  );
}
