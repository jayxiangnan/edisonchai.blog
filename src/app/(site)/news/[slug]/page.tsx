import { seoPage, jsonLd, siteUrl } from "@/lib/seo";
import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { newsItem } from "@/lib/news";
import { MarkdownContent } from "@/components/reading/markdown-content";
import { MediaFigure } from "@/components/media/media-figure";
import { AudioPlayer } from "@/components/media/audio-player";
import { VideoPlayer } from "@/components/media/video-player";
import { ArticleSpeaker } from "@/components/article/article-speaker";
import { ReadingProgress } from "@/components/article/reading-progress";
import { CommentSection } from "@/components/comments/comment-section";
import { ViewRecorder } from "@/components/ui/view-recorder";
import { ViewCount } from "@/components/ui/view-count";
import { viewCounts } from "@/lib/page-views";
import { NewsReader } from "@/components/news/news-reader";
import { readingStats } from "@/lib/reading-time";

export const dynamic = "force-dynamic";
type Props = { params: Promise<{ slug: string }> };
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const item = newsItem((await params).slug);
  return item ? seoPage(`/news/${encodeURIComponent(item.slug)}`, item.title, item.description, "article") : {};
}

export default async function NewsDetail({ params }: Props) {
  const item = newsItem((await params).slug);
  if (!item) notFound();
  const stats = readingStats(item.translatedBody || item.body);
  return (
    <article className="news-section">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd({
        "@context": "https://schema.org", "@type": "Article", headline: item.title,
        description: item.description, datePublished: item.date, dateModified: item.updated || item.date,
        mainEntityOfPage: siteUrl(`/news/${encodeURIComponent(item.slug)}`), inLanguage: "zh-CN",
        ...(item.sourceUrl ? { isBasedOn: item.sourceUrl } : { author: { "@type": "Person", name: "Edison Chai", url: siteUrl("/about") } }),
      }) }} />
      <ViewRecorder kind="news" id={item.slug} />
      <ReadingProgress />
      <Link className="news-back-link" href="/news">← 返回资讯</Link>
      <header className="article-head">
        <p className="news-meta">
          {item.category} · {item.date} · 约 {stats.characters.toLocaleString("zh-CN")} 字 ·{" "}
          {item.contentScope === "full" || !item.sourceUrl ? "正文" : "摘要"}约 {stats.minutes} 分钟
        </p>
        <h1>{item.title}</h1>
        <p>{item.description}</p>
        <ViewCount kind="news" id={item.slug} count={viewCounts("news")[item.slug]} />
        <ArticleSpeaker title={item.title} description={item.description} body={item.body} />
      </header>
      <div className="news-body prose">
        {item.cover && <MediaFigure src={item.cover} alt={item.coverAlt ?? ""} />}
        {item.sourceUrl ? (
          <>
            <NewsReader
              slug={item.slug}
              original={item.body}
              translated={item.translatedBody}
              originalTitle={item.originalTitle}
              translatedTitle={item.title !== item.originalTitle ? item.title : undefined}
              originalLanguage={item.originalLanguage}
              translationPairs={item.translationPairs}
            />
            {item.contentScope !== "full" && <p>本站展示来源提供的摘要，完整内容请访问来源。</p>}
            <p>
              <a href={item.sourceUrl} target="_blank" rel="noopener noreferrer">
                阅读来源原文 · {item.sourceName || "来源"} ↗
              </a>
            </p>
          </>
        ) : (
          <MarkdownContent content={item.body} />
        )}
        {item.media.map((media, index) =>
          media.type === "image" ? (
            <MediaFigure key={index} src={media.src} alt={media.alt} caption={media.caption} />
          ) : media.type === "audio" ? (
            <AudioPlayer key={index} src={media.src} title={media.alt || "音频"} />
          ) : (
            <VideoPlayer key={index} src={media.src} poster={media.poster} note={media.caption} />
          ),
        )}
      </div>
      <CommentSection targetType="news" targetSlug={item.slug} />
    </article>
  );
}
