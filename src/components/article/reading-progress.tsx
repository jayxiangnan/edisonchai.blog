"use client";

import { useEffect, useState } from "react";

export function ProgressIndicator({ progress }: { progress: number }) {
  const value = Math.round(Math.max(0, Math.min(100, progress)));
  return (
    <div className="reading-status" role="progressbar" aria-label="阅读进度" aria-valuemin={0} aria-valuemax={100} aria-valuenow={value}>
      <span>阅读进度 <b>{value}%</b></span>
      <div className="reading-status-track" aria-hidden="true"><i style={{ width: `${value}%` }} /></div>
    </div>
  );
}

export function ReadingProgress() {
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    const update = () => {
      const max = document.documentElement.scrollHeight - window.innerHeight;
      setProgress(max > 0 ? Math.min(100, (window.scrollY / max) * 100) : 0);
    };
    update();
    window.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    return () => {
      window.removeEventListener("scroll", update);
      window.removeEventListener("resize", update);
    };
  }, []);

  return (
    <ProgressIndicator progress={progress} />
  );
}
