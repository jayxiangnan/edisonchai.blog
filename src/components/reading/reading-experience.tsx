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
};

export function ReadingExperience({ content, toc, title }: Props) {
  const articleRef = useRef<HTMLDivElement>(null);
  const [mode, setMode] = useState<"rendered" | "source">("rendered");
  const [progress, setProgress] = useState(0);
  const [activeId, setActiveId] = useState("");
  const [copied, setCopied] = useState(false);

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
                onClick={() => setMode("rendered")}
              >
                排版阅读
              </button>
              <button
                type="button"
                className={mode === "source" ? "active" : ""}
                onClick={() => setMode("source")}
              >
                Markdown 源码
              </button>
            </div>
            <div className="reading-mode-meta">
              <ArticleSpeaker key={title} title={title} description="" body={content} />
              {mode === "source" && (
                <button type="button" className="reading-copy" onClick={copySource}>
                  {copied ? "已复制" : "复制源码"}
                </button>
              )}
            </div>
          </div>

          {mode === "rendered" ? (
            <MarkdownContent content={content} className="reading-prose" />
          ) : (
            <pre className="reading-source">
              <code>{content}</code>
            </pre>
          )}
        </div>

        {toc.length > 0 && mode === "rendered" && (
          <aside className="reading-toc" aria-label="本页目录">
            <p className="reading-toc-title">本页目录</p>
            <nav>
              {toc.map((item) => (
                <a
                  key={`${item.id}-${item.text}`}
                  href={`#${item.id}`}
                  className={`${item.level === 3 ? "is-sub" : ""}${activeId === item.id ? " is-active" : ""}`}
                >
                  {item.text}
                </a>
              ))}
            </nav>
          </aside>
        )}
      </div>
    </>
  );
}
