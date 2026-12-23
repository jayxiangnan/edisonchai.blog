"use client";

import { readingMinutes } from "@/lib/reading-time";

import { useEffect, useMemo, useRef, useState } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import rehypeSanitize from "rehype-sanitize";

type ViewMode = "split" | "edit" | "preview";

type Tool = {
  label: string;
  title: string;
  icon: React.ReactNode;
  /** 无选区时插入的占位文本 */
  insert: string;
  /** 有选区时：包裹选区的前后缀 */
  wrap?: [string, string];
  /** 行首前缀（列表/引用/标题） */
  linePrefix?: string;
};

const I = (path: React.ReactNode) => (
  <svg viewBox="0 0 24 24" aria-hidden="true">
    {path}
  </svg>
);

const TOOLS: Tool[] = [
  {
    label: "B",
    title: "加粗 (Ctrl+B)",
    icon: I(<path d="M6 4h8a4 4 0 014 4 4 4 0 01-4 4H6zM6 12h9a4 4 0 014 4 4 4 0 01-4 4H6z" />),
    insert: "**加粗文本**",
    wrap: ["**", "**"],
  },
  {
    label: "I",
    title: "斜体 (Ctrl+I)",
    icon: I(<path d="M19 4h-9M14 20H5M15 4L9 20" />),
    insert: "*斜体文本*",
    wrap: ["*", "*"],
  },
  {
    label: "S",
    title: "删除线",
    icon: I(<path d="M5 12h14M8 8c1-2 3-3 5-3 2 0 4 1 5 3M8 16c1 2 3 3 5 3 2 0 4-1 5-3" />),
    insert: "~~删除线~~",
    wrap: ["~~", "~~"],
  },
  {
    label: "H",
    title: "二级标题",
    icon: I(<path d="M6 4v16M18 4v16M6 12h12" />),
    insert: "## 标题",
    linePrefix: "## ",
  },
  {
    label: "Q",
    title: "引用",
    icon: I(<path d="M7 7h4v6a3 3 0 01-3 3M15 7h4v6a3 3 0 01-3 3" />),
    insert: "> 引用内容",
    linePrefix: "> ",
  },
  {
    label: "UL",
    title: "无序列表",
    icon: I(
      <>
        <path d="M9 6h11M9 12h11M9 18h11" />
        <circle cx="5" cy="6" r="1" />
        <circle cx="5" cy="12" r="1" />
        <circle cx="5" cy="18" r="1" />
      </>,
    ),
    insert: "- 列表项",
    linePrefix: "- ",
  },
  {
    label: "OL",
    title: "有序列表",
    icon: I(<path d="M10 6h10M10 12h10M10 18h10M4 6h2v4M4 10h3M4 15h3l-3 3h3" />),
    insert: "1. 列表项",
    linePrefix: "1. ",
  },
  {
    label: "Link",
    title: "链接",
    icon: I(
      <path d="M10 13a5 5 0 007.5.5l2-2a5 5 0 00-7-7l-1 1M14 11a5 5 0 00-7.5-.5l-2 2a5 5 0 007 7l1-1" />,
    ),
    insert: "[链接文字](https://example.com)",
    wrap: ["[", "](https://example.com)"],
  },
  {
    label: "Img",
    title: "图片",
    icon: I(
      <>
        <rect x="3" y="4" width="18" height="16" rx="2" />
        <circle cx="8.5" cy="9.5" r="1.5" />
        <path d="M21 16l-5-5-6 6" />
      </>,
    ),
    insert: "![图片描述](/media/xxx.jpg)",
    wrap: ["![", "](/media/xxx.jpg)"],
  },
  {
    label: "</>",
    title: "代码块",
    icon: I(<path d="M8 8l-4 4 4 4M16 8l4 4-4 4M14 5l-4 14" />),
    insert: "```js\n代码\n```",
    wrap: ["```js\n", "\n```"],
  },
  { label: "HR", title: "分割线", icon: I(<path d="M4 12h16" />), insert: "\n---\n" },
];

const EXPAND_ICON = I(<path d="M8 3H3v5M16 3h5v5M8 21H3v-5M16 21h5v-5" />);
const COMPRESS_ICON = I(<path d="M3 8h5V3M21 8h-5V3M3 16h5v5M21 16h-5v5" />);

type Props = {
  value: string;
  onChange: (value: string) => void;
};

