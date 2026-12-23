"use client";
import { RouteButton } from "@/components/ui/route-button";

import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useMemo } from "react";
import type { Article } from "@/lib/content/types";
import { EmptyState } from "@/components/ui/empty-state";
import { ViewCount } from "@/components/ui/view-count";

export function BlogExplorer({
  items,
  counts,
  views,
}: {
  items: Article[];
  counts: Array<{ name: string; count: number }>;
  views: Record<string, number>;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const active = params.get("category") ?? "全部";

  const filtered = useMemo(
    () => (active === "全部" ? items : items.filter((x) => x.category === active)),
    [active, items],
  );

  function select(name: string) {
    const next = new URLSearchParams(params.toString());
    if (name === "全部") next.delete("category");
    else next.set("category", name);
    router.replace(`${pathname}${next.size ? `?${next}` : ""}`, { scroll: false });
  }

  if (items.length === 0) {
    return (
      <div className="empty-inline">
        <EmptyState
          code="0"
          eyebrow="INDEX / EMPTY"
          title="还没有文章"
          description="第一篇文章正在路上。等我把想法整理清楚，它会先出现在这里。"
          compact
          action={
            <Link className="btn btn-secondary" href="/">
              回到首页
            </Link>
          }
        />
      </div>
    );
  }

  return (
    <>
      <div className="filters" role="group" aria-label="按分类筛选">
        {counts.map((c) => (
          <button
            key={c.name}
            className={`filter ${c.name === active ? "is-active" : ""}`}
            aria-pressed={c.name === active}
            onClick={() => select(c.name)}
          >
            {c.name}
            <em>{c.count}</em>
          </button>
        ))}
      </div>
      {filtered.length === 0 ? (
        <div className="empty-inline">
          <EmptyState
            code="0"
            eyebrow="INDEX / EMPTY"
            title={`「${active}」分类下还没有文章`}
            description="这个分类暂时是空的，换个分类看看，或回到全部文章。"
            compact
            action={
              <button className="btn btn-secondary" onClick={() => select("全部")}>
                <svg className="icon" viewBox="0 0 24 24" aria-hidden="true">
                  <path d="M3 12a9 9 0 1 0 3-6.7M3 4v5h5" />
                </svg>
                查看全部文章
              </button>
            }
          />
        </div>
      ) : (
        <>
          <ul className="post-list">
            {filtered.map((post) => (
              <li className={`post-row ${post.featured ? "is-featured" : ""}`} key={post.slug}>
                <span className="pdate">{post.date}</span>
                <div className="pbody">
                  <h3>
                    <RouteButton className="route-title-button" href={`/blog/${post.slug}`}>{post.title}</RouteButton>
                  </h3>
                  <p>{post.description}</p>
                </div>
                <div className="pmeta">
                  <span className="cat">{post.category}</span>
                  <span className="time">{post.readingTime} 分钟</span>
                  <ViewCount count={views[post.slug]} />
                </div>
              </li>
            ))}
          </ul>
          <div className="list-foot">
            <span>共 {filtered.length} 篇</span>
            <span>按发布时间倒序</span>
          </div>
        </>
      )}
    </>
  );
}
