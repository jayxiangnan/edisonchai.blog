import type { ReactNode } from "react";

export function SectionHeading({ index, title, action }: { index: string; title: ReactNode; action?: ReactNode }) {
  return (
    <div className="section-head">
      <div>
        <p className="eyebrow"><i aria-hidden="true" />{index}</p>
        <h2>{title}</h2>
      </div>
      {action}
    </div>
  );
}
