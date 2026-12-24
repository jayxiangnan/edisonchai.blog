"use client";

import { useState } from "react";
import chinaMap from "@/data/china-map.json";
import { cityCoordinates, locatePlace, mapPoint, visitedCities } from "@/lib/life-map-places";
import type { LifeTrack } from "@/lib/life-track";

export function LifeMap({ entries }: { entries: LifeTrack[] }) {
  const [selected, setSelected] = useState<string | null>(null);
  const locations = entries.map((entry) => {
    const coordinates = locatePlace(entry.place, entry.longitude, entry.latitude);
    return { entry, point: coordinates ? mapPoint(...coordinates) : null };
  });
  const mapped = locations.filter((item) => item.point !== null);
  const current = locations.find((item) => item.entry.id === selected);
  const [selectedCity, setSelectedCity] = useState("银川");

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
            return <g key={city} className={`china-marker city-marker${selectedCity === city ? " is-selected" : ""}`} transform={`translate(${point[0]} ${point[1]})`} role="button" tabIndex={0} aria-label={city} aria-pressed={selectedCity === city} onClick={() => { setSelectedCity(city); setSelected(null); }} onKeyDown={(event) => { if (event.key === "Enter" || event.key === " ") { event.preventDefault(); setSelectedCity(city); setSelected(null); } }}>
              <circle className="china-marker-hit" r="11" /><circle className="china-marker-dot" r="4.5" />
              <text className="city-marker-label" x={westLabel ? -9 : 9} y={labelY} textAnchor={westLabel ? "end" : "start"}>{city}</text>
            </g>;
          })}
          {mapped.map(({ entry, point }) => point && <g key={entry.id} className={`china-marker${selected === entry.id ? " is-selected" : ""}`} transform={`translate(${point[0]} ${point[1]})`} role="button" tabIndex={0} aria-label={`${entry.place}：${entry.title}`} aria-pressed={selected === entry.id} onClick={() => setSelected(entry.id)} onKeyDown={(event) => { if (event.key === "Enter" || event.key === " ") { event.preventDefault(); setSelected(entry.id); } }}>
            <circle className="china-marker-hit" r="12" /><circle className="china-marker-dot" r="5" />
            <title>{entry.place} · {entry.title}</title>
          </g>)}
        </svg>
        <div className="china-map-caption"><span><i /> 到访城市</span><span><i /> 事件地点</span><small>{visitedCities.length} 座城市 · {mapped.length} 条事件</small></div>
        <div className="china-map-selected" role="status"><strong>{current?.point ? current.entry.place : selectedCity}</strong><span>{current?.point ? current.entry.title : "已到访"}</span></div>
      </div>
      <div className="life-map-feed">
        <div className="visited-city-list"><h3>到访城市</h3><div>{visitedCities.map((city) => <button type="button" key={city} aria-pressed={selectedCity === city && !selected} onClick={() => { setSelectedCity(city); setSelected(null); }}>{city}</button>)}</div></div>
        {locations.length ? locations.map(({ entry, point }) => <article className={`life-map-event${selected === entry.id ? " is-selected" : ""}`} key={entry.id}>
          <time dateTime={entry.date}>{entry.date}</time>
          <div><span className="life-map-event-place">{entry.place || "地点待补充"} · {entry.category}</span>
            <h3>{point ? <button type="button" onClick={() => setSelected(entry.id)} aria-pressed={selected === entry.id}>{entry.title}</button> : entry.title}</h3>
            <p>{entry.summary}</p>
          </div>
        </article>) : <div className="life-map-empty"><span className="life-map-empty-mark">YINCHUAN<br/>38°29′N · 106°14′E</span><h3>从银川开始，记录走过的地方</h3><p>添加生活事件后，地点会显示在中国地图上。常见城市自动定位，也可填写具体坐标。</p></div>}
      </div>
    </div>
  );
}
