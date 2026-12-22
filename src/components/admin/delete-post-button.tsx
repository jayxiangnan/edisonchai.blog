"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";

type Props = {
  slug: string;
  title: string;
  /** inline=列表行内文字按钮；button=表单里的危险按钮 */
  variant?: "inline" | "button";
  /** 删除成功后跳转（编辑页用），不传则原地刷新（列表页用） */
  redirectTo?: string;
  /** API 路径，默认文章；项目等模块可覆盖 */
  endpoint?: string;
  /** 弹窗与按钮文案中的对象名，默认「文章」 */
  noun?: string;
};

export function DeletePostButton({
  slug,
  title,
  variant = "inline",
  redirectTo,
  endpoint = "/api/admin/posts",
  noun = "文章",
}: Props) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState("");
  const cancelRef = useRef<HTMLButtonElement>(null);
  const confirmRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape" && !deleting) {
        setOpen(false);
        return;
      }
      if (event.key === "Tab") {
        const nodes = [cancelRef.current, confirmRef.current].filter(
          (node): node is HTMLButtonElement => Boolean(node) && !node!.disabled
        );
        if (nodes.length === 0) return;
        const first = nodes[0];
        const last = nodes[nodes.length - 1];
        if (event.shiftKey && document.activeElement === first) {
          event.preventDefault();
          last.focus();
        } else if (!event.shiftKey && document.activeElement === last) {
          event.preventDefault();
          first.focus();
        }
      }
    };
    document.addEventListener("keydown", onKey);
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    cancelRef.current?.focus();
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = previousOverflow;
    };
  }, [open, deleting]);

  async function confirmDelete() {
    setDeleting(true);
    setError("");
    try {
      const res = await fetch(`${endpoint}/${encodeURIComponent(slug)}`, {
        method: "DELETE",
      });
      if (!res.ok) {
        const data = (await res.json().catch(() => ({}))) as { error?: string };
        throw new Error(data.error ?? "删除失败，请重试");
      }
      setOpen(false);
      if (redirectTo) router.push(redirectTo);
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "删除失败，请重试");
      setDeleting(false);
    }
  }

  return (
    <>
      <button
        type="button"
        className={variant === "inline" ? "row-del" : "btn btn-danger"}
        onClick={() => {
          setError("");
          setOpen(true);
        }}
      >
        {variant === "inline" ? "删除" : `删除${noun}`}
      </button>

      {open && (
        <div
          className="modal-overlay"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget && !deleting) setOpen(false);
          }}
        >
          <div
            className="modal-card"
            role="alertdialog"
            aria-modal="true"
            aria-labelledby="delete-post-title"
            aria-describedby="delete-post-desc"
          >
            <div className="modal-icon" aria-hidden="true">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
                <path d="M3 6h18M8 6V4h8v2M19 6l-1 14H6L5 6" />
                <path d="M10 11v5M14 11v5" />
              </svg>
            </div>
            <div className="modal-copy">
              <h3 id="delete-post-title">删除{noun}</h3>
              <p id="delete-post-desc">
                确认删除 <strong>《{title}》</strong>？
                <br />
                {noun}数据将从磁盘永久移除，此操作不可撤销。
              </p>
            </div>
            {error && (
              <p className="form-error" role="alert">{error}</p>
            )}
            <div className="modal-actions">
              <button
                ref={cancelRef}
                type="button"
                className="btn btn-secondary"
                onClick={() => setOpen(false)}
                disabled={deleting}
              >
                取消
              </button>
              <button
                ref={confirmRef}
                type="button"
                className="btn btn-danger"
                onClick={confirmDelete}
                disabled={deleting}
              >
                {deleting ? "删除中…" : "确认删除"}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

/** 项目模块复用同一套确认弹窗，只替换 API 与文案。 */
export function DeleteProjectButton(
  props: Omit<Props, "endpoint" | "noun">,
) {
  return <DeletePostButton {...props} endpoint="/api/admin/projects" noun="项目" />;
}
