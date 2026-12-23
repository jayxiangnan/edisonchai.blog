"use client";

import { useEffect, useState } from "react";
import type { ViewKind } from "@/lib/page-views";

export function ViewCount({
  count = 0,
  kind,
  id,
}: {
  count?: number;
  kind?: ViewKind;
  id?: string;
}) {
  const [current, setCurrent] = useState(count);
  useEffect(() => {
    const update = (event: Event) => {
      const detail = (event as CustomEvent<{ kind: ViewKind; id: string; views: number }>).detail;
      if (detail.kind === kind && detail.id === id) setCurrent(detail.views);
    };
    window.addEventListener("edison-view-count", update);
    return () => window.removeEventListener("edison-view-count", update);
  }, [kind, id]);
  return <span className="view-count">{current.toLocaleString("zh-CN")} 次浏览</span>;
}
