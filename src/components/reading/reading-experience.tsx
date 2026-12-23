"use client";

import { useEffect, useRef, useState } from "react";
import type { TocItem } from "@/lib/toc";
import { MarkdownContent } from "./markdown-content";
import { ArticleSpeaker } from "@/components/article/article-speaker";
import { ProgressIndicator } from "@/components/article/reading-progress";

type Props = {
  content: string;
  toc: TocItem[];
  title: string;
  series: string;
  chapter: string;
};

export function ReadingExperience({ content, toc, title, series, chapter }: Props) {
  const articleRef = useRef<HTMLDivElement>(null);
  const [mode, setMode] = useState<"rendered" | "source">("rendered");
  const [progress, setProgress] = useState(0);
  const [activeId, setActiveId] = useState("");
  const [copied, setCopied] = useState(false);
  const [bilingual, setBilingual] = useState(false);
  const [loading, setLoading] = useState(false);
  const [translation, setTranslation] = useState<{ original: string; translated: string }[]>();
  const [sourceLanguage, setSourceLanguage] = useState<"zh" | "en">("zh");
  const [translationError, setTranslationError] = useState("");

  async function toggleBilingual() {
    if (bilingual) {
      setBilingual(false);
      return;
    }
    if (translation) {
      setBilingual(true);
      return;
    }
    setLoading(true);
    setTranslationError("");
    try {
      const response = await fetch("/api/reading/translate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ series, chapter }),
      });
      const result = await response.json();
      if (!response.ok || !Array.isArray(result.pairs) || !result.pairs.length) {
        setTranslationError(result.error || "翻译暂不可用");
        return;
      }
      setTranslation(result.pairs);
      setSourceLanguage(result.source === "en" ? "en" : "zh");
      setBilingual(true);
    } catch {
      setTranslationError("翻译请求失败，请重试");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    let frame = 0;
    const update = () => {
      const el = articleRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const total = Math.max(rect.height - window.innerHeight * 0.55, 1);
      const passed = Math.min(Math.max(-rect.top + window.innerHeight * 0.2, 0), total);
      setProgress(Math.round((passed / total) * 100));
    };
    const onScroll = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(update);
    };
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, []);

  useEffect(() => {
    if (mode !== "rendered") return;
    const root = articleRef.current;
    if (!root) return;
    const headings = Array.from(root.querySelectorAll<HTMLElement>("h2[id], h3[id]"));
    if (!headings.length) return;
    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((entry) => entry.isIntersecting)
          .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);
        if (visible[0]?.target.id) setActiveId(visible[0].target.id);
      },
      { rootMargin: "-15% 0px -70% 0px", threshold: [0, 1] },
    );
    headings.forEach((heading) => observer.observe(heading));
    return () => observer.disconnect();
  }, [mode, content]);

  async function copySource() {
    try {
      await navigator.clipboard.writeText(content);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
    }
  }

  return (
    <>
      <ProgressIndicator progress={progress} />
      <div className="reading-layout">
        <div className="reading-main" ref={articleRef}>
          <div className="reading-modebar">
            <div className="reading-mode-switch" role="group" aria-label="阅读模式">
              <button
                type="button"
                className={mode === "rendered" ? "active" : ""}
                aria-pressed={mode === "rendered"}
                onClick={() => setMode("rendered")}
              >
                排版阅读
              </button>
              <button
                type="button"
                className={mode === "source" ? "active" : ""}
                aria-pressed={mode === "source"}
                onClick={() => setMode("source")}
              >
                Markdown 源码
              </button>
            </div>
            <div className="reading-mode-meta">
              {mode === "rendered" && (
                <button type="button" className="reading-language-toggle" onClick={toggleBilingual}
                  disabled={loading} aria-pressed={bilingual}>
                  {loading ? "正在翻译…" : bilingual ? "关闭双语" : "英汉双语"}
                </button>
              )}
              <ArticleSpeaker key={title} title={title} description="" body={content} />
              {mode === "source" && (
                <button type="button" className="reading-copy" onClick={copySource}>
                  {copied ? "已复制" : "复制源码"}
                </button>
              )}
            </div>
          </div>
          {translationError && <p role="status">{translationError}</p>}
          {toc.length > 0 && mode === "rendered" && (
            <details className="reading-inline-toc">
              <summary>本页目录</summary>
              <nav aria-label="本页目录">
                {toc.map((item) => (
                  <a key={`${item.id}-${item.text}`} href={`#${item.id}`}
                    className={activeId === item.id ? "is-active" : ""}>
                    {item.text}
                  </a>
                ))}
              </nav>
            </details>
          )}
          {mode === "rendered" && bilingual && translation ? (
            <div className="reading-parallel">
              <div className="reading-parallel-labels" aria-hidden="true"><span>中文</span><span>English</span></div>
              {translation.map((pair, index) => (
                <div className="reading-parallel-row" key={index}>
                  <div lang="zh-CN"><MarkdownContent content={sourceLanguage === "zh" ? pair.original : pair.translated} /></div>
                  <div lang="en"><span className="reading-parallel-mobile-label">English</span><MarkdownContent content={sourceLanguage === "en" ? pair.original : pair.translated} /></div>
                </div>
              ))}
            </div>
          ) : mode === "rendered" ? (
            <MarkdownContent content={content} className="reading-prose" />
          ) : (
            <pre className="reading-source">
              <code>{content}</code>
            </pre>
          )}
        </div>

      </div>
    </>
  );
}
