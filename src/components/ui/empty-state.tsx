import type { ReactNode } from "react";

type EmptyStateProps = {
  /** 大号标识，如 "404" 或 "0"。传 null 显示图形无文字。 */
  code?: string | null;
  /** 等宽小标签，如 "ERROR / 404" 或 "INDEX / EMPTY" */
  eyebrow?: string;
  title: string;
  description: string;
  /** 主操作按钮，通常是 Link 或 button */
  action?: ReactNode;
  /** 次要链接组，如「返回首页 / 浏览文章」 */
  links?: ReactNode;
  /** 扁平化模式：用于列表筛选无结果等内联场景 */
  compact?: boolean;
};

/**
 * 统一的空状态视觉，采用 Lumen 语言：轨道环 + 渐变码 + 信号线 + 菱形节点。
 * 用于 404 页面、文章筛无结果、后台未找到等所有「未命中」场景。
 */
export function EmptyState({
  code = "404",
  eyebrow = "ERROR / 404",
  title,
  description,
  action,
  links,
  compact = false,
}: EmptyStateProps) {
  return (
    <div className={`empty-state ${compact ? "is-compact" : ""}`}>
      <div className="empty-orbit" aria-hidden="true">
        <svg viewBox="0 0 120 120" className="empty-orbit-svg">
          <circle cx="60" cy="60" r="52" className="eo-ring" />
          <circle cx="60" cy="60" r="52" className="eo-arc" />
          <circle cx="60" cy="8" r="2.5" className="eo-node" />
          <circle cx="112" cy="60" r="2" className="eo-node eo-node-2" />
          <path d="M60 20 L60 34" className="eo-tick" />
        </svg>
        {code && <span className="empty-code">{code}</span>}
      </div>
      <p className="eyebrow"><i aria-hidden="true" />{eyebrow}</p>
      <h1 className="empty-title">{title}</h1>
      <p className="empty-desc">{description}</p>
      {(action || links) && (
        <div className="empty-actions">
          {action}
          {links}
        </div>
      )}
    </div>
  );
}
