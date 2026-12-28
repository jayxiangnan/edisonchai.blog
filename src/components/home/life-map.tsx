"use client";

import { useEffect, useRef, useState } from "react";
import chinaMap from "@/data/china-map.json";
import { cityCoordinates, currentCity, displayMapCity, locatePlace, mapPoint, resolveMapCity, visitedCities } from "@/lib/life-map-places";
import type { LifeTrack } from "@/lib/life-track";

function placeLabels(points: { city: string; x: number; y: number }[]) {
  const boxes: { left: number; right: number; top: number; bottom: number }[] = [];
  const labels = new Map<string, { x: number; y: number; anchor: "start" | "end" }>();
  for (const point of points) {
    const w = point.city.length * 12 + 5;
    const candidates = [
      { x: 9, y: 4, anchor: "start" as const }, { x: -9, y: 4, anchor: "end" as const },
      { x: 0, y: -11, anchor: "start" as const }, { x: 0, y: 20, anchor: "start" as const },
      { x: 12, y: -15, anchor: "start" as const }, { x: -12, y: 22, anchor: "end" as const },
    ];
    for (const label of candidates) {
      const left = point.x + label.x - (label.anchor === "end" ? w : 0);
      const top = point.y + label.y - 13;
      const box = { left, right: left + w, top, bottom: top + 17 };
      if (box.left < 0 || box.right > 760 || box.top < 0 || box.bottom > 552 ||
        boxes.some(b => box.left < b.right && box.right > b.left && box.top < b.bottom && box.bottom > b.top) ||
        points.some(p => p.city !== point.city && p.x > box.left - 5 && p.x < box.right + 5 && p.y > box.top - 5 && p.y < box.bottom + 5)) continue;
      boxes.push(box);
      labels.set(point.city, label);
      break;
    }
  }
  return labels;
}

