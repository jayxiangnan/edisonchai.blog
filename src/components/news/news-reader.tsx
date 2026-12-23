"use client";

import { useEffect, useRef, useState } from "react";
import { MarkdownContent } from "@/components/reading/markdown-content";

type Props = {
  original: string;
  translated?: string;
  originalTitle?: string;
  originalLanguage?: "en" | "zh";
};

export function NewsReader({
  original,
  translated,
  originalTitle,
  originalLanguage = "en",
}: Props) {
  const ref = useRef<HTMLDivElement>(null);
  const [fullscreen, setFullscreen] = useState(false);
  const [error, setError] = useState("");
  useEffect(() => {
    const update = () => setFullscreen(document.fullscreenElement === ref.current);
    document.addEventListener("fullscreenchange", update);
    return () => document.removeEventListener("fullscreenchange", update);
  }, []);
  async function toggleFullscreen() {
    try {
      if (document.fullscreenElement) await document.exitFullscreen();
      else if (ref.current?.requestFullscreen) await ref.current.requestFullscreen();
      else {
        setError("当前浏览器不支持全屏阅读。");
        return;
      }
      setError("");
    } catch {
      setError("无法进入全屏，请检查浏览器权限。");
    }
  }
  return (
    <div className="news-reader" ref={ref}>
      <div className="news-reader-tools">
        <button type="button" onClick={toggleFullscreen} aria-pressed={fullscreen}>
          {fullscreen ? "退出全屏" : "全屏阅读"}
        </button>
        {error && <span role="status">{error}</span>}
      </div>
      {translated ? (
        <div className="news-parallel">
          {(["zh", "en"] as const).map((language) => {
            const isOriginal = language === originalLanguage;
            return (
              <section key={language} lang={language === "zh" ? "zh-CN" : "en"}>
                <h2>
                  {language === "zh" ? "中文" : "English"} · {isOriginal ? "原文" : "译文"}
                </h2>
                {isOriginal && originalTitle && <h3>{originalTitle}</h3>}
                <MarkdownContent content={isOriginal ? original : translated} />
              </section>
            );
          })}
        </div>
      ) : (
        <MarkdownContent content={original} />
      )}
    </div>
  );
}
