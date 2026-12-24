import Image from "next/image";
import Link from "next/link";
import { site } from "@/lib/site";
import { getYinchuanWeather } from "@/lib/weather";
import { PortraitClock } from "./portrait-clock";

export async function OrbitPortrait() {
  const weather = await getYinchuanWeather();

  return (
    <aside className="portrait" aria-label="作者头像与银川当地信息">
      <div className="portrait-visual">
        <div className="portrait-glow" aria-hidden="true" />
        <div className="orbit orbit-a" aria-hidden="true" />
        <div className="orbit orbit-b" aria-hidden="true" />
        <div className="portrait-tag tl" aria-hidden="true">
          38°28′N 106°16′E
        </div>
        <div className="portrait-tag br" aria-hidden="true">
          BUILDING <b>·</b> WRITING
        </div>
        <div className="portrait-img">
          <Image src="/avatar.jpg" alt="Edison 的照片" width={194} height={194} priority />
        </div>
        <div className="portrait-badge">
          <i aria-hidden="true" />
          {site.name}
        </div>
      </div>
      <div className="portrait-context" aria-label="银川当地时间与天气">
        <div className="portrait-context-top">
          <p className="portrait-place">
            <span aria-hidden="true" />
            银川
          </p>
          <PortraitClock />
        </div>
        <div className="portrait-context-bottom">
          {weather.label !== null && weather.temperature !== null ? (
            <p className="portrait-weather">
              <span className="portrait-weather-dot" aria-hidden="true" />
              <span>{weather.label}</span>
              <strong>{weather.temperature}°</strong>
            </p>
          ) : (
            <p className="portrait-weather portrait-weather-muted">天气暂不可用</p>
          )}
          <span className="portrait-season">{weather.season}</span>
        </div>
        {weather.label !== null && (
          <Link
            className="portrait-weather-source"
            href="https://open-meteo.com/"
            target="_blank"
            rel="noreferrer"
          >
            天气数据 · Open-Meteo
          </Link>
        )}
      </div>
    </aside>
  );
}
