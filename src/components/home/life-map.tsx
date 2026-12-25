"use client";

import { useEffect, useRef, useState, type PointerEvent } from "react";
import worldLand from "@/data/world-land.json";
import { cityCoordinates, currentCity, locatePlace, mapPoint, visitedCities } from "@/lib/life-map-places";
import type { LifeTrack } from "@/lib/life-track";

export function LifeMap({ entries }: { entries: LifeTrack[] }) {

  const [zoom, setZoom] = useState(1);
  const [worldView, setWorldView] = useState(false);
  const mapContainer = useRef<HTMLDivElement>(null);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const drag = useRef<{ x: number; y: number; panX: number; panY: number; moved: boolean } | null>(null);
  const width = 760 / zoom;
  const height = 400 / zoom;
  const clampPan = (x: number, y: number, scale: number) => ({
    x: Math.max(-(760 - 760 / scale) / 2, Math.min((760 - 760 / scale) / 2, x)),
    y: Math.max(-(400 - 400 / scale) / 2, Math.min((400 - 400 / scale) / 2, y)),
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
    const oldY = (400 - 400 / previous.zoom) / 2 + previous.pan.y;
    const ratio = previous.zoom / next;
    const newX = anchor.x - (anchor.x - oldX) * ratio;
    const newY = anchor.y - (anchor.y - oldY) * ratio;
    const nextPan = clampPan(newX - (760 - 760 / next) / 2, newY - (400 - 400 / next) / 2, next);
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
    return { entry, point: coordinates ? mapPoint(...coordinates) : null };
  });
  const mapped = locations.filter((item) => item.point !== null);
  const [selectedCity, setSelectedCity] = useState(currentCity);
  const [selectedEvent, setSelectedEvent] = useState<string | null>(null);
  const [preview, setPreview] = useState(false);
  const [previewPoint, setPreviewPoint] = useState<[number, number]>([50, 20]);
  const positionPreview = (element: SVGGElement) => {
    const rect = element.getBoundingClientRect();
    const svg = svgRef.current?.getBoundingClientRect();
    if (svg) setPreviewPoint([Math.max(2, Math.min(65, (rect.left - svg.left) / svg.width * 100)), Math.max(2, Math.min(55, (rect.bottom - svg.top) / svg.height * 100))]);
  };
  const current = locations.find(({ entry }) => entry.id === selectedEvent);
  const selectedPlace = current?.entry.place || selectedCity;
  const events = locations.filter(({ entry, point }) => {
    if (selectedEvent) return entry.id === selectedEvent || (current?.point && point && point[0] === current.point[0] && point[1] === current.point[1]);
    if (entry.place.includes(selectedCity)) return true;
    if (!point || !visitedCities.includes(selectedCity as typeof visitedCities[number])) return false;
    const coordinates = cityCoordinates[selectedCity];
    const located = locatePlace(entry.place, entry.longitude, entry.latitude);
    return !!located && located[0] === coordinates[0] && located[1] === coordinates[1] &&
      !visitedCities.some((city) => city !== selectedCity && entry.place.includes(city));
  }).sort((a, b) => b.entry.date.localeCompare(a.entry.date));
  const selectCity = (city: string) => { setSelectedCity(city); setSelectedEvent(null); };
  const selectEvent = (entry: LifeTrack) => { setSelectedEvent(entry.id); };

  return (
    <div className="life-map-layout world-map-layout" onPointerLeave={() => setPreview(false)} onKeyDown={(event) => { if (event.key === "Escape") setPreview(false); }}>
      <div ref={mapContainer} className="life-map" aria-label="世界生活轨迹地图">
        <div className="map-view-controls">
          <span>{worldView ? "世界地图" : "中国地图"}</span>
          <div><button type="button" onClick={() => { if (document.fullscreenElement) void document.exitFullscreen(); else void mapContainer.current?.requestFullscreen?.(); }}>全屏</button><button type="button" aria-pressed={!worldView} onClick={() => { setWorldView(false); setZoom(1); setPan({x: 0, y: 0}); }}>所在国</button>
          <button type="button" aria-pressed={worldView} onClick={() => { setWorldView(true); setZoom(1); setPan({x: 0, y: 0}); }}>世界</button>
          <button type="button" aria-label="放大地图" onClick={() => setZoom(z => Math.min(3, z * 1.4))}>＋</button>
          <button type="button" aria-label="缩小地图" onClick={() => { setZoom(z => Math.max(1, z / 1.4)); setPan({x: 0, y: 0}); }}>−</button></div>
        </div>
        <div className="life-map-viewport">
        <svg ref={svgRef} className={`china-map-art${zoom > 1 ? " is-zoomed" : ""}`} viewBox={`${(760 - width) / 2 + pan.x} ${(400 - height) / 2 + pan.y} ${width} ${height}`} role="group" aria-label="世界地图与事件地点"
          onPointerDown={pointerDown} onPointerMove={pointerMove} onPointerUp={pointerEnd} onPointerCancel={pointerEnd}
          onClickCapture={(event) => { if (drag.current?.moved) { event.preventDefault(); event.stopPropagation(); drag.current = null; } }}>
          <defs>
            <pattern id="china-map-grid" width="26" height="26" patternUnits="userSpaceOnUse"><path d="M26 0H0V26" fill="none" stroke="currentColor" strokeOpacity=".08" /></pattern>
          </defs>
          <rect width="760" height="400" fill="url(#china-map-grid)" />
          <g transform={worldView ? undefined : "translate(-769 -196) scale(3)"}>
          <g className="china-provinces" aria-hidden="true">
            {worldLand.map(({name, path}) => <path key={name} d={path} fillRule="evenodd" />)}
          </g>
          {visitedCities.map((city) => {
            const point = mapPoint(...cityCoordinates[city]);
            const westLabel = ["丽江", "香格里拉", "迪庆藏族自治州", "兰州", "甘孜藏族自治州"].includes(city);
            const labelY = city === "迪庆藏族自治州" ? 28 : city === "香格里拉" ? -10 : city === "甘孜藏族自治州" ? -10 : city === "兰州" ? -8 : 14;
            return <g key={city} className={`china-marker city-marker${city === currentCity ? " is-current-city" : ""}${selectedCity === city && !selectedEvent ? " is-selected" : ""}`} transform={`translate(${point[0]} ${point[1]})`} role="button" tabIndex={0} aria-label={city === currentCity ? `${city}，当前所在城市` : city} aria-pressed={selectedCity === city && !selectedEvent} onPointerEnter={(event) => { if (event.pointerType === "mouse") { positionPreview(event.currentTarget); selectCity(city); setPreview(true); } }} onFocus={() => { selectCity(city); setPreview(true); }} onClick={() => { selectCity(city); setPreview(true); }} onKeyDown={(event) => { if (event.key === "Enter" || event.key === " ") { event.preventDefault(); selectCity(city); } }}>
              {city === currentCity && <g className="current-city-beacon" aria-hidden="true">
                <circle className="current-city-wave wave-one" r="18" />
                <circle className="current-city-wave wave-two" r="18" />
                <circle className="current-city-ring" r="13" />
              </g>}
              <circle className="china-marker-hit" r="11" /><circle className="china-marker-dot" r="4.5" />
              {(!worldView || zoom >= 2 || city === selectedCity || city === currentCity) && <text className="city-marker-label" x={westLabel ? -9 : 9} y={labelY} textAnchor={westLabel ? "end" : "start"}>{city}</text>}
            </g>;
          })}
          {mapped.map(({ entry, point }) => point && <g key={entry.id} className={`china-marker${selectedEvent === entry.id ? " is-selected" : ""}`} transform={`translate(${point[0]} ${point[1]})`} role="button" tabIndex={0} aria-label={`${entry.place}：${entry.title}`} aria-pressed={selectedEvent === entry.id} onPointerEnter={(event) => { if (event.pointerType === "mouse") { positionPreview(event.currentTarget); selectEvent(entry); setPreview(true); } }} onFocus={() => { selectEvent(entry); setPreview(true); }} onClick={() => { selectEvent(entry); setPreview(true); }} onKeyDown={(event) => { if (event.key === "Enter" || event.key === " ") { event.preventDefault(); selectEvent(entry); } }}>
            <circle className="china-marker-hit" r="12" /><circle className="china-marker-dot" r="5" />
            <title>{entry.place} · {entry.title}</title>
          </g>)}
          </g>
        </svg>

        </div>
        <div className="china-map-caption"><span><i className="current-city-legend" /> 当前所在</span><span><i /> 到访城市</span><span><i /> 事件地点</span><small>{visitedCities.length} 座城市 · {mapped.length} 条事件</small></div>
        <div className="china-map-selected" role="status"><strong>{selectedPlace}</strong><span>{events.length} 条事件</span></div>
      </div>
      {preview && <aside style={{ left: `min(${previewPoint[0]}%, calc(100% - 330px))`, top: `${previewPoint[1]}%` }} className="life-map-feed world-map-preview" aria-label="所选地点的生活时间线">
        <div className="life-map-feed-inner">
          <header className="life-map-feed-header" aria-live="polite">
            <span className="life-map-feed-eyebrow">LIFE TIMELINE</span><button className="map-preview-close" onClick={() => setPreview(false)} aria-label="关闭预览">×</button>
            <h3>{selectedPlace}</h3>
            {selectedCity === currentCity && !selectedEvent && <span className="life-current-badge">当前所在</span>}
            <p>{events.length ? `共 ${events.length} 条生活事件` : "已到访 · 暂无事件记录"}</p>
          </header>
          {events.length ? <ol className="life-map-timeline">
            {events.map(({ entry }) => <li key={entry.id} className="life-map-timeline-item">
              <span className="life-map-timeline-dot" aria-hidden="true" />
              <time dateTime={entry.date}>{entry.date}</time>
              <span className="life-map-event-place">{entry.category} · {entry.place}</span>
              <h4>{entry.title}</h4>
              <p>{entry.summary}</p>
              {entry.detail && <details><summary>查看详情</summary><p className="life-map-detail">{entry.detail}</p></details>}
            </li>)}
          </ol> : <div className="life-map-timeline-empty">
            <span className="life-map-timeline-dot" aria-hidden="true" />
            <h4>故事等待记录</h4>
            <p>在后台添加该地点的生活事件和日期后，时间线会显示在这里。</p>
          </div>}
        </div>
      </aside>}
    </div>
  );
}
