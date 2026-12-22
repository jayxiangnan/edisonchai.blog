import Link from "next/link";
import { notFound } from "next/navigation";
import { compileMDX } from "next-mdx-remote/rsc";
import { databaseContentRepository } from "@/lib/content/database-repository";
import { parseHeadings } from "@/lib/toc";
import { mdxComponents } from "@/components/article/mdx-components";
import { TableOfContents } from "@/components/article/toc";
import { MediaFigure } from "@/components/media/media-figure";
import { AudioPlayer } from "@/components/media/audio-player";
import { VideoPlayer } from "@/components/media/video-player";

export const dynamic = "force-dynamic";
export const metadata = { title: "草稿预览" };

export default async function DraftPreviewPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const post = databaseContentRepository.draft(slug);
  if (!post) notFound();

  const { content } = await compileMDX({
    source: post.body,
    options: { parseFrontmatter: false },
    components: mdxComponents,
  });
  const toc = parseHeadings(post.body);

  return (
    <div className="admin">
      <div className="preview-bar">
        <div>
          <strong>草稿预览</strong>
          <span>仅登录可见，不会对外发布</span>
        </div>
        <div className="preview-actions">
          <Link href={`/admin/posts/${encodeURIComponent(post.slug)}`} className="btn btn-secondary btn-sm">返回编辑</Link>
          <Link href="/admin?status=draft" className="btn btn-ghost btn-sm">草稿箱</Link>
        </div>
      </div>

      <article className="preview-article">
        <header className="article-head">
          <p className="eyebrow"><i aria-hidden="true" />{post.category} / 草稿预览</p>
          <h1>{post.title}</h1>
          <p>{post.description}</p>
          <div className="article-meta">
            <span className="who"><b>Edison Chai</b><span>{post.date} · {post.readingTime} 分钟阅读</span></span>
          </div>
        </header>

        {post.cover && <div className="article-cover"><MediaFigure src={post.cover} alt={post.coverAlt ?? ""} /></div>}

        <div className="article-layout">
          <div>
            <div className="prose">{content}</div>
            {post.media.filter((m) => m.type === "audio").map((m) => (
              <AudioPlayer key={m.src} src={m.src} title={m.alt || "音频"} />
            ))}
            {post.media.filter((m) => m.type === "video").map((m) => (
              <VideoPlayer key={m.src} src={m.src} poster={m.poster} note={m.caption} />
            ))}
            <div className="article-tags">
              {post.tags.map((tag) => <span className="tag" key={tag}><i aria-hidden="true" />{tag}</span>)}
            </div>
          </div>
          <TableOfContents items={toc} />
        </div>
      </article>
    </div>
  );
}
