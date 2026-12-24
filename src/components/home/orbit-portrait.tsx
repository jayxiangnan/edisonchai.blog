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
        <div className="portrait-img">
          <Image src="/avatar.jpg" alt="Edison 的照片" width={194} height={194} priority />
        </div>
        <div className="orbit-label orbit-place">
          <span className="orbit-label-dot" aria-hidden="true" />
          银川
        </div>
        <div className="orbit-label orbit-time">
          <PortraitClock />
        </div>
        <div className="orbit-label orbit-weather">
          {weather.label !== null && weather.temperature !== null ? (
            <span>{weather.label} {weather.temperature}°C</span>
          ) : (
            <span>天气暂不可用</span>
          )}
        </div>
        <div className="orbit-label orbit-season">{weather.season}</div>
      </div>
      <div className="portrait-caption">
        <span className="portrait-badge">
          <i aria-hidden="true" />
          {site.name}
        </span>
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
