import { seoPage } from "@/lib/seo";
import Link from "next/link";
import { RouteButton } from "@/components/ui/route-button";
import type { Metadata } from "next";
import { readingRepository } from "@/lib/reading/repository";
import { seriesMinutes } from "@/lib/reading-time";
import { viewCounts } from "@/lib/page-views";
import { ViewCount } from "@/components/ui/view-count";
import { EmptyState } from "@/components/ui/empty-state";

export const metadata: Metadata = seoPage("/reading", "阅读", "按系列阅读长篇连载、教程与深度整理。");

export const dynamic = "force-dynamic";

export default function ReadingIndex() {
  const series = readingRepository.published();
  const views = viewCounts("reading");
  const chapterCount = series.reduce((sum, item) => sum + item.chapters.length, 0);

  return (
    <>
      <header className="page-head">
        <p className="eyebrow">
          <i aria-hidden="true" />
          READING / 连载
        </p>
        <h1>把零散的内容，读成一条完整的线</h1>
        <p>
          {series.length
            ? `共 ${series.length} 个系列 · ${chapterCount} 个章节，按目录顺序进入阅读。`
            : "系列连载正在整理中，之后会在这里持续更新。"}
        </p>
      </header>

      {series.length === 0 ? (
        <div className="empty-inline">
          <EmptyState
            code="0"
            eyebrow="READING / EMPTY"
            title="连载目录还在准备"
            description="长篇内容会按系列整理到这里。你可以先看看已经发布的文章。"
            compact
            action={
              <Link className="btn btn-primary" href="/blog">
                浏览文章
              </Link>
            }
            links={
              <Link className="btn btn-secondary" href="/projects">
                看看项目
              </Link>
            }
          />
        </div>
      ) : (
        <div className="reading-series-grid">
          {series.map((item, index) => {
            const minutes = seriesMinutes(item.chapters);
            return (
              <RouteButton
                key={item.slug}
                href={`/reading/${encodeURIComponent(item.slug)}`}
                className={`reading-series-card${item.featured ? " is-featured" : ""}`}
              >
                <div className="reading-series-top">
                  <span className="reading-series-index">{String(index + 1).padStart(2, "0")}</span>
                  {item.featured && <span className="reading-series-featured">精选连载</span>}
                </div>
                <h2>{item.title}</h2>
                <p>{item.description}</p>
                <div className="reading-series-meta">
                  <ViewCount count={views[item.slug]} />
                  <span>{item.chapters.length} 章</span>
                  <span>约 {minutes} 分钟</span>
                  <span className="reading-series-enter">进入目录 →</span>
                </div>
              </RouteButton>
            );
          })}
        </div>
      )}
    </>
  );
}
