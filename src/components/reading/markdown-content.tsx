"use client";

import type { ReactNode } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import rehypeSanitize from "rehype-sanitize";
import { slugify } from "@/lib/toc";
import { MediaFigure } from "@/components/media/media-figure";

function textOf(node: ReactNode): string {
  if (typeof node === "string" || typeof node === "number") return String(node);
  if (Array.isArray(node)) return node.map(textOf).join("");
  if (node && typeof node === "object" && "props" in node) {
    return textOf((node as { props?: { children?: ReactNode } }).props?.children);
  }
  return "";
}

function Heading({ level, children }: { level: 1 | 2 | 3 | 4 | 5 | 6; children?: ReactNode }) {
  const Tag = `h${level}` as "h1" | "h2" | "h3" | "h4" | "h5" | "h6";
  const text = textOf(children).trim();
  return <Tag id={slugify(text) || `heading-${level}`}>{children}</Tag>;
}

const HEADINGS = {
  h1: (props: { children?: ReactNode }) => <Heading level={1} {...props} />,
  h2: (props: { children?: ReactNode }) => <Heading level={2} {...props} />,
  h3: (props: { children?: ReactNode }) => <Heading level={3} {...props} />,
  h4: (props: { children?: ReactNode }) => <Heading level={4} {...props} />,
  h5: (props: { children?: ReactNode }) => <Heading level={5} {...props} />,
  h6: (props: { children?: ReactNode }) => <Heading level={6} {...props} />,
};

export function MarkdownContent({ content, className = "" }: { content: string; className?: string }) {
  return (
    <div className={`prose ${className}`.trim()}>
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        rehypePlugins={[rehypeSanitize]}
        components={{
          ...HEADINGS,
          img: ({ src, alt }) => <MediaFigure src={typeof src === "string" ? src : ""} alt={alt ?? ""} />,
        }}
      >
        {content}
      </ReactMarkdown>
    </div>
  );
}
