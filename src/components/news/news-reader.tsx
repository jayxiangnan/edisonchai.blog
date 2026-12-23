"use client";

import { useEffect, useRef, useState } from "react";
import { MarkdownContent } from "@/components/reading/markdown-content";

type Props = {
  original: string;
  translated?: string;
  originalTitle?: string;
  translatedTitle?: string;
  originalLanguage?: "en" | "zh";
  translationPairs?: { original: string; translated: string }[];
};

export function NewsReader({
  original,
  translated,
  originalTitle,
  translatedTitle,
  originalLanguage = "en",
  translationPairs,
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
          <div className="news-parallel-head">
            {(["zh", "en"] as const).map((language) => (
              <div key={language} lang={language === "zh" ? "zh-CN" : "en"}>
                <h2>
                  {language === "zh" ? "中文" : "English"} ·{" "}
                  {language === originalLanguage ? "原文" : "译文"}
                </h2>
              </div>
            ))}
          </div>
          <div className="news-parallel-head news-parallel-titles">
            {(["zh", "en"] as const).map((language) => (
              <div key={language} lang={language === "zh" ? "zh-CN" : "en"}>
                {(language === originalLanguage ? originalTitle : translatedTitle) && (
                  <h3>{language === originalLanguage ? originalTitle : translatedTitle}</h3>
                )}
              </div>
            ))}
          </div>
          <ParallelBody
            original={original}
            translated={translated}
            originalLanguage={originalLanguage}
            originalTitle={originalTitle}
            translatedTitle={translatedTitle}
            translationPairs={translationPairs}
          />
        </div>
      ) : (
        <MarkdownContent content={original} />
      )}
    </div>
  );
}

function ParallelBody({
  original,
  translated,
  originalLanguage,
  originalTitle,
  translatedTitle,
  translationPairs,
}: Props & { translated: string }) {
  // Legacy translations have no reliable paragraph mapping. The importer
  // refreshes them with explicit pairs when the feed is processed again.
  const validPairs =
    translationPairs?.length &&
    translationPairs.map((pair) => pair.original).join("\n\n") === original.trim() &&
    translationPairs.map((pair) => pair.translated).join("\n\n") === translated.trim();
  const rows = validPairs
    ? translationPairs!.map((pair) => [pair.original, pair.translated])
    : [[original, translated]];
  return rows.map(([sourceText, targetText], index) => (
    <div className="news-parallel-row" key={index}>
      {(["zh", "en"] as const).map((language) => (
        <div key={language} lang={language === "zh" ? "zh-CN" : "en"}>
          {index === 0 && (
            <h2 className="news-parallel-mobile-label">
              {language === "zh" ? "中文" : "English"} ·{" "}
              {language === originalLanguage ? "原文" : "译文"}
            </h2>
          )}
          {index === 0 && (language === originalLanguage ? originalTitle : translatedTitle) && (
            <h3 className="news-parallel-mobile-title">
              {language === originalLanguage ? originalTitle : translatedTitle}
            </h3>
          )}
          <MarkdownContent content={language === originalLanguage ? sourceText : targetText} />
        </div>
      ))}
    </div>
  ));
}
