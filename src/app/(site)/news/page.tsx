import { seoPage } from "@/lib/seo";
import { RouteButton } from "@/components/ui/route-button";
import Link from "next/link";
import type { Metadata } from "next";
import { newsItems, recentNews } from "@/lib/news";
import { EmptyState } from "@/components/ui/empty-state";
import { ViewCount } from "@/components/ui/view-count";
import { viewCounts } from "@/lib/page-views";
import { newsCategories } from "@/lib/news-feeds";
import { readingStats } from "@/lib/reading-time";

export const metadata = seoPage("/news", "资讯", "科技、产品与行业资讯的持续整理，提供来源链接与英汉阅读。");
export const dynamic = "force-dynamic";

export default async function NewsPage({
  searchParams,
}: {
  searchParams: Promise<{ category?: string }>;
}) {
  const requested = (await searchParams).category;
  const category = newsCategories.find((value) => value === requested);
  const all = newsItems();
  const items = category ? all.filter((item) => item.category === category) : recentNews();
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
            ? `共 ${items.length} 条资讯，按分类轮换展示近期内容。`
            : "资讯内容正在整理中，之后会在这里持续更新。"}
        </p>
      </header>
      <nav className="news-filters" aria-label="资讯分类">
        {["全部", ...newsCategories].map((value) => (
          <Link
            key={value}
            href={value === "全部" ? "/news" : `/news?category=${encodeURIComponent(value)}`}
            aria-current={(category ?? "全部") === value ? "page" : undefined}
          >
            {value}
          </Link>
        ))}
      </nav>
      {items.length ? (
        <ul className="news-list">
          {items.map((item) => {
            const stats = readingStats(item.translatedBody || item.body);
            return (
              <li key={item.slug}>
                <p className="news-meta">
                  {item.category} · {item.date} · 约 {stats.characters.toLocaleString("zh-CN")} 字 ·{" "}
                  {item.sourceUrl && item.contentScope !== "full" ? "摘要 " : ""}约 {stats.minutes}{" "}
                  分钟 · <ViewCount count={views[item.slug]} />
                </p>
                <h2>
                  <RouteButton className="route-title-button" href={`/news/${encodeURIComponent(item.slug)}`}>{item.title}</RouteButton>
                </h2>
                <p>{item.description}</p>
              </li>
            );
          })}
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
