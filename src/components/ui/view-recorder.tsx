"use client";

import { useEffect } from "react";
import type { ViewKind } from "@/lib/page-views";

export function ViewRecorder({ kind, id }: { kind: ViewKind; id: string }) {
  useEffect(() => {
    // Session-scoped deduplication also covers React Strict Mode remounts.
    const key = `edison-view:${kind}:${id}`;
    try {
      if (sessionStorage.getItem(key)) return;
      sessionStorage.setItem(key, "1");
    } catch {
      return;
    }
    void fetch("/api/views", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ kind, key: id }),
      keepalive: true,
    })
      .then(async (response) => {
        if (!response.ok) sessionStorage.removeItem(key);
        else {
          const result = (await response.json()) as { views: number };
          window.dispatchEvent(
            new CustomEvent("edison-view-count", { detail: { kind, id, views: result.views } }),
          );
        }
      })
      .catch(() => sessionStorage.removeItem(key));
  }, [kind, id]);
  return null;
}
