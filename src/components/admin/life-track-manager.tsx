"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import type { LifeTrack } from "@/lib/life-track";

const blank: LifeTrack = { id: "", date: new Date().toISOString().slice(0, 10), title: "", place: "", latitude: null, longitude: null, category: "生活", summary: "", detail: "", published: true };

export function LifeTrackManager({ entries }: { entries: LifeTrack[] }) {
  const router = useRouter();
  const [form, setForm] = useState(blank);
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  async function save(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault(); setBusy(true); setMessage("");
    const id = form.id || `${form.date}-${crypto.randomUUID().slice(0, 8)}`;
    try {
      const response = await fetch("/api/admin/life-track", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ...form, id }) });
      if (!response.ok) throw new Error("保存失败，请检查日期和内容长度");
      setForm(blank); setMessage("记录已保存"); router.refresh();
    } catch (error) { setMessage(error instanceof Error ? error.message : "保存失败"); }
    finally { setBusy(false); }
  }
  async function remove(id: string) {
    if (!window.confirm("确定删除这条轨迹记录吗？")) return;
    const response = await fetch("/api/admin/life-track", { method: "DELETE", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id }) });
    if (response.ok) router.refresh(); else setMessage("删除失败");
  }
  return <div className="life-admin">
    <form className="admin-card admin-form" onSubmit={save}>
      <h2>添加一条生活轨迹</h2>
      <div className="life-form-grid">
        <div className="field"><label htmlFor="track-date">日期</label><input id="track-date" type="date" required value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} /></div>
        <div className="field"><label htmlFor="track-place">地点</label><input id="track-place" value={form.place} placeholder="例如 银川·阅海公园" onChange={(e) => setForm({ ...form, place: e.target.value })} /></div>
        <div className="field"><label htmlFor="track-coordinates">地图坐标（纬度, 经度）</label><input id="track-coordinates" inputMode="decimal" placeholder="38.4872, 106.2309" value={form.latitude == null ? "" : `${form.latitude}, ${form.longitude ?? ""}`} onChange={(e) => { const [lat, lon] = e.target.value.split(",").map((part) => part.trim()); setForm({ ...form, latitude: lat && Number.isFinite(Number(lat)) ? Number(lat) : null, longitude: lon && Number.isFinite(Number(lon)) ? Number(lon) : null }); }} /></div>
        <div className="field"><label htmlFor="track-category">分类</label><select id="track-category" value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value as LifeTrack["category"] })}>{["生活", "旅行", "工作", "学习", "纪念"].map((item) => <option key={item}>{item}</option>)}</select></div>
        <div className="field"><label htmlFor="track-title">事件标题</label><input id="track-title" required maxLength={120} value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} /></div>
      </div>
      <div className="field"><label htmlFor="track-summary">简短记录</label><textarea id="track-summary" required maxLength={500} value={form.summary} onChange={(e) => setForm({ ...form, summary: e.target.value })} /></div>
      <div className="field"><label htmlFor="track-detail">详细内容（可选）</label><textarea id="track-detail" maxLength={5000} value={form.detail} onChange={(e) => setForm({ ...form, detail: e.target.value })} /></div>
      <label className="field inline-check"><input type="checkbox" checked={form.published} onChange={(e) => setForm({ ...form, published: e.target.checked })} />公开展示</label>
      <div className="admin-nav"><button className="btn btn-primary" disabled={busy}>{busy ? "保存中…" : "保存轨迹"}</button>{message && <span role="status">{message}</span>}</div>
    </form>
    <div className="admin-card"><h2>已有记录 · {entries.length}</h2>{entries.length ? entries.map((entry) => <div className="life-admin-row" key={entry.id}><div><strong>{entry.title}</strong><p>{entry.date} · {entry.place || "未填写地点"} · {entry.category} · {entry.published ? "公开" : "草稿"}</p></div><button className="btn btn-secondary btn-sm" onClick={() => remove(entry.id)}>删除</button></div>) : <p className="admin-subtitle">还没有轨迹记录，添加后会按时间展示。</p>}</div>
  </div>;
}
