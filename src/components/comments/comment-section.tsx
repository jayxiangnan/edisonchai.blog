"use client";

import { useCallback, useEffect, useState } from "react";
import type { CommentTargetType, CommentView } from "@/lib/comments/types";

interface Props {
  targetType: CommentTargetType;
  targetSlug: string;
}

interface ReplyTarget {
  id: string;
  author: string;
}

const AUTHOR_KEY = "edison_comment_author";

function formatDate(value: string): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  return new Intl.DateTimeFormat("zh-CN", {
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).format(date);
}

function initial(name: string): string {
  return Array.from(name.trim())[0]?.toUpperCase() || "?";
}

export function CommentSection({ targetType, targetSlug }: Props) {
  const [comments, setComments] = useState<CommentView[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [author, setAuthor] = useState("");
  const [body, setBody] = useState("");
  const [website, setWebsite] = useState("");
  const [replyTo, setReplyTo] = useState<ReplyTarget | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const load = useCallback(async () => {
    const query = new URLSearchParams({ type: targetType, slug: targetSlug });
    const response = await fetch(`/api/comments?${query}`, { cache: "no-store" });
    if (!response.ok) return;
    const data = await response.json();
    setComments(data.comments ?? []);
    setTotal(data.total ?? 0);
  }, [targetType, targetSlug]);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        await load();
        if (!active) return;
        try {
          const saved = localStorage.getItem(AUTHOR_KEY);
          if (saved) setAuthor(saved);
        } catch {
          // 隐私模式下忽略
        }
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => { active = false; };
  }, [load]);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submitting) return;
    setError("");
    setNotice("");
    setSubmitting(true);
    try {
      const response = await fetch("/api/comments", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          targetType,
          targetSlug,
          parentId: replyTo?.id ?? null,
          author,
          body,
          website,
        }),
      });
      const data = await response.json();
      if (!response.ok) {
        setError(data.error ?? "评论提交失败，请稍后重试");
        return;
      }
      setComments(data.comments ?? []);
      setTotal(data.total ?? 0);
      setBody("");
      setWebsite("");
      setReplyTo(null);
      setNotice("评论已发布");
      try {
        localStorage.setItem(AUTHOR_KEY, author.trim());
      } catch {
        // 忽略存储失败
      }
    } catch {
      setError("网络异常，评论提交失败");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <section className="comment-section" id="comments" aria-label="评论讨论">
      <header className="comment-head">
        <p className="eyebrow"><i aria-hidden="true" />DISCUSSION / 评论</p>
        <span className="comment-count">{String(total).padStart(2, "0")}</span>
      </header>

      <form className="comment-form" onSubmit={handleSubmit}>
        {replyTo && (
          <div className="comment-reply-banner">
            <span>回复 @{replyTo.author}</span>
            <button type="button" onClick={() => setReplyTo(null)} aria-label="取消回复">取消</button>
          </div>
        )}
        <div className="comment-form-row">
          <label className="comment-field">
            <span>昵称</span>
            <input
              type="text"
              value={author}
              onChange={(event) => setAuthor(event.target.value)}
              placeholder="怎么称呼你"
              maxLength={24}
              required
            />
          </label>
          <div className="comment-honeypot" aria-hidden="true">
            <label htmlFor={`website-${targetType}`}>网站</label>
            <input
              id={`website-${targetType}`}
              type="text"
              tabIndex={-1}
              autoComplete="off"
              value={website}
              onChange={(event) => setWebsite(event.target.value)}
            />
          </div>
        </div>
        <label className="comment-field">
          <span>内容</span>
          <textarea
            value={body}
            onChange={(event) => setBody(event.target.value)}
            placeholder="写下你的想法或问题…"
            maxLength={1000}
            rows={3}
            required
          />
        </label>
        <div className="comment-form-foot">
          <span className="comment-hint">纯文本 · 最多 1000 字 · 评论即时显示</span>
          <button className="btn btn-primary btn-sm" type="submit" disabled={submitting}>
            {submitting ? "发布中…" : replyTo ? "发布回复" : "发布评论"}
          </button>
        </div>
        {error && <p className="comment-feedback is-error" role="alert">{error}</p>}
        {notice && <p className="comment-feedback is-ok" role="status">{notice}</p>}
      </form>

      <div className="comment-list" aria-live="polite">
        {loading ? (
          <p className="comment-empty">加载讨论中…</p>
        ) : comments.length === 0 ? (
          <p className="comment-empty">还没有讨论，写下第一条想法吧。</p>
        ) : (
          comments.map((item) => (
            <article className="comment-item" key={item.id}>
              <div className="comment-avatar" aria-hidden="true">{initial(item.author)}</div>
              <div className="comment-body">
                <div className="comment-meta">
                  <b>{item.author}</b>
                  {item.isAdmin && <span className="comment-badge">作者</span>}
                  <time dateTime={item.createdAt}>{formatDate(item.createdAt)}</time>
                </div>
                <p className="comment-text">{item.body}</p>
                <div className="comment-actions">
                  <button
                    type="button"
                    onClick={() => {
                      setReplyTo({ id: item.id, author: item.author });
                      setNotice("");
                      setError("");
                    }}
                  >
                    回复
                  </button>
                </div>

                {item.replies.length > 0 && (
                  <div className="comment-replies">
                    {item.replies.map((reply) => (
                      <div className="comment-reply" key={reply.id}>
                        <div className="comment-reply-avatar" aria-hidden="true">{initial(reply.author)}</div>
                        <div className="comment-body">
                          <div className="comment-meta">
                            <b>{reply.author}</b>
                            {reply.isAdmin && <span className="comment-badge">作者</span>}
                            {reply.replyTo && <span className="comment-reply-to">回复 @{reply.replyTo}</span>}
                            <time dateTime={reply.createdAt}>{formatDate(reply.createdAt)}</time>
                          </div>
                          <p className="comment-text">{reply.body}</p>
                          <div className="comment-actions">
                            <button
                              type="button"
                              onClick={() => {
                                setReplyTo({ id: reply.id, author: reply.author });
                                setNotice("");
                                setError("");
                              }}
                            >
                              回复
                            </button>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </article>
          ))
        )}
      </div>
    </section>
  );
}
