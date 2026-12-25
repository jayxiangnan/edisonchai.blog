import { seoPage, jsonLd, siteUrl } from "@/lib/seo";
import { RouteButton } from "@/components/ui/route-button";
export const dynamic = "force-dynamic";
import { notFound } from "next/navigation";
import { compileMDX } from "next-mdx-remote/rsc";
import type { Metadata } from "next";
import Link from "next/link";
import { article } from "@/lib/content";
import { neighbors, relatedPosts } from "@/lib/posts";
import { parseHeadings } from "@/lib/toc";
import { mdxComponents } from "@/components/article/mdx-components";
import { ReadingProgress } from "@/components/article/reading-progress";
import { TableOfContents } from "@/components/article/toc";
import { MediaFigure } from "@/components/media/media-figure";
import { AudioPlayer } from "@/components/media/audio-player";
import { VideoPlayer } from "@/components/media/video-player";
import { ArticleSpeaker } from "@/components/article/article-speaker";
import { CommentSection } from "@/components/comments/comment-section";
import { ViewRecorder } from "@/components/ui/view-recorder";
import { ViewCount } from "@/components/ui/view-count";
import { viewCounts } from "@/lib/page-views";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const post = article(slug);
  return post
    ? {
        ...seoPage(`/blog/${encodeURIComponent(post.slug)}`, post.title, post.description, "article"),
      }
    : {};
}

export default async function Post({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const post = article(slug);
  if (!post) notFound();

  const { content } = await compileMDX({
    source: post.body,
    options: { parseFrontmatter: false },
    components: mdxComponents,
  });
  const toc = parseHeadings(post.body);
  const { prev, next } = neighbors(slug);
  const related = relatedPosts(post);
  const jsonLdData = {
    "@context": "https://schema.org",
    "@type": "BlogPosting",
    headline: post.title,
    description: post.description,
    datePublished: post.date,
    dateModified: post.updated || post.date,
    mainEntityOfPage: siteUrl(`/blog/${encodeURIComponent(post.slug)}`),
    inLanguage: "zh-CN",
    author: { "@type": "Person", name: "Edison Chai", url: siteUrl("/about") },
  };

  return (
    <article>
      <ViewRecorder kind="blog" id={post.slug} />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: jsonLd(jsonLdData) }}
      />
      <ReadingProgress />
      <header className="article-head">
        <p className="eyebrow">
          <i aria-hidden="true" />
          {post.category} / 文章
        </p>
        <h1>{post.title}</h1>
        <p>{post.description}</p>
        <div className="article-meta">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/avatar.jpg" alt="" />
          <span className="who">
            <b>Edison Chai</b>
            <span>
              {post.date} · {post.readingTime} 分钟阅读
            </span>
          </span>
        </div>
        <ArticleSpeaker title={post.title} description={post.description} body={post.body} />
        <ViewCount kind="blog" id={post.slug} count={viewCounts("blog")[post.slug]} />
      </header>

      {post.cover && (
        <div className="article-cover">
          <MediaFigure src={post.cover} alt={post.coverAlt ?? ""} />
        </div>
      )}

      <div className="article-layout">
        <div>
          <div className="prose">{content}</div>

          {post.media
            .filter((m) => m.type === "audio")
            .map((m) => (
              <AudioPlayer key={m.src} src={m.src} title={m.alt || "音频"} />
            ))}
          {post.media
            .filter((m) => m.type === "video")
            .map((m) => (
              <VideoPlayer key={m.src} src={m.src} poster={m.poster} note={m.caption} />
            ))}

          <div className="article-tags">
            {post.tags.map((tag) => (
              <span className="tag" key={tag}>
                <i aria-hidden="true" />
                {tag}
              </span>
            ))}
          </div>

          {(prev || next) && (
            <nav className="pager" aria-label="上下篇">
              {prev ? (
                <Link href={`/blog/${prev.slug}`}>
                  <span>← 上一篇</span>
                  <b>{prev.title}</b>
                </Link>
              ) : (
                <span />
              )}
              {next ? (
                <Link href={`/blog/${next.slug}`}>
                  <span>下一篇 →</span>
                  <b>{next.title}</b>
                </Link>
              ) : (
                <span />
              )}
            </nav>
          )}

          {related.length > 0 && (
            <section className="section">
              <h2 className="caption">
                <b>相关文章</b>
                <span>RELATED</span>
              </h2>
              <div className="post-grid">
                {related.map((item) => (
                  <RouteButton className="post-card" href={`/blog/${item.slug}`} key={item.slug}>
                    <div className="meta">
                      <span className="cat">{item.category}</span>
                      <span className="date">{item.date}</span>
                    </div>
                    <h3>{item.title}</h3>
                    <p>{item.description}</p>
                  </RouteButton>
                ))}
              </div>
            </section>
          )}
        </div>
        <TableOfContents items={toc} />
      </div>

      <CommentSection targetType="post" targetSlug={post.slug} />
    </article>
  );
}
