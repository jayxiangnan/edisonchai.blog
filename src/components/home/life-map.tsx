"use client";

import { useEffect, useRef, useState, type PointerEvent } from "react";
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
      if (box.left < 0 || box.right > 760 || box.top < 0 || box.bottom > 752 ||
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

  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const drag = useRef<{ x: number; y: number; panX: number; panY: number; moved: boolean } | null>(null);
  const width = 760 / zoom;
  const height = 760 / zoom;
  const clampPan = (x: number, y: number, scale: number) => ({
    x: Math.max(-(760 - 760 / scale) / 2, Math.min((760 - 760 / scale) / 2, x)),
    y: Math.max(-(760 - 760 / scale) / 2, Math.min((760 - 760 / scale) / 2, y)),
  });
  const startDrag = (event: PointerEvent<SVGSVGElement>) => {
    drag.current = null;
    if (zoom <= 1 || event.button !== 0) return;
    drag.current = { x: event.clientX, y: event.clientY, panX: pan.x, panY: pan.y, moved: false };
  };
  const moveDrag = (event: PointerEvent<SVGSVGElement>) => {
    const start = drag.current;
    if (!start) return;
    const dx = event.clientX - start.x;
    const dy = event.clientY - start.y;
    if (!start.moved && Math.hypot(dx, dy) < 5) return;
    start.moved = true;
    event.currentTarget.setPointerCapture(event.pointerId);
    const rect = event.currentTarget.getBoundingClientRect();
    const scale = Math.max(width / rect.width, height / rect.height);
    setPan(clampPan(start.panX - dx * scale, start.panY - dy * scale, zoom));
  };
  const svgRef = useRef<SVGSVGElement>(null);
  const pointers = useRef(new Map<number, { x: number; y: number }>());
  const pinch = useRef<{ distance: number; zoom: number } | null>(null);
  const view = useRef({ zoom, pan });
  useEffect(() => { view.current = { zoom, pan }; }, [zoom, pan]);

  const zoomAt = (scale: number, clientX: number, clientY: number) => {
    const svg = svgRef.current;
    const matrix = svg?.getScreenCTM();
    if (!svg || !matrix) return;
    const point = svg.createSVGPoint();
    point.x = clientX;
    point.y = clientY;
    const anchor = point.matrixTransform(matrix.inverse());
    const previous = view.current;
    const next = Math.max(1, Math.min(3, scale));
    const oldX = (760 - 760 / previous.zoom) / 2 + previous.pan.x;
    const oldY = (760 - 760 / previous.zoom) / 2 + previous.pan.y;
    const ratio = previous.zoom / next;
    const newX = anchor.x - (anchor.x - oldX) * ratio;
    const newY = anchor.y - (anchor.y - oldY) * ratio;
    const nextPan = clampPan(newX - (760 - 760 / next) / 2, newY - (760 - 760 / next) / 2, next);
    view.current = { zoom: next, pan: nextPan };
    setZoom(next);
    setPan(nextPan);
  };

  useEffect(() => {
    const svg = svgRef.current;
    if (!svg) return;
    const wheel = (event: WheelEvent) => {
      if ((view.current.zoom <= 1 && event.deltaY > 0) || (view.current.zoom >= 3 && event.deltaY < 0)) return;
      event.preventDefault();
      const delta = event.deltaY * (event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? 300 : 1);
      zoomAt(view.current.zoom * Math.exp(-Math.max(-120, Math.min(120, delta)) * .0025), event.clientX, event.clientY);
    };
    svg.addEventListener("wheel", wheel, { passive: false });
    return () => svg.removeEventListener("wheel", wheel);
    // The handler reads the latest view from the ref.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const pointerDown = (event: PointerEvent<SVGSVGElement>) => {
    if (event.pointerType !== "touch") { startDrag(event); return; }
    pointers.current.set(event.pointerId, { x: event.clientX, y: event.clientY });
    if (pointers.current.size === 2) {
      const [a, b] = [...pointers.current.values()];
      pinch.current = { distance: Math.hypot(a.x - b.x, a.y - b.y), zoom: view.current.zoom };
      drag.current = null;
    } else startDrag(event);
  };
  const pointerMove = (event: PointerEvent<SVGSVGElement>) => {
    if (event.pointerType === "touch" && pointers.current.has(event.pointerId)) {
      pointers.current.set(event.pointerId, { x: event.clientX, y: event.clientY });
      if (pointers.current.size === 2 && pinch.current) {
        const [a, b] = [...pointers.current.values()];
        const distance = Math.hypot(a.x - b.x, a.y - b.y);
        if (pinch.current.distance > 0) zoomAt(pinch.current.zoom * distance / pinch.current.distance, (a.x + b.x) / 2, (a.y + b.y) / 2);
        return;
      }
    }
    moveDrag(event);
  };
  const pointerEnd = (event: PointerEvent<SVGSVGElement>) => {
    pointers.current.delete(event.pointerId);
    if (pointers.current.size < 2) pinch.current = null;
    if (!drag.current?.moved) drag.current = null;
  };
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
  const dialog = useRef<HTMLDialogElement>(null);
  const selectCity = (city: string) => { setSelectedCity(city); setSelectedEvent(null); dialog.current?.showModal(); };
  const selectEvent = (entry: LifeTrack) => { setSelectedEvent(entry.id); dialog.current?.showModal(); };
  const labels = placeLabels(cities.map(city => {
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
        <svg ref={svgRef} className={`china-map-art${zoom > 1 ? " is-zoomed" : ""}`} viewBox={`${(760 - width) / 2 + pan.x} ${(760 - height) / 2 + pan.y} ${width} ${height}`} role="group" aria-label="中国省级地图与事件地点"
          onPointerDown={pointerDown} onPointerMove={pointerMove} onPointerUp={pointerEnd} onPointerCancel={pointerEnd}
          onClickCapture={(event) => { if (drag.current?.moved) { event.preventDefault(); event.stopPropagation(); drag.current = null; } }}>
          <defs>
            <pattern id="china-map-grid" width="26" height="26" patternUnits="userSpaceOnUse"><path d="M26 0H0V26" fill="none" stroke="currentColor" strokeOpacity=".08" /></pattern>
            <pattern id="life-map-dots" width="6" height="6" patternUnits="userSpaceOnUse"><circle cx="3" cy="3" r="1.35" fill="#79a7c4" /></pattern>
            <radialGradient id="life-map-fade"><stop offset="0%" stopColor="white" /><stop offset="70%" stopColor="white" stopOpacity=".9" /><stop offset="100%" stopColor="white" stopOpacity=".35" /></radialGradient>
            <mask id="life-map-dot-mask"><rect width="760" height="760" fill="url(#life-map-fade)" /></mask>
            <clipPath id="life-map-outline">{chinaMap.map(province => <path key={province.name} d={province.path} clipRule="evenodd" />)}</clipPath>
          </defs>
          <rect width="760" height="760" fill="url(#china-map-grid)" />
          <g clipPath="url(#life-map-outline)" mask="url(#life-map-dot-mask)" aria-hidden="true">
            <rect width="760" height="760" fill="url(#life-map-dots)" />
          </g>
          <g className="life-map-province-borders" aria-hidden="true">
            {chinaMap.map(province => <path key={province.name} d={province.path} fillRule="evenodd" />)}
          </g>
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
          {cities.map((city) => {
            const point = mapPoint(...cityCoordinates[city]);
            const label = labels.get(city);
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
      <dialog ref={dialog} className="life-map-dialog" aria-label="所选地点的生活时间线" onClick={event => { if (event.target === event.currentTarget) dialog.current?.close(); }}>
        <button type="button" className="life-map-dialog-close" aria-label="关闭事件窗口" onClick={() => dialog.current?.close()}>×</button>
      <aside className="life-map-feed">
        <div className="life-map-feed-inner">
          <header className="life-map-feed-header" aria-live="polite">
            <span className="life-map-feed-eyebrow">LIFE TIMELINE</span>
            <h3>{selectedPlace}</h3>
            {selectedCity === currentCity && !selectedEvent && <span className="life-current-badge">当前所在</span>}
            <p>{events.length ? `共 ${events.length} 条生活事件` : "已到访 · 暂无事件记录"}</p>
          </header>
          {events.length ? <ol className="life-map-timeline">
            {events.map(({ entry }) => <li key={entry.id} className="life-map-timeline-item">
              <span className="life-map-timeline-dot" aria-hidden="true" />
              {entry.date && <time dateTime={entry.date}>{entry.date}</time>}
              <span className="life-map-event-place">{[entry.category, displayMapCity(entry.place, entry.city)].filter(Boolean).join(" · ")}</span>
              <h4>{entry.title || displayMapCity(entry.place, entry.city)}</h4>
              {entry.summary && <p>{entry.summary}</p>}
              {entry.detail && <details><summary>查看详情</summary><p className="life-map-detail">{entry.detail}</p></details>}
            </li>)}
          </ol> : <div className="life-map-timeline-empty">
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
