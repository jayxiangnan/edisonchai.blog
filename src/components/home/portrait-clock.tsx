"use client";

import { useEffect, useState } from "react";

function formatYinchuanTime(date: Date) {
  return new Intl.DateTimeFormat("zh-CN", {
    timeZone: "Asia/Shanghai",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).format(date);
}

export function PortraitClock() {
  const [time, setTime] = useState<string | null>(null);

  useEffect(() => {
    const update = () => setTime(formatYinchuanTime(new Date()));
    update();
    const interval = window.setInterval(update, 30_000);
    return () => window.clearInterval(interval);
  }, []);

  return (
    <time className="portrait-clock" aria-label={`银川当地时间${time ?? "加载中"}`}>
      <span className="portrait-clock-dot" aria-hidden="true" />
      {time ?? "--:--"}
      <span className="portrait-clock-zone">UTC+8</span>
    </time>
  );
}
