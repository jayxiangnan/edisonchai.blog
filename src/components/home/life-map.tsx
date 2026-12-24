"use client";

import { useState } from "react";
import chinaMap from "@/data/china-map.json";
import { cityCoordinates, currentCity, locatePlace, mapPoint, visitedCities } from "@/lib/life-map-places";
import type { LifeTrack } from "@/lib/life-track";

export function LifeMap({ entries }: { entries: LifeTrack[] }) {

  const locations = entries.map((entry) => {
    const coordinates = locatePlace(entry.place, entry.longitude, entry.latitude);
    return { entry, point: coordinates ? mapPoint(...coordinates) : null };
  });
  const mapped = locations.filter((item) => item.point !== null);
  const [selectedCity, setSelectedCity] = useState(currentCity);
  const [selectedEvent, setSelectedEvent] = useState<string | null>(null);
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
    <div className="life-map-layout">
      <div className="life-map" aria-label="中国生活轨迹地图">
        <svg className="china-map-art" viewBox="0 0 760 520" role="group" aria-label="中国省级地图与事件地点">
          <defs>
            <pattern id="china-map-grid" width="26" height="26" patternUnits="userSpaceOnUse"><path d="M26 0H0V26" fill="none" stroke="currentColor" strokeOpacity=".08" /></pattern>
          </defs>
          <rect width="760" height="520" fill="url(#china-map-grid)" />
          <g className="china-provinces">
            {chinaMap.map((province) => <path key={province.name} d={province.path} fillRule="evenodd"><title>{province.name}</title></path>)}
          </g>
          {visitedCities.map((city) => {
            const point = mapPoint(...cityCoordinates[city]);
            const westLabel = ["丽江", "香格里拉", "迪庆藏族自治州", "兰州", "甘孜藏族自治州"].includes(city);
            const labelY = city === "迪庆藏族自治州" ? 28 : city === "香格里拉" ? -10 : city === "甘孜藏族自治州" ? -10 : city === "兰州" ? -8 : 14;
            return <g key={city} className={`china-marker city-marker${city === currentCity ? " is-current-city" : ""}${selectedCity === city && !selectedEvent ? " is-selected" : ""}`} transform={`translate(${point[0]} ${point[1]})`} role="button" tabIndex={0} aria-label={city === currentCity ? `${city}，当前所在城市` : city} aria-pressed={selectedCity === city && !selectedEvent} onClick={() => selectCity(city)} onKeyDown={(event) => { if (event.key === "Enter" || event.key === " ") { event.preventDefault(); selectCity(city); } }}>
              {city === currentCity && <g className="current-city-beacon" aria-hidden="true">
                <circle className="current-city-wave wave-one" r="18" />
                <circle className="current-city-wave wave-two" r="18" />
                {[0, 45, 90, 135, 180, 225, 270, 315].map((angle) =>
                  <path key={angle} className="current-city-ray" d="M 0 -11 L 0 -23" transform={`rotate(${angle})`} />
                )}
                <circle className="current-city-ring" r="13" />
              </g>}
              <circle className="china-marker-hit" r="11" /><circle className="china-marker-dot" r="4.5" />
              <text className="city-marker-label" x={westLabel ? -9 : 9} y={labelY} textAnchor={westLabel ? "end" : "start"}>{city}</text>
            </g>;
          })}
          {mapped.map(({ entry, point }) => point && <g key={entry.id} className={`china-marker${selectedEvent === entry.id ? " is-selected" : ""}`} transform={`translate(${point[0]} ${point[1]})`} role="button" tabIndex={0} aria-label={`${entry.place}：${entry.title}`} aria-pressed={selectedEvent === entry.id} onClick={() => selectEvent(entry)} onKeyDown={(event) => { if (event.key === "Enter" || event.key === " ") { event.preventDefault(); selectEvent(entry); } }}>
            <circle className="china-marker-hit" r="12" /><circle className="china-marker-dot" r="5" />
            <title>{entry.place} · {entry.title}</title>
          </g>)}
        </svg>
        <div className="china-map-caption"><span><i className="current-city-legend" /> 当前所在</span><span><i /> 到访城市</span><span><i /> 事件地点</span><small>{visitedCities.length} 座城市 · {mapped.length} 条事件</small></div>
        <div className="china-map-selected" role="status"><strong>{selectedPlace}</strong><span>{events.length} 条事件</span></div>
      </div>
      <aside className="life-map-feed" aria-label="所选地点的生活时间线">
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
      </aside>
    </div>
  );
}