export function LifeMap({ entries }: { entries: LifeTrack[] }) {

  const locations = entries.map((entry) => {
    const coordinates = locatePlace(entry.place, entry.longitude, entry.latitude);
    const city = resolveMapCity(entry.city || "") || resolveMapCity(entry.place);
    return { entry, city, point: coordinates ? mapPoint(...coordinates) : null };
  });
  const mapped = locations.filter((item) => item.point !== null);
  const [selectedCity, setSelectedCity] = useState(currentCity);
  const [selectedEvent, setSelectedEvent] = useState<string | null>(null);
  const current = locations.find(({ entry }) => entry.id === selectedEvent);
  const selectedPlace = current ? displayMapCity(current.entry.place, current.entry.city) : selectedCity;
  const cities = [...new Set<string>([...visitedCities, ...locations.flatMap(({ city }) => city ? [city] : [])])];
  const events = locations.filter(({ entry, city, point }) => {
    if (selectedEvent) return entry.id === selectedEvent || !!(current?.point && point && point[0] === current.point[0] && point[1] === current.point[1]);
    return city === selectedCity;
  }).sort((a, b) => b.entry.date.localeCompare(a.entry.date));
  const yearGroups = [...new Set(events.map(({ entry }) => entry.date.slice(0, 4) || "未注明年份"))]
    .map(year => ({ year, items: events.filter(({ entry }) => (entry.date.slice(0, 4) || "未注明年份") === year) }));
  const coordinates = current?.point
    ? locatePlace(current.entry.place, current.entry.longitude, current.entry.latitude)
    : cityCoordinates[selectedCity];
  const formatCoordinate = (value: number, positive: string, negative: string) => {
    const absolute = Math.abs(value);
    const minutes = Math.round((absolute % 1) * 60);
    return `${Math.floor(absolute) + Math.floor(minutes / 60)}°${String(minutes % 60).padStart(2, "0")}′${value >= 0 ? positive : negative}`;
  };
  const datedYears = yearGroups.map(group => group.year).filter(year => /^\d{4}$/.test(year));
  const yearRange = datedYears.length > 1 ? `${datedYears.at(-1)} — ${datedYears[0]}` : datedYears[0];
  const dialog = useRef<HTMLDialogElement>(null);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [closing, setClosing] = useState(false);
  const closeTimer = useRef<number | null>(null);
  useEffect(() => () => {
    if (closeTimer.current !== null) window.clearTimeout(closeTimer.current);
  }, []);
  useEffect(() => {
    const element = dialog.current;
    if (!element) return;
    if (dialogOpen && !element.open) element.showModal();
    if (!dialogOpen && element.open) element.close();
  }, [dialogOpen]);
  const closeDialog = () => {
    if (closeTimer.current !== null) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      dialog.current?.close();
      return;
    }
    setClosing(true);
    closeTimer.current = window.setTimeout(() => {
      dialog.current?.close();
      closeTimer.current = null;
    }, 190);
  };
  const selectCity = (city: string) => { setSelectedCity(city); setSelectedEvent(null); setDialogOpen(true); };
  const selectEvent = (entry: LifeTrack) => { setSelectedEvent(entry.id); setDialogOpen(true); };
  const labelCities = [...new Set([...locations.flatMap(({ city }) => city ? [city] : []), ...cities])];
  const labels = placeLabels(labelCities.map(city => {
    const [x, y] = mapPoint(...cityCoordinates[city]);
    return { city, x, y };
  }));
  const routePoints = locations
    .filter(item => item.point && item.entry.date)
    .sort((a, b) => a.entry.date.localeCompare(b.entry.date))
    .map(item => item.point!)
    .filter((point, index, all) => index === 0 || point[0] !== all[index - 1][0] || point[1] !== all[index - 1][1]);

  const unmapped = locations.filter(item => !item.point);
  return (
    <>
    <div className="life-map-layout">
      <div className="life-map" aria-label="中国生活轨迹地图">
        <div className="life-map-viewport">
        <svg className="china-map-art" viewBox="0 0 780 560" role="group" aria-label="中国地图与事件地点">
          <defs>
            <pattern id="life-map-dots" width="6" height="6" patternUnits="userSpaceOnUse"><circle cx="3" cy="3" r="1.35" fill="#79a7c4" /></pattern>
            <radialGradient id="life-map-fade"><stop offset="0%" stopColor="white" /><stop offset="70%" stopColor="white" stopOpacity=".9" /><stop offset="100%" stopColor="white" stopOpacity=".35" /></radialGradient>
            <mask id="life-map-dot-mask"><rect width="760" height="760" fill="url(#life-map-fade)" /></mask>
            <clipPath id="life-map-main-extent"><rect width="780" height="560" /></clipPath>
            <clipPath id="life-map-remote-islands"><rect x="0" y="560" width="780" height="200" /></clipPath>
            <clipPath id="life-map-outline">{chinaMap.map(province => <path key={province.name} d={province.path} clipRule="evenodd" />)}</clipPath>
          </defs>

          <g clipPath="url(#life-map-main-extent)"><g clipPath="url(#life-map-outline)" mask="url(#life-map-dot-mask)" aria-hidden="true">
            <rect width="780" height="760" fill="url(#life-map-dots)" />
          </g></g>
          <g clipPath="url(#life-map-main-extent)"><g className="life-map-province-borders" aria-hidden="true">
            {chinaMap.map(province => <path key={province.name} d={province.path} fillRule="evenodd" />)}
          </g></g>
          <g className="life-map-routes" aria-hidden="true">
            {routePoints.slice(1).map((to, index) => {
              const from = routePoints[index];
              const dx = to[0] - from[0], dy = to[1] - from[1];
              const length = Math.hypot(dx, dy);
              const bend = Math.min(length * .22, 55);
              const cx = (from[0] + to[0]) / 2 + dy / length * bend;
              const cy = (from[1] + to[1]) / 2 - dx / length * bend;
              return <path key={index} d={`M${from[0]} ${from[1]} Q${cx} ${cy} ${to[0]} ${to[1]}`} />;
            })}
          </g>
          <g className="life-map-island-inset" transform="translate(655 455) scale(.35) translate(-448 -560)" aria-hidden="true">
            <g clipPath="url(#life-map-remote-islands)">
              {chinaMap.filter(p => p.name === "海南省").map(p => <path key={p.name} d={p.path} fill="url(#life-map-dots)" />)}
            </g>
          </g>
          {cities.map((city) => {
            const point = mapPoint(...cityCoordinates[city]);
            const label = labels.get(city) ?? (locations.some(item => item.city === city) ? { x: 9, y: 4, anchor: "start" as const } : undefined);
            return <g key={city} className={`china-marker city-marker${city === currentCity ? " is-current-city" : ""}${selectedCity === city && !selectedEvent ? " is-selected" : ""}`} transform={`translate(${point[0]} ${point[1]})`} role="button" tabIndex={0} aria-label={city === currentCity ? `${city}，当前所在城市` : city} aria-pressed={selectedCity === city && !selectedEvent} onClick={() => selectCity(city)} onKeyDown={(event) => { if (event.key === "Enter" || event.key === " ") { event.preventDefault(); selectCity(city); } }}>
              {city === currentCity && <g className="current-city-beacon" aria-hidden="true">
                <circle className="current-city-wave wave-one" r="18" />
                <circle className="current-city-wave wave-two" r="18" />
                <circle className="current-city-ring" r="13" />
              </g>}
              <circle className="china-marker-hit" r="11" /><circle className="china-marker-dot" r="4.5" />
              <title>{city}</title>
              {label && <text className="city-marker-label" x={label.x} y={label.y} textAnchor={label.anchor}>{city}</text>}
            </g>;
          })}
          {mapped.filter(({ city, entry }) => {
            const located = locatePlace(entry.place, entry.longitude, entry.latitude);
            return !city || !located || located[0] !== cityCoordinates[city][0] || located[1] !== cityCoordinates[city][1];
          }).map(({ entry, point }) => point && <g key={entry.id} className={`china-marker${selectedEvent === entry.id ? " is-selected" : ""}`} transform={`translate(${point[0]} ${point[1]})`} role="button" tabIndex={0} aria-label={`${displayMapCity(entry.place, entry.city)}：${entry.title}`} aria-pressed={selectedEvent === entry.id} onClick={() => selectEvent(entry)} onKeyDown={(event) => { if (event.key === "Enter" || event.key === " ") { event.preventDefault(); selectEvent(entry); } }}>
            <circle className="china-marker-hit" r="12" /><circle className="china-marker-dot" r="5" />
            <title>{displayMapCity(entry.place, entry.city)}</title>
          </g>)}
        </svg>

        </div>
        <div className="china-map-caption"><span><i className="current-city-legend" /> 当前所在</span><span><i /> 到访城市</span><span><i /> 事件地点</span><small>{cities.length} 座城市 · {mapped.length} 条事件</small></div>
        <div className="china-map-selected" role="status"><strong>{selectedPlace}</strong><span>{events.length} 条事件</span></div>
      </div>
      <dialog ref={dialog} className="life-map-dialog" data-closing={closing || undefined} aria-label="所选地点的生活时间线"
        onClose={() => { setDialogOpen(false); setClosing(false); }}
        onCancel={event => { event.preventDefault(); closeDialog(); }}
        onClick={event => { if (event.target === event.currentTarget) closeDialog(); }}>
        <button type="button" className="life-map-dialog-close" aria-label="关闭事件窗口" onClick={closeDialog}>
          <svg viewBox="0 0 20 20" width="20" height="20" fill="none" aria-hidden="true"><path d="m5.5 5.5 9 9m0-9-9 9" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" /></svg>
        </button>
      <aside className="life-map-feed">
        <div className="life-map-feed-inner">
          <header className="life-map-feed-header" aria-live="polite">
            <span className="life-map-feed-eyebrow">05 / 时间节点</span>
            <div className="life-map-place-heading">
              <h3>{selectedPlace}</h3>
              {coordinates && <span className="life-map-coordinates">{formatCoordinate(coordinates[1], "N", "S")} {formatCoordinate(coordinates[0], "E", "W")}</span>}
            {selectedCity === currentCity && !selectedEvent && <span className="life-current-badge">当前所在</span>}
            </div>
            <p className="life-map-meta"><span>共 {events.length} 条时间记录</span>{yearRange && <span>{yearRange}</span>}<span>来源 · 生活轨迹</span></p>
          </header>
          {events.length ? yearGroups.map(({ year, items }) => <section className="life-map-year" key={year}>
            <div className="life-map-year-heading"><span>{year}</span><span>{String(items.length).padStart(2, "0")} 条</span></div>
            <ol className="life-map-timeline">
            {items.map(({ entry }) => <li key={entry.id} className="life-map-timeline-item">
              <span className="life-map-timeline-dot" aria-hidden="true" />
              <div className="life-map-event-meta">
                {entry.date ? <time dateTime={entry.date}>{entry.date.replaceAll("-", ".")}</time> : <span>日期未填写</span>}
                {entry.category && <span className="life-map-event-tag">{entry.category}</span>}
              </div>
              <h4>{entry.title || displayMapCity(entry.place, entry.city)}</h4>
              {entry.summary && <p>{entry.summary}</p>}
              {entry.detail && <details><summary>查看详情</summary><p className="life-map-detail">{entry.detail}</p></details>}
            </li>)}
          </ol></section>) : <div className="life-map-timeline-empty">
            <span className="life-map-timeline-dot" aria-hidden="true" />
            <h4>故事等待记录</h4>
            <p>在后台添加该地点的生活事件和日期后，时间线会显示在这里。</p>
          </div>}
        </div>
      </aside>
      </dialog>
    </div>
    {unmapped.length > 0 && <section className="admin-card" aria-label="其他生活记录">
      <h3>其他生活记录</h3>
      <p>以下记录尚未设置地图坐标。</p>
      <ul>{unmapped.map(({ entry }) => <li key={entry.id}>
        {entry.date && <time dateTime={entry.date}>{entry.date}</time>} · {displayMapCity(entry.place, entry.city)} · <strong>{entry.title || displayMapCity(entry.place, entry.city)}</strong>
        {entry.summary && <p>{entry.summary}</p>}{entry.detail && <details><summary>查看详情</summary><p>{entry.detail}</p></details>}
      </li>)}</ul>
    </section>}
    </>
  );
}
