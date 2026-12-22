import type { ReactNode } from "react";

type SectionEmptyProps = {
  /** 等宽信号标签，如 "FEED / IDLE" */
  eyebrow: string;
  title: string;
  description: string;
  /** 操作区，通常是一组 Link 按钮 */
  action?: ReactNode;
};

/**
 * 首页区块级空状态：横向面板，用于「最新文章」「项目」等区块无内容时占位。
 * 延续 Lumen 语言（轨道环 / 渐变码 / 信号线 / 菱形节点），比整页 EmptyState 更轻。
 */
export function SectionEmpty({ eyebrow, title, description, action }: SectionEmptyProps) {
  return (
    <div className="section-empty">
      <div className="section-empty-visual" aria-hidden="true">
        <svg viewBox="0 0 120 120" className="se-svg">
          <circle cx="60" cy="60" r="50" className="se-ring" />
          <circle cx="60" cy="60" r="50" className="se-arc" />
          <circle cx="60" cy="10" r="2.5" className="se-node" />
          <circle cx="110" cy="60" r="2" className="se-node se-node-2" />
          <path d="M60 60 L60 22" className="se-signal" />
          <path d="M60 60 L92 60" className="se-signal se-signal-2" />
          <rect x="56" y="56" width="8" height="8" className="se-core" transform="rotate(45 60 60)" />
        </svg>
        <span className="se-zero">0</span>
      </div>
      <div className="section-empty-copy">
        <p className="eyebrow"><i aria-hidden="true" />{eyebrow}</p>
        <h3>{title}</h3>
        <p>{description}</p>
        {action && <div className="section-empty-actions">{action}</div>}
      </div>
    </div>
  );
}
