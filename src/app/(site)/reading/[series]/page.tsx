import { seoPage, jsonLd, siteUrl } from "@/lib/seo";
import { RouteButton } from "@/components/ui/route-button";
import { SeriesRail } from "@/components/reading/series-rail";
import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { readingRepository } from "@/lib/reading/repository";
import { readingStats, seriesMinutes } from "@/lib/reading-time";
import { ViewRecorder } from "@/components/ui/view-recorder";
import { ViewCount } from "@/components/ui/view-count";
import { viewCounts } from "@/lib/page-views";

export const dynamic = "force-dynamic";

type Props = { params: Promise<{ series: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { series } = await params;
  const item = readingRepository.get(series);
  if (!item) return { title: "系列未找到" };
  return seoPage(`/reading/${encodeURIComponent(item.slug)}`, item.title, item.description);
}

export default async function ReadingSeriesPage({ params }: Props) {
  const { series: seriesSlug } = await params;
  const series = readingRepository.get(seriesSlug);
  const chapters = series?.chapters.filter((chapter) => !chapter.draft) ?? [];
  if (!series || chapters.length === 0) notFound();

  const minutes = seriesMinutes(chapters);
  const characters = chapters.reduce(
    (sum, chapter) => sum + readingStats(chapter.body).characters,
    0,
  );
  const first = chapters[0];

  return (
    <div className="reading-detail">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd({
        "@context": "https://schema.org", "@type": "CreativeWorkSeries", name: series.title,
        description: series.description, url: siteUrl(`/reading/${encodeURIComponent(series.slug)}`),
        inLanguage: "zh-CN", hasPart: chapters.map(chapter => ({
          "@type": "CreativeWork", name: chapter.title,
          url: siteUrl(`/reading/${encodeURIComponent(series.slug)}/${encodeURIComponent(chapter.slug)}`),
        })),
      }) }} />
      <SeriesRail chapters={chapters.map(({ slug, title }) => ({ slug, title }))} />
      <ViewRecorder kind="reading" id={series.slug} />
      <header className="reading-series-head">
        <Link href="/reading" className="reading-back">
          ← 全部连载
        </Link>
        <p className="eyebrow">
          <i aria-hidden="true" />
          SERIES / 目录
        </p>
        <h1>{series.title}</h1>
        <p className="reading-series-desc">{series.description}</p>
        <ViewCount kind="reading" id={series.slug} count={viewCounts("reading")[series.slug]} />
        <div className="reading-series-actions">
          <div className="reading-series-stats">
            <span>
              <b>{chapters.length}</b> 个章节
            </span>
            <span>
              <b>{characters.toLocaleString("zh-CN")}</b> 字
            </span>
            <span>
              <b>{minutes}</b> 分钟阅读
            </span>
          </div>
          <Link
            href={`/reading/${encodeURIComponent(series.slug)}/${encodeURIComponent(first.slug)}`}
            className="btn btn-primary"
          >
            开始阅读
            <svg className="icon" viewBox="0 0 24 24" aria-hidden="true">
              <path d="M5 12h14M13 6l6 6-6 6" />
            </svg>
          </Link>
        </div>
      </header>

      <section className="reading-directory" aria-label="章节目录">
        <div className="reading-directory-head">
          <span>章节</span>
          <span>内容</span>
          <span>阅读</span>
        </div>
        {chapters.map((chapter, index) => (
          <RouteButton
            key={chapter.slug}
            id={`chapter-${chapter.slug}`}
            href={`/reading/${encodeURIComponent(series.slug)}/${encodeURIComponent(chapter.slug)}`}
            className="reading-chapter-row"
          >
            <span className="reading-chapter-no">{String(index + 1).padStart(2, "0")}</span>
            <span className="reading-chapter-copy">
              <strong>{chapter.title}</strong>
              {chapter.summary && <small>{chapter.summary}</small>}
            </span>
            <span className="reading-chapter-time">
              {readingStats(chapter.body).minutes} 分钟 <i aria-hidden="true">→</i>
            </span>
          </RouteButton>
        ))}
      </section>

      <div className="reading-directory-foot">
        <Link href="/reading" className="reading-back">
          返回连载列表
        </Link>
        <span>按顺序阅读，体验更完整。</span>
      </div>
    </div>
  );
}