export function MarkdownEditor({ value, onChange }: Props) {
  const editorRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const [mode, setMode] = useState<ViewMode>("split");
  const [nativeFullscreen, setNativeFullscreen] = useState(false);
  const [zenFullscreen, setZenFullscreen] = useState(false);
  const isFullscreen = nativeFullscreen || zenFullscreen;

  const stats = useMemo(() => {
    const chars = value.length;
    const words = value.trim() ? value.trim().split(/\s+/).length : 0;
    const minutes = readingMinutes(value);
    return { chars, words, minutes };
  }, [value]);

  function applyTool(tool: Tool) {
    const el = textareaRef.current;
    if (!el) return;
    const start = el.selectionStart;
    const end = el.selectionEnd;
    const selected = value.slice(start, end);
    let next: string;
    let cursorStart: number;
    let cursorEnd: number;

    if (tool.linePrefix) {
      // 行首前缀：对选中的每一行加前缀
      const lineStart = value.lastIndexOf("\n", start - 1) + 1;
      const block = value.slice(lineStart, end);
      const prefixed = block
        .split("\n")
        .map((line) => `${tool.linePrefix}${line}`)
        .join("\n");
      next = value.slice(0, lineStart) + prefixed + value.slice(end);
      cursorStart = lineStart;
      cursorEnd = lineStart + prefixed.length;
    } else if (tool.wrap) {
      const [before, after] = tool.wrap;
      const text =
        selected ||
        (tool.insert.startsWith("[")
          ? "链接文字"
          : tool.insert.startsWith("![")
            ? "图片描述"
            : tool.insert.startsWith("```")
              ? "代码"
              : tool.insert);
      next = value.slice(0, start) + before + text + after + value.slice(end);
      cursorStart = start + before.length;
      cursorEnd = cursorStart + text.length;
    } else {
      next = value.slice(0, start) + tool.insert + value.slice(end);
      cursorStart = start + tool.insert.length;
      cursorEnd = cursorStart;
    }

    onChange(next);
    requestAnimationFrame(() => {
      el.focus();
      el.setSelectionRange(cursorStart, cursorEnd);
    });
  }

  async function toggleFullscreen() {
    if (nativeFullscreen) {
      if (document.fullscreenElement) {
        await document.exitFullscreen().catch(() => undefined);
      }
      return;
    }
    if (zenFullscreen) {
      setZenFullscreen(false);
      return;
    }

    const el = editorRef.current;
    if (el?.requestFullscreen) {
      try {
        await el.requestFullscreen();
        return;
      } catch {
        // 部分嵌入环境禁用原生全屏，降级为页面内全屏
      }
    }
    setZenFullscreen(true);
  }

  const showEdit = mode === "split" || mode === "edit";
  const showPreview = mode === "split" || mode === "preview";

  useEffect(() => {
    const onFullscreenChange = () => {
      setNativeFullscreen(document.fullscreenElement === editorRef.current);
    };
    document.addEventListener("fullscreenchange", onFullscreenChange);
    return () => document.removeEventListener("fullscreenchange", onFullscreenChange);
  }, []);

  useEffect(() => {
    if (!isFullscreen) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = previous;
    };
  }, [isFullscreen]);

  useEffect(() => {
    if (!zenFullscreen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        setZenFullscreen(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [zenFullscreen]);

  useEffect(() => {
    if (!isFullscreen || !showEdit) return;
    const frame = requestAnimationFrame(() => textareaRef.current?.focus());
    return () => cancelAnimationFrame(frame);
  }, [isFullscreen, showEdit]);

  return (
    <div ref={editorRef} className={`md-editor${isFullscreen ? " md-editor--fullscreen" : ""}`}>
      <div className="md-toolbar">
        {TOOLS.map((tool, i) => (
          <span key={tool.title} style={{ display: "inline-flex", alignItems: "center" }}>
            {i === 3 || i === 7 ? <span className="md-tool-sep" /> : null}
            <button
              type="button"
              className="md-tool"
              title={tool.title}
              onClick={() => applyTool(tool)}
            >
              {tool.icon}
            </button>
          </span>
        ))}
        <div className="md-toolbar-right">
          {(["split", "edit", "preview"] as ViewMode[]).map((m) => (
            <button
              type="button"
              key={m}
              className={`md-mode ${mode === m ? "active" : ""}`}
              onClick={() => setMode(m)}
            >
              {m === "split" ? "分屏" : m === "edit" ? "编辑" : "预览"}
            </button>
          ))}
          <button
            type="button"
            className={`md-fullscreen${isFullscreen ? " active" : ""}`}
            onClick={toggleFullscreen}
            title={isFullscreen ? "退出全屏 (Esc)" : "全屏编辑 (Esc 退出)"}
            aria-label={isFullscreen ? "退出全屏" : "全屏编辑"}
          >
            {isFullscreen ? COMPRESS_ICON : EXPAND_ICON}
            <span>{isFullscreen ? "退出全屏" : "全屏"}</span>
          </button>
        </div>
      </div>

      <div className={`md-body md-mode-${mode}`}>
        {showEdit && (
          <div className="md-pane">
            <div className="md-pane-head">
              <span className="md-dot">
                <i />
                MARKDOWN 源码
              </span>
              <span>UTF-8</span>
            </div>
            <textarea
              ref={textareaRef}
              className="md-source"
              value={value}
              onChange={(e) => onChange(e.target.value)}
              spellCheck={false}
              placeholder={"## 小节标题\n\n正文内容…"}
            />
          </div>
        )}
        {showPreview && (
          <div className="md-pane">
            <div className="md-pane-head">
              <span className="md-dot preview">
                <i />
                实时预览
              </span>
              <span>渲染视图</span>
            </div>
            <div className="md-preview">
              {value.trim() ? (
                <div className="prose md-prose">
                  <ReactMarkdown remarkPlugins={[remarkGfm]} rehypePlugins={[rehypeSanitize]}>
                    {value}
                  </ReactMarkdown>
                </div>
              ) : (
                <p className="md-preview-empty">在左侧输入 Markdown，这里会实时显示渲染结果。</p>
              )}
            </div>
          </div>
        )}
      </div>

      <div className="md-status">
        <div className="md-stat-left">
          <span>
            <b>{stats.chars}</b> 字符
          </span>
          <span>
            <b>{stats.words}</b> 词
          </span>
          <span>
            约 <b>{stats.minutes}</b> 分钟阅读
          </span>
        </div>
        <div className="md-stat-right">
          <span>Markdown · GFM</span>
        </div>
      </div>
    </div>
  );
}
