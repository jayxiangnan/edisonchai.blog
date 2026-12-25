"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import type { LifeTrack } from "@/lib/life-track";
import { locatePlace } from "@/lib/life-map-places";

type Region = { id: string; name: string };
async function regions(parent: string, signal: AbortSignal): Promise<Region[]> {
  const response = await fetch(`/api/admin/regions?parent=${parent}`, { signal, cache: "no-store" });
  if (!response.ok) throw new Error("地区加载失败，请重新登录或刷新");
  return response.json();
}

const blank: LifeTrack = { id: "", date: new Date().toISOString().slice(0, 10), title: "", place: "", latitude: null, longitude: null, category: "生活", summary: "", detail: "", published: true };

export function LifeTrackManager({ entries }: { entries: LifeTrack[] }) {
  const router = useRouter();
  const [form, setForm] = useState(blank);
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [latitude, setLatitude] = useState("");
  const [longitude, setLongitude] = useState("");
  const [provinces, setProvinces] = useState<Region[]>([]);
  const [cities, setCities] = useState<Region[]>([]);
  const [districts, setDistricts] = useState<Region[]>([]);
  const [province, setProvince] = useState("");
  const [city, setCity] = useState("");
  const [district, setDistrict] = useState("");
  const [regionError, setRegionError] = useState("");
  useEffect(() => {
    const controller = new AbortController();
    regions("86", controller.signal).then(setProvinces).catch(error => {
      if (!controller.signal.aborted) setRegionError(error.message);
    });
    return () => controller.abort();
  }, []);
  useEffect(() => {
    const controller = new AbortController();
    if (province) regions(province, controller.signal).then(setCities).catch(error => {
      if (!controller.signal.aborted) setRegionError(error.message);
    });
    return () => controller.abort();
  }, [province]);
  useEffect(() => {
    const controller = new AbortController();
    if (city) regions(city, controller.signal).then(setDistricts).catch(error => {
      if (!controller.signal.aborted) setRegionError(error.message);
    });
    return () => controller.abort();
  }, [city]);
  function changeProvince(id: string) {
    setProvince(id); setCity(""); setDistrict(""); setCities([]); setDistricts([]); setRegionError("");
  }
  function changeCity(id: string) {
    setCity(id); setDistrict(""); setDistricts([]); setRegionError("");
  }
  function edit(entry: LifeTrack) {
    const prefix = [entry.province, entry.city === "市辖区" ? undefined : entry.city, entry.district].filter(Boolean).join("·");
    setForm({ ...entry, place: prefix && entry.place.startsWith(prefix) ? entry.place.slice(prefix.length).replace(/^·/, "") : entry.place });
    changeProvince("");
    // Existing records retain their original place until a new region is selected.
    if (entry.province) {
      const controller = new AbortController();
      regions("86", controller.signal).then(async list => {
        const p = list.find(r => r.name === entry.province);
        if (!p) return;
        setProvince(p.id);
        const cs = await regions(p.id, controller.signal);
        const c = cs.find(r => r.name === entry.city);
        if (c) {
          setCity(c.id);
          const ds = await regions(c.id, controller.signal);
          setDistrict(ds.find(r => r.name === entry.district)?.id || "");
        }
      }).catch(() => setRegionError("地区加载失败"));
    }
    setLatitude(entry.latitude?.toString() ?? "");
    setLongitude(entry.longitude?.toString() ?? "");
    setMessage("");
    document.getElementById("track-date")?.focus();
  }
  function resetForm() {
    setForm(blank); setLatitude(""); setLongitude(""); changeProvince("");
  }
  async function save(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault(); setBusy(true); setMessage("");
    const p = provinces.find(r => r.id === province)?.name;
    const c = cities.find(r => r.id === city)?.name;
    const d = districts.find(r => r.id === district)?.name;
    const place = [p, c === "市辖区" ? undefined : c, d, form.place.trim()].filter(Boolean).join("·").slice(0, 120);
    const lat = latitude.trim() === "" ? null : Number(latitude);
    const lon = longitude.trim() === "" ? null : Number(longitude);
    if (!place || (lat === null) !== (lon === null) ||
      (lat !== null && (!Number.isFinite(lat) || lat < 18 || lat > 54)) ||
      (lon !== null && (!Number.isFinite(lon) || lon < 73 || lon > 135.5))) {
      setBusy(false); setMessage("请填写地点。自定义坐标需同时填写有效的纬度和经度。"); return;
    }
    if (!locatePlace(place, lon, lat)) {
      setBusy(false); setMessage("未识别该地点，请填写纬度和经度以显示在地图上。"); return;
    }
    const id = form.id || `${form.date}-${crypto.randomUUID().slice(0, 8)}`;
    try {
      const response = await fetch("/api/admin/life-track", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ...form, id, place, province: p, city: c, district: d, latitude: lat, longitude: lon }) });
      if (!response.ok) {
        const result = await response.json().catch(() => ({}));
        throw new Error(response.status === 401 ? "登录已过期，请重新登录" : result.error || "保存失败，请检查填写内容");
      }
      const result = await response.json();
      if (!result.ok) throw new Error("保存失败，请重试");
      resetForm(); setMessage(form.published ? (form.id ? "修改成功，首页已更新" : "添加成功，已同步至首页") : "保存成功，草稿不会显示在首页"); router.refresh();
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
      <h2>{form.id ? "编辑生活轨迹" : "添加一条生活轨迹"}</h2>
      <p className="admin-subtitle">填写地点、日期和事件后保存。选择省市区后可补充具体地点。常见城市会自动定位，未识别地点请填写经纬度。勾选公开展示后，记录会出现在首页时间线和地图上。</p>
      <div className="life-form-grid">
        <div className="field"><label htmlFor="track-date">日期</label><input id="track-date" type="date" required value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} /></div>
        <div className="field"><label htmlFor="track-province">省 / 自治区 / 直辖市</label><select id="track-province" value={province} onChange={e => changeProvince(e.target.value)}><option value="">选择省份</option>{provinces.map(r => <option key={r.id} value={r.id}>{r.name}</option>)}</select></div>
        <div className="field"><label htmlFor="track-city">市 / 自治州</label><select id="track-city" value={city} disabled={!province} onChange={e => changeCity(e.target.value)}><option value="">选择城市</option>{cities.map(r => <option key={r.id} value={r.id}>{r.name}</option>)}</select></div>
        <div className="field"><label htmlFor="track-district">区 / 县（可选）</label><select id="track-district" value={district} disabled={!city} onChange={e => setDistrict(e.target.value)}><option value="">选择区县</option>{districts.map(r => <option key={r.id} value={r.id}>{r.name}</option>)}</select></div>
        <div className="field"><label htmlFor="track-place">地点补充（可选）</label><input id="track-place" maxLength={120} value={form.place} placeholder="选择地区后可填写具体地点" onChange={e => setForm({ ...form, place: e.target.value })} /></div>
        {regionError && <p role="alert">{regionError}</p>}
        <div className="field"><label htmlFor="track-latitude">纬度（可选）</label><input id="track-latitude" type="number" step="any" min="-60" max="85" placeholder="例如 37.9283" value={latitude} onChange={(e) => setLatitude(e.target.value)} /></div>
        <div className="field"><label htmlFor="track-longitude">经度（可选）</label><input id="track-longitude" type="number" step="any" min="-180" max="180" placeholder="例如 102.6380" value={longitude} onChange={(e) => setLongitude(e.target.value)} /></div>
        <div className="field"><label htmlFor="track-category">分类</label><select id="track-category" value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value as LifeTrack["category"] })}>{["生活", "旅行", "工作", "学习", "纪念"].map((item) => <option key={item}>{item}</option>)}</select></div>
        <div className="field"><label htmlFor="track-title">事件标题</label><input id="track-title" required maxLength={120} value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} /></div>
      </div>
      <div className="field"><label htmlFor="track-summary">简短记录</label><textarea id="track-summary" required maxLength={500} value={form.summary} onChange={(e) => setForm({ ...form, summary: e.target.value })} /></div>
      <div className="field"><label htmlFor="track-detail">详细内容（可选）</label><textarea id="track-detail" maxLength={5000} value={form.detail} onChange={(e) => setForm({ ...form, detail: e.target.value })} /></div>
      <label className="field inline-check"><input type="checkbox" checked={form.published} onChange={(e) => setForm({ ...form, published: e.target.checked })} />公开展示</label>
      <div className="admin-nav"><button className="btn btn-primary" disabled={busy}>{busy ? "保存中…" : "保存轨迹"}</button>{form.id && <button type="button" className="btn btn-secondary" onClick={resetForm}>取消编辑</button>}{message && <span role="status">{message}</span>}</div>
    </form>
    <div className="admin-card"><h2>已有记录 · {entries.length}</h2>{entries.length ? entries.map((entry) => <div className="life-admin-row" key={entry.id}><div><strong>{entry.title}</strong><p>{entry.date} · {entry.place || "未填写地点"} · {entry.category} · {entry.published ? "公开" : "草稿"}</p></div><div className="admin-nav"><button className="btn btn-secondary btn-sm" onClick={() => edit(entry)}>编辑</button><button className="btn btn-secondary btn-sm" onClick={() => remove(entry.id)}>删除</button></div></div>) : <p className="admin-subtitle">还没有轨迹记录，添加后会按时间展示。</p>}</div>
  </div>;
}
