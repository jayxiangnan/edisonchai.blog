import type { Metadata } from "next";
import Link from "next/link";
import { seoPage, jsonLd, siteUrl } from "@/lib/seo";
import { ViewRecorder } from "@/components/ui/view-recorder";
import { ViewCount } from "@/components/ui/view-count";
import { viewCounts } from "@/lib/page-views";
import { CommentSection } from "@/components/comments/comment-section";
import { CihuiShowcase } from "@/components/projects/cihuishiguang-showcase";
import "@/styles/project-cihuishiguang.css";

export const dynamic = "force-dynamic";

const DESCRIPTION =
  "把碎片时间变成看得见的英语进步：每天四档新鲜内容、点词即查、逐段译文、英汉互译译解与间隔复习的微信小程序。";

export const metadata: Metadata = seoPage("/projects/cihuishiguang", "词汇时光", DESCRIPTION);

export default function CihuishiguangPage() {
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: jsonLd({
            "@context": "https://schema.org",
            "@type": "CreativeWork",
            name: "词汇时光",
            description: DESCRIPTION,
            url: siteUrl("/projects/cihuishiguang"),
            creator: { "@type": "Person", name: "Edison Chai", url: siteUrl("/about") },
          }),
        }}
      />
      <ViewRecorder kind="projects" id="cihuishiguang" />
      <header className="page-head cihui-page-head">
        <div>
          <p className="eyebrow">
            <i aria-hidden="true" />
            PRODUCT / 词汇时光
          </p>
          <h1>词汇时光</h1>
          <p>把碎片时间，变成看得见的英语进步 —— 一个在微信里读英文、记单词、做互译的小程序。</p>
          <ViewCount
            kind="projects"
            id="cihuishiguang"
            count={viewCounts("projects")["cihuishiguang"]}
          />
        </div>
        <Link className="text-link" href="/projects">
          ← 全部项目
        </Link>
      </header>

      <CihuiShowcase />
      <CommentSection targetType="project" targetSlug="cihuishiguang" />
    </>
  );
}
