import { seoPage } from "@/lib/seo";
export const dynamic = "force-dynamic";
import type { Metadata } from "next";
import { Suspense } from "react";
import { articles } from "@/lib/content";
import { categoryCounts } from "@/lib/posts";
import { BlogExplorer } from "@/components/blog/blog-explorer";
import { viewCounts } from "@/lib/page-views";

export const metadata: Metadata = seoPage("/blog", "文章", "写下技术、学习与生活中的长期思考。");

export default function Blog() {
  const items = articles();
  return (
    <>
      <header className="page-head">
        <p className="eyebrow">
          <i aria-hidden="true" />
          INDEX / 文章
        </p>
        <h1>写下技术、学习与生活中的长期思考</h1>
        <p>
          {items.length
            ? `共 ${items.length} 篇，按发布时间倒序。点击分类可以筛选。`
            : "这里还没有文章，之后会慢慢补上。"}
        </p>
      </header>
      <Suspense fallback={<div className="list-foot">加载中…</div>}>
        <BlogExplorer items={items} counts={categoryCounts()} views={viewCounts("blog")} />
      </Suspense>
    </>
  );
}
