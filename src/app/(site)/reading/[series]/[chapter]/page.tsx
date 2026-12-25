import { seoPage, jsonLd, siteUrl } from "@/lib/seo";
import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { readingRepository } from "@/lib/reading/repository";
import { parseHeadings } from "@/lib/toc";
import { decodeRouteSlug } from "@/lib/content/slug";
import { ReadingExperience } from "@/components/reading/reading-experience";
import { CommentSection } from "@/components/comments/comment-section";
import { ViewRecorder } from "@/components/ui/view-recorder";
import { ViewCount } from "@/components/ui/view-count";
import { viewCounts } from "@/lib/page-views";
import { readingStats } from "@/lib/reading-time";

export const dynamic = "force-dynamic";

type Props = { params: Promise<{ series: string; chapter: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { series, chapter } = await params;
  const item = readingRepository.chapter(series, chapter);
  if (!item) return { title: "章节未找到" };
  return seoPage(`/reading/${encodeURIComponent(series)}/${encodeURIComponent(item.slug)}`, item.title, item.summary || `连载章节：${item.title}`, "article");
}

export default async function ReadingChapterPage({ params }: Props) {
  const { series: seriesSlug, chapter: chapterSlug } = await params;
  const series = readingRepository.get(seriesSlug);
  const chapters = series?.chapters.filter((item) => !item.draft) ?? [];
  const index = chapters.findIndex(
    (item) => item.slug === chapterSlug || item.slug === decodeRouteSlug(chapterSlug),
  );
  const chapter = index >= 0 ? chapters[index] : undefined;
  if (!series || !chapter) notFound();

  const previous = index > 0 ? chapters[index - 1] : undefined;
  const next = index < chapters.length - 1 ? chapters[index + 1] : undefined;
  const toc = parseHeadings(chapter.body);
  const stats = readingStats(chapter.body);
  const seriesHref = `/reading/${encodeURIComponent(series.slug)}`;

  return (
    <article className="reading-detail reading-detail-chapter">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd({
        "@context": "https://schema.org", "@type": "Chapter", name: chapter.title,
        description: chapter.summary || chapter.title, inLanguage: "zh-CN",
        url: siteUrl(`${seriesHref}/${encodeURIComponent(chapter.slug)}`),
        isPartOf: { "@type": "CreativeWorkSeries", name: series.title, url: siteUrl(seriesHref) },
        dateModified: chapter.updated,
      }) }} />
      <ViewRecorder kind="reading" id={series.slug} />
      <header className="reading-chapter-head">
        <nav className="reading-breadcrumb" aria-label="面包屑">
          <Link href="/reading">连载</Link>
          <span aria-hidden="true">/</span>
          <Link href={seriesHref}>{series.title}</Link>
          <span aria-hidden="true">/</span>
          <span>第 {index + 1} 章</span>
        </nav>
        <p className="eyebrow">
          <i aria-hidden="true" />
          CHAPTER {String(index + 1).padStart(2, "0")}
        </p>
        <h1>{chapter.title}</h1>
        {chapter.summary && <p>{chapter.summary}</p>}
        <div className="reading-chapter-meta">
          <ViewCount kind="reading" id={series.slug} count={viewCounts("reading")[series.slug]} />
          <span>约 {stats.characters.toLocaleString("zh-CN")} 字</span>
          <span>约 {stats.minutes} 分钟阅读</span>
          <span>{chapter.updated}</span>
          <Link href={seriesHref}>查看目录 →</Link>
        </div>
      </header>

      <ReadingExperience key={chapter.slug} content={chapter.body} toc={toc} title={chapter.title}
        series={series.slug} chapter={chapter.slug} />

      <nav className="reading-pager" aria-label="章节翻页">
        {previous ? (
          <Link
            href={`${seriesHref}/${encodeURIComponent(previous.slug)}`}
            className="reading-pager-prev"
          >
            <small>上一章</small>
            <strong>← {previous.title}</strong>
          </Link>
        ) : (
          <span />
        )}
        {next ? (
          <Link
            href={`${seriesHref}/${encodeURIComponent(next.slug)}`}
            className="reading-pager-next"
          >
            <small>下一章</small>
            <strong>{next.title} →</strong>
          </Link>
        ) : (
          <Link href={seriesHref} className="reading-pager-next">
            <small>已读完</small>
            <strong>返回目录 →</strong>
          </Link>
        )}
      </nav>

      <CommentSection targetType="reading" targetSlug={`${series.slug}/${chapter.slug}`} />
    </article>
  );
}
