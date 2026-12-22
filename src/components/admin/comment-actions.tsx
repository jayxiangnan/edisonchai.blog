"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

interface Props {
  id: string;
  status: "visible" | "hidden";
  author: string;
}

export function CommentActions({ id, status, author }: Props) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function toggle() {
    setBusy(true);
    setError("");
    try {
      const response = await fetch(`/api/admin/comments/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: status === "visible" ? "hidden" : "visible" }),
      });
      if (!response.ok) throw new Error();
      router.refresh();
    } catch {
      setError("操作失败");
      setBusy(false);
    }
  }

  async function remove() {
    if (!confirm(`确定删除 ${author} 的这条评论吗？其下回复也会一并删除。`)) return;
    setBusy(true);
    setError("");
    try {
      const response = await fetch(`/api/admin/comments/${id}`, { method: "DELETE" });
      if (!response.ok) throw new Error();
      router.refresh();
    } catch {
      setError("删除失败");
      setBusy(false);
    }
  }

  return (
    <div className="row-actions">
      <button type="button" onClick={toggle} disabled={busy}>{status === "visible" ? "隐藏" : "显示"}</button>
      <button type="button" onClick={remove} disabled={busy}>删除</button>
      {error && <span className="admin-cell-sub">{error}</span>}
    </div>
  );
}
