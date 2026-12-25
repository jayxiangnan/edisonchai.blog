"use client";
import { useRef, useState, type FormEvent } from "react";
import type { ManagedMeme } from "@/lib/memes/rights";

export function MemeManager({ initial }: { initial: ManagedMeme[] }) {
  const [items, setItems] = useState(initial);
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [prompt, setPrompt] = useState("");
  const [preview, setPreview] = useState("");
  const formRef = useRef<HTMLFormElement>(null);
  async function generate() {
    if (!prompt.trim()) return;
    setBusy(true); setMessage("");
    try {
      const res = await fetch("/api/admin/memes/generate", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ prompt }) });
      if (!res.ok) throw new Error((await res.json()).error || "生成失败");
      const blob = await res.blob();
      const file = new File([blob], "ai-sticker.png", { type: "image/png" });
      const transfer = new DataTransfer(); transfer.items.add(file);
      const input = formRef.current?.elements.namedItem("file") as HTMLInputElement | null;
      if (input) input.files = transfer.files;
      if (preview) URL.revokeObjectURL(preview);
      setPreview(URL.createObjectURL(blob));
      setMessage("生成完成，请填写来源与授权信息后保存草稿。");
    } catch (e) { setMessage(e instanceof Error ? e.message : "生成失败"); }
    finally { setBusy(false); }
  }
  async function refresh() {
    const res = await fetch("/api/admin/memes", { cache: "no-store" });
    if (res.ok) setItems((await res.json()).items);
  }
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    setBusy(true); setMessage("");
    try {
      const res = await fetch("/api/admin/memes", { method: "POST", body: data });
      const result = await res.json();
      if (!res.ok) throw new Error(result.error);
      form.reset(); if (preview) URL.revokeObjectURL(preview); setPreview(""); await refresh(); setMessage("已保存为草稿，请核实授权后发布。");
    } catch (e) { setMessage(e instanceof Error ? e.message : "保存失败"); }
    finally { setBusy(false); }
  }
  async function change(id: string, status: "published" | "withdrawn") {
    setBusy(true); setMessage("");
    try {
      const res = await fetch("/api/admin/memes", { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id, status }) });
      const result = await res.json();
      if (!res.ok) throw new Error(result.error);
      await refresh(); setMessage(status === "published" ? "已发布。" : "已下架。");
    } catch (e) { setMessage(e instanceof Error ? e.message : "操作失败"); }
    finally { setBusy(false); }
  }
  return <>
    <section className="admin-card meme-manager-form">
      <h2>AI 原创插画</h2>
      <label>描述画面<textarea value={prompt} maxLength={500} onChange={e => setPrompt(e.target.value)} placeholder="例如：困得趴在桌上的圆脸小熊" /></label>
      <button type="button" className="btn btn-secondary" disabled={busy || !prompt.trim()} onClick={() => void generate()}>生成图片（消耗 API 额度）</button>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      {preview && <img src={preview} alt="生成预览" width={160} height={160} />}
    </section>
    <form ref={formRef} className="admin-card meme-manager-form" onSubmit={submit}>
      <h2>新增授权素材</h2>
      <label>图片（PNG、JPG、WebP、GIF，≤5 MB）<input name="file" type="file" accept="image/png,image/jpeg,image/webp,image/gif" required /></label>
      <label>名称<input name="title" required maxLength={80} /></label>
      <label>关键词（逗号分隔）<input name="tags" maxLength={400} /></label>
      <label>分类<select name="category">{["原创","影视","动物","情绪","日常"].map(c => <option key={c}>{c}</option>)}</select></label>
      <label>作者或权利人<input name="author" required maxLength={100} /></label>
      <label>来源<input name="source" required maxLength={500} placeholder="原创、授权方或来源地址" /></label>
      <label>授权凭证说明<textarea name="evidence" required maxLength={1000} placeholder="合同编号、授权范围及凭证存放位置" /></label>
      <label>授权到期日（含当日，留空表示无期限）<input name="expiresAt" type="date" /></label>
      <fieldset><legend>已核实的授权范围</legend>
        <label><input name="display" type="checkbox" required /> 公开展示</label>
        <label><input name="edit" type="checkbox" /> 修改字幕</label>
        <label><input name="download" type="checkbox" /> 下载及复制</label>
      </fieldset>
      <button className="btn btn-primary" disabled={busy}>保存草稿</button>
    </form>
    {message && <p role="status">{message}</p>}
    <section className="admin-card"><h2>素材记录</h2>
      {!items.length && <p>暂无授权素材。</p>}
      {items.map(item => <div className="meme-manager-item" key={item.id}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={`/api/memes/media/${item.id}`} alt="" />
        <div><strong>{item.title}</strong><p>{item.author} · {item.status} · {item.expiresAt || "无到期日"}</p>
          <p>{item.evidence}</p><p>展示 {item.display ? "✓" : "×"} · 编辑 {item.edit ? "✓" : "×"} · 下载 {item.download ? "✓" : "×"}</p></div>
        <button className="btn btn-secondary" disabled={busy} onClick={() => void change(item.id, item.status === "published" ? "withdrawn" : "published")}>
          {item.status === "published" ? "下架" : "发布"}
        </button>
      </div>)}
    </section>
  </>;
}
