"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { MEDIA_LIMITS, type MediaType } from "@/lib/media/types";

export function UploadZone() {
  const router = useRouter();
  const input = useRef<HTMLInputElement>(null);
  const [drag, setDrag] = useState(false);
  const [status, setStatus] = useState("");
  const [error, setError] = useState("");

  async function upload(file: File) {
    setError("");
    setStatus(`正在上传 ${file.name} …`);
    try {
      const signRes = await fetch("/api/media/sign", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: file.name, mime: file.type, size: file.size }),
      });
      if (!signRes.ok) {
        const data = (await signRes.json()) as { error?: string };
        throw new Error(data.error ?? "签名失败");
      }
      const ticket = (await signRes.json()) as { uploadUrl: string; publicPath: string; method: string };
      const putRes = await fetch(ticket.uploadUrl, {
        method: ticket.method,
        headers: { "Content-Type": file.type },
        body: file,
      });
      if (!putRes.ok) throw new Error("上传失败");
      setStatus(`已上传 ${ticket.publicPath}`);
      router.refresh();
    } catch (e) {
      setError(e instanceof Error ? e.message : "上传失败");
    } finally {
      setStatus("");
    }
  }

  const accept = Object.values(MEDIA_LIMITS).flatMap((x) => [...x.mime]).join(",");

  return (
    <div>
      <div
        className={`dropzone ${drag ? "is-drag" : ""}`}
        role="button"
        tabIndex={0}
        onClick={() => input.current?.click()}
        onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") input.current?.click(); }}
        onDragOver={(e) => { e.preventDefault(); setDrag(true); }}
        onDragLeave={() => setDrag(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDrag(false);
          const file = e.dataTransfer.files[0];
          if (file) void upload(file);
        }}
      >
        <svg className="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 16V4M7 9l5-5 5 5M4 16v3h16v-3" /></svg>
        <b>拖放文件到此处，或点击选择</b>
        <span>图片 ≤10MB · 音频 ≤50MB · 视频 ≤200MB</span>
      </div>
      <input
        ref={input}
        type="file"
        accept={accept}
        hidden
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (file) void upload(file);
          e.target.value = "";
        }}
      />
      {status && <p className="form-error" style={{ color: "var(--accent)" }} role="status">{status}</p>}
      {error && <p className="form-error" role="alert">{error}</p>}
    </div>
  );
}
