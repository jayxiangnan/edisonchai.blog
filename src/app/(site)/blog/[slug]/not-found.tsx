import Link from "next/link";
import { EmptyState } from "@/components/ui/empty-state";

/** 文章 slug 未命中时的专属空状态（渲染在 (site) layout 内，自带 header/footer）。 */
export default function ArticleNotFound() {
  return (
    <EmptyState
      code="404"
      eyebrow="ARTICLE / NOT FOUND"
      title="这篇文章找不到了"
      description="它可能已被移动或删除。去文章列表看看，也许有你感兴趣的其他内容。"
      links={
        <>
          <Link className="btn btn-primary" href="/blog">
            <svg className="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 6h16M4 12h16M4 18h10" /></svg>
            浏览全部文章
          </Link>
          <Link className="btn btn-secondary" href="/">
            <svg className="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M3 11l9-8 9 8M5 10v10h14V10" /></svg>
            返回首页
          </Link>
        </>
      }
    />
  );
}
