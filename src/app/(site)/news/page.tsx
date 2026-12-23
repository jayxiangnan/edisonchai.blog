import Link from "next/link";
import type { Metadata } from "next";
import { newsItems } from "@/lib/news";
import { EmptyState } from "@/components/ui/empty-state";
import { ViewCount } from "@/components/ui/view-count";
import { viewCounts } from "@/lib/page-views";

export const metadata: Metadata = { title: "资讯" };
export const dynamic = "force-dynamic";

export default function NewsPage() {
  const items = newsItems();
  const views = viewCounts("news");
  return (
    <section className="news-section">
      <header className="page-head">
        <p className="eyebrow">
          <i aria-hidden="true" />
          NEWS / 资讯
        </p>
        <h1>动态与资讯</h1>
        <p>
          {items.length
            ? `共 ${items.length} 条资讯，按发布时间排列。`
            : "资讯内容正在整理中，之后会在这里持续更新。"}
        </p>
      </header>
      {items.length ? (
        <ul className="news-list">
          {items.map((item) => (
            <li key={item.slug}>
              <p className="news-meta">
                {item.category} · {item.date} · <ViewCount count={views[item.slug]} />
              </p>
              <h2>
                <Link href={`/news/${encodeURIComponent(item.slug)}`}>{item.title}</Link>
              </h2>
              <p>{item.description}</p>
            </li>
          ))}
        </ul>
      ) : (
        <div className="empty-inline">
          <EmptyState
            code="0"
            eyebrow="NEWS / EMPTY"
            title="还没有已发布的资讯"
            description="新的动态整理好后会在这里出现。你可以先看看已经发布的文章或连载。"
            compact
            action={
              <Link className="btn btn-primary" href="/blog">
                浏览文章
              </Link>
            }
            links={
              <Link className="btn btn-secondary" href="/reading">
                看看连载
              </Link>
            }
          />
        </div>
      )}
    </section>
  );
}
