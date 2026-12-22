"use client";

import { useState } from "react";
import type { MediaAsset } from "@/lib/media/types";

export function MediaLibrary({ items }: { items: MediaAsset[] }) {
  const [copied, setCopied] = useState("");

  if (!items.length) {
    return <p style={{ marginTop: 24, fontSize: 13, color: "var(--muted)" }}>媒体库为空。上传第一张图片或音视频吧。</p>;
  }

  return (
    <div className="media-grid">
      {items.map((item) => (
        <div className="media-item" key={item.id}>
          <div className="thumb">
            {item.type === "image" ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={item.path} alt={item.alt} loading="lazy" />
            ) : (
              <svg className="icon" viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="5" width="18" height="14" rx="2" /><path d="M10 9l5 3-5 3V9Z" /></svg>
            )}
          </div>
          <div className="info">
            <b title={item.path}>{item.alt || item.path.split("/").pop()}</b>
            <span>{item.type} · {(item.size / 1024).toFixed(0)} KB</span>
            <button
              className="copy-path"
              onClick={() => {
                navigator.clipboard.writeText(item.path).then(() => {
                  setCopied(item.id);
                  setTimeout(() => setCopied(""), 1500);
                });
              }}
            >{copied === item.id ? "已复制路径" : "复制路径"}</button>
          </div>
        </div>
      ))}
    </div>
  );
}
