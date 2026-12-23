"use client";

import { useEffect, useRef, useState } from "react";
import type { TocItem } from "@/lib/toc";
import { RailScroll } from "./rail-scroll";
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
  const readerRef = useRef<HTMLDivElement>(null);
  const [fullscreen, setFullscreen] = useState(false);
  const [fullscreenError, setFullscreenError] = useState("");
  useEffect(() => {
    const update = () => setFullscreen(document.fullscreenElement === readerRef.current);
    document.addEventListener("fullscreenchange", update);
    return () => document.removeEventListener("fullscreenchange", update);
  }, []);
  async function toggleFullscreen() {
    try {
      if (document.fullscreenElement === readerRef.current) await document.exitFullscreen();
      else if (readerRef.current?.requestFullscreen) await readerRef.current.requestFullscreen();
      else throw new Error("unsupported");
      setFullscreenError("");
    } catch {
      setFullscreenError("当前浏览器无法进入全屏。");
    }
  }
  const [mode, setMode] = useState<"rendered" | "source">("rendered");
  const [progress, setProgress] = useState(0);
  const [activeId, setActiveId] = useState("");
  const [railOpen, setRailOpen] = useState(false);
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
    let frame = 0;
    const update = () => {
      const line = window.innerHeight * 0.25;
      const current = headings.filter((heading) => heading.getBoundingClientRect().top <= line).at(-1);
      setActiveId(current?.id ?? headings[0].id);
    };
    const schedule = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(update);
    };
    update();
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
    };
  }, [mode, content, bilingual]);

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
      {toc.length > 0 && mode === "rendered" && (
        <nav className={`reading-rail${railOpen ? " is-open" : ""}`} aria-label="章节速览"
          onMouseLeave={() => {
            if (!document.activeElement || !document.activeElement.closest(".reading-rail")) setRailOpen(false);
          }}
          onBlur={(event) => {
            if (!event.currentTarget.contains(event.relatedTarget)) setRailOpen(false);
          }}
          onKeyDown={(event) => {
            if (event.key === "Escape") setRailOpen(false);
          }}>
          <button type="button" className="reading-rail-toggle" aria-expanded={railOpen}
            onClick={() => setRailOpen(!railOpen)}>目录</button>
          <RailScroll activeId={activeId}>
          {toc.map((item) => (
            <a key={`${item.id}-rail`} data-rail-id={item.id} href={`#${item.id}`} aria-label={item.text}
              aria-current={activeId === item.id ? "location" : undefined}
              className={`${item.level === 3 ? "is-sub " : ""}${activeId === item.id ? "is-active" : ""}`}
              onClick={() => setRailOpen(false)}>
              <span className="reading-rail-tick" aria-hidden="true" />
              <span className="reading-rail-label">{item.text}</span>
            </a>
          ))}
          </RailScroll>
        </nav>
      )}
      <div className="reading-session" ref={readerRef}>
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
              <button type="button" className="reading-language-toggle" onClick={toggleFullscreen}
                aria-pressed={fullscreen}>{fullscreen ? "退出全屏" : "全屏阅读"}</button>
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
          {fullscreenError && <p role="status">{fullscreenError}</p>}
          {translationError && <p role="status">{translationError}</p>}
          {mode === "rendered" && bilingual && translation ? (
            <div className="reading-parallel">
              <div className="reading-parallel-labels" aria-hidden="true"><span>中文</span><span>English</span></div>
              {translation.map((pair, index) => (
                <div className="reading-parallel-row" key={index}>
                  <div lang="zh-CN"><MarkdownContent content={sourceLanguage === "zh" ? pair.original : matchMarkdownBlock(pair.original, pair.translated)} /></div>
                  <div lang="en"><span className="reading-parallel-mobile-label">English</span><MarkdownContent content={sourceLanguage === "en" ? pair.original : matchMarkdownBlock(pair.original, pair.translated)} /></div>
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
      </div>
    </>
  );
}

// Translation services may strip Markdown prefixes. Restore block formatting
// from the source so quotes and headings retain the same visual treatment.
function matchMarkdownBlock(original: string, translated: string) {
  const prefix = original.match(/^(#{1,6}\s+|>\s*|[-*+]\s+|\d+\.\s+)/)?.[0];
  if (!prefix || translated.startsWith(prefix)) return translated;
  return prefix + translated.replace(/^(#{1,6}\s+|>\s*)/, "");
}
