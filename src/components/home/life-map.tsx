import type { CSSProperties } from "react";
import type { LifeTrack } from "@/lib/life-track";

const mapBounds = { west: 104, east: 108, south: 36.8, north: 40.2 };
const yinchuan = { latitude: 38.4872, longitude: 106.2309 };

function point(latitude: number, longitude: number) {
  return {
    left: `${((longitude - mapBounds.west) / (mapBounds.east - mapBounds.west)) * 100}%`,
    top: `${((mapBounds.north - latitude) / (mapBounds.north - mapBounds.south)) * 100}%`,
  };
}

function inBounds(entry: LifeTrack) {
  return entry.latitude != null && entry.longitude != null && entry.latitude >= mapBounds.south && entry.latitude <= mapBounds.north && entry.longitude >= mapBounds.west && entry.longitude <= mapBounds.east;
}

export function LifeMap({ entries }: { entries: LifeTrack[] }) {
  const mapped = entries.filter(inBounds);
  return (
    <div className="life-map-layout">
      <div className="life-map" role="group" aria-label={`以银川为中心的生活轨迹地图，当前记录 ${entries.length} 条，地图标记 ${mapped.length} 处`}>
        <svg className="life-map-art" viewBox="0 0 800 460" preserveAspectRatio="none" aria-hidden="true">
          <defs>
            <pattern id="life-map-grid" width="42" height="42" patternUnits="userSpaceOnUse"><path d="M42 0H0V42" fill="none" stroke="currentColor" strokeOpacity=".09" strokeWidth="1" /></pattern>
            <linearGradient id="life-river" x1="0" y1="0" x2="1" y2="1"><stop stopColor="var(--accent)" stopOpacity=".03"/><stop offset=".48" stopColor="var(--accent)" stopOpacity=".28"/><stop offset="1" stopColor="var(--accent)" stopOpacity=".05"/></linearGradient>
          </defs>
          <rect width="800" height="460" fill="url(#life-map-grid)" />
          <path d="M-40 315C75 280 82 360 175 327s113-143 210-118 121 115 221 66 112-118 235-90" fill="none" stroke="url(#life-river)" strokeWidth="26" />
          <path d="M-40 315C75 280 82 360 175 327s113-143 210-118 121 115 221 66 112-118 235-90" fill="none" stroke="var(--accent)" strokeOpacity=".46" strokeWidth="1.5" strokeDasharray="4 7" />
          <path d="M25 92 180 137 284 87 410 145 520 88 681 145 772 102M70 408 188 352 325 389 447 336 584 390 724 342" fill="none" stroke="currentColor" strokeOpacity=".12" strokeWidth="1" />
          <text x="28" y="32" fill="currentColor" opacity=".5" fontSize="11" letterSpacing="2">NINGXIA · YINCHUAN</text>
          <text x="30" y="440" fill="currentColor" opacity=".5" fontSize="10">104°E</text><text x="724" y="440" fill="currentColor" opacity=".5" fontSize="10">108°E</text>
        </svg>
        <div className="life-map-city" style={point(yinchuan.latitude, yinchuan.longitude) as CSSProperties}><span />银川</div>
        {mapped.map((entry) => <a key={entry.id} className="life-map-pin" style={point(entry.latitude!, entry.longitude!) as CSSProperties} href={`#life-${encodeURIComponent(entry.id)}`} aria-label={`${entry.place || "地点"}：${entry.title}`}><span /></a>)}
        <div className="life-map-legend"><i /> 银川生活中心 <span>{entries.length} 条记录 · {mapped.length} 个地图标记</span></div>
      </div>
      <div className="life-map-feed">
        {entries.length ? entries.slice(0, 5).map((entry) => <article className="life-map-event" id={`life-${entry.id}`} key={entry.id}><time dateTime={entry.date}>{entry.date}</time><div><span className="life-map-event-place">{entry.place || "地点待补充"} · {entry.category}</span><h3>{entry.title}</h3><p>{entry.summary}</p></div></article>) : <div className="life-map-empty"><span className="life-map-empty-mark">38°29′N<br/>106°14′E</span><h3>从银川开始，记录走过的地方</h3><p>添加地点坐标后会出现在地图上，也可以把值得记下来的事件留在时间线上。</p></div>}
      </div>
    </div>
  );
}
