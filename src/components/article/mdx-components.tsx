import { isValidElement, type ReactNode } from "react";
import { CopyButton } from "@/components/ui/copy-button";
import { slugify } from "@/lib/toc";
import { MediaFigure } from "@/components/media/media-figure";

function textOf(node: ReactNode): string {
  if (typeof node === "string" || typeof node === "number") return String(node);
  if (Array.isArray(node)) return node.map(textOf).join("");
  if (isValidElement<{ children?: ReactNode }>(node)) return textOf(node.props.children);
  return "";
}

export const mdxComponents = {
  h2: ({ children }: { children: ReactNode }) => (
    <h2 id={slugify(textOf(children))}>{children}</h2>
  ),
  h3: ({ children }: { children: ReactNode }) => (
    <h3 id={slugify(textOf(children))}>{children}</h3>
  ),
  pre: ({ children }: { children: ReactNode }) => {
    const code = isValidElement<{ children?: ReactNode; className?: string }>(children) ? children : undefined;
    const raw = code ? textOf(code.props.children) : textOf(children);
    const className = code?.props.className ?? "";
    const lang = /language-([\w-]+)/.exec(className)?.[1] ?? "text";
    return (
      <div className="code">
        <div className="code-head">
          <span className="dots" aria-hidden="true"><i /><i /><i /></span>
          <span className="lang">{lang}</span>
          <span className="copy"><CopyButton text={raw} /></span>
        </div>
        <pre>{children}</pre>
      </div>
    );
  },
  blockquote: ({ children }: { children: ReactNode }) => <blockquote>{children}</blockquote>,
  img: ({ src, alt }: { src?: string; alt?: string }) => (
    <MediaFigure src={src ?? ""} alt={alt ?? ""} />
  ),
};
