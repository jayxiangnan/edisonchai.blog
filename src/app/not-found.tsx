import Link from "next/link";
import type { Metadata } from "next";
import { EmptyState } from "@/components/ui/empty-state";
import { SiteHeader } from "@/components/layout/site-header";
import { SiteFooter } from "@/components/layout/site-footer";
import { ParticleBackground } from "@/components/layout/particle-background";

export const metadata: Metadata = { title: "页面未找到" };

export default function NotFound() {
  return (
    <>
      <ParticleBackground />
      <div className="shell">
        <SiteHeader />
        <main className="site-main empty-main">
          <EmptyState
            code="404"
            eyebrow="ERROR / 404"
            title="这里还没有内容"
            description="或许它已经移动，也或许我还没来得及写下它。回到熟悉的地方继续吧。"
            links={
              <>
                <Link className="btn btn-primary" href="/">
                  <svg className="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M3 11l9-8 9 8M5 10v10h14V10" /></svg>
                  返回首页
                </Link>
                <Link className="btn btn-secondary" href="/blog">
                  <svg className="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 6h16M4 12h16M4 18h10" /></svg>
                  浏览文章
                </Link>
              </>
            }
          />
        </main>
        <SiteFooter />
      </div>
    </>
  );
}
