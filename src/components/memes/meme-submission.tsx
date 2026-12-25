"use client";
import { useState, type FormEvent } from "react";
export function MemeSubmission() {
  const [status, setStatus] = useState("");
  const [busy, setBusy] = useState(false);
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    setBusy(true); setStatus("");
    try {
      const res = await fetch("/api/memes/submit", { method: "POST", body: new FormData(form) });
      const result = await res.json();
      if (!res.ok) throw new Error(result.error);
      form.reset(); setStatus("投稿已收到，审核通过后才会公开。");
    } catch (e) { setStatus(e instanceof Error ? e.message : "投稿失败"); }
    finally { setBusy(false); }
  }
  return <details className="admin-card meme-submission">
    <summary>投稿原创表情</summary>
    <form className="meme-manager-form" onSubmit={submit}>
      <label>图片<input name="file" type="file" accept="image/png,image/jpeg,image/webp,image/gif" required /></label>
      <label>作品名称<input name="title" required maxLength={80} /></label>
      <label>关键词<input name="tags" maxLength={400} placeholder="用逗号分隔" /></label>
      <label>分类<select name="category">{["原创","动物","情绪","日常","影视"].map(c => <option key={c}>{c}</option>)}</select></label>
      <label>作者或权利人<input name="author" required maxLength={100} /></label>
      <label>来源<input name="source" required maxLength={500} /></label>
      <label>授权说明<textarea name="evidence" required maxLength={1000} placeholder="说明你拥有的权利及授权依据，请勿填写敏感个人信息" /></label>
      <fieldset><legend>授权范围</legend>
        <label><input name="consent" type="checkbox" required /> 我有权投稿并同意本站公开展示</label>
        <label><input name="edit" type="checkbox" /> 允许用户添加字幕</label>
        <label><input name="download" type="checkbox" /> 允许用户下载及复制</label>
      </fieldset>
      <button className="btn btn-primary" disabled={busy}>提交审核</button>
      {status && <p role="status">{status}</p>}
    </form>
  </details>;
}
