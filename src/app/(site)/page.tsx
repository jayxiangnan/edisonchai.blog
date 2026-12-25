import Link from "next/link";
import { getProfile } from "@/lib/database/profile";
import { articles } from "@/lib/content";
import { publicProjects } from "@/lib/project-catalog";
import { newsItems } from "@/lib/news";
import { readingRepository } from "@/lib/reading/repository";
import { totalViews } from "@/lib/page-views";
import { publishedMappedLifeTracks } from "@/lib/mapped-life-tracks";

export const dynamic = "force-dynamic";
import { OrbitPortrait } from "@/components/home/orbit-portrait";
import { PostCard } from "@/components/home/post-card";
import { ProjectShowcase } from "@/components/home/project-showcase";
import { ActivityPanel } from "@/components/contributions/activity-panel";
import { SectionHeading } from "@/components/ui/section-heading";
import { SectionEmpty } from "@/components/ui/section-empty";
import { LifeMap } from "@/components/home/life-map";

import { seoPage, jsonLd, siteUrl } from "@/lib/seo";
import { site } from "@/lib/site";
export const metadata = seoPage("/", "Edison Chai · 产品、开发与生活记录", "Edison Chai 在银川记录软件开发、产品设计、阅读与生活轨迹，分享项目实践和技术资讯。");

export default async function Home() {
  const profile = getProfile();
  const all = articles();
  const featured = [...all].sort((a, b) => Number(b.featured) - Number(a.featured)).slice(0, 3);
  const projects = publicProjects();
  const projectCount = projects.length;
  const lifeTracks = await publishedMappedLifeTracks();
  const modules = [
    { label: "文章", href: "/blog", count: all.length, unit: "篇" },
    { label: "项目", href: "/projects", count: projectCount, unit: "个" },
    { label: "资讯", href: "/news", count: newsItems().length, unit: "条" },
    {
      label: "阅读",
      href: "/reading",
      count: readingRepository.published().length,
      unit: "个系列",
    },
  ];

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd({
        "@context": "https://schema.org", "@graph": [
          { "@type": "WebSite", "@id": siteUrl("/#website"), url: siteUrl(), name: site.name, inLanguage: "zh-CN" },
          { "@type": "Person", "@id": siteUrl("/about#person"), name: "Edison Chai", url: siteUrl("/about"), sameAs: [site.github] },
        ],
      }) }} />
      <section className="hero">
        <div className="hero-copy">
          <p className="eyebrow">
            <i aria-hidden="true" />
            01 / 简介
          </p>
          <h1>{profile?.headline ?? "EdisonChai"}</h1>
          {profile?.introduction.map((paragraph, index) => (
            <p key={index}>{paragraph}</p>
          ))}
          <nav className="hero-overview" aria-label="内容入口与统计">
            {modules.map((module) => (
              <Link key={module.href} className="hero-module" href={module.href}>
                <span className="hero-module-title">
                  {module.label}
                  <svg viewBox="0 0 24 24" aria-hidden="true">
                    <path d="M5 12h14M13 6l6 6-6 6" />
                  </svg>
                </span>
                <span className="hero-module-count">
                  <b>{module.count}</b> {module.unit}
                </span>
                <span className="hero-module-views">
                  {totalViews(module.href.slice(1) as "blog" | "projects" | "news" | "reading")} 次浏览
                </span>
              </Link>
            ))}
          </nav>
        </div>
        <OrbitPortrait />
      </section>

      <section className="section">
        <SectionHeading index="02 / 活动" title="过去一年的轨迹" />
        <ActivityPanel articleCount={all.length} />
      </section>

      <section className="section">
        <SectionHeading
          index="03 / 最新文章"
          title="长期思考"
          action={
            <Link className="text-link" href="/blog">
              全部文章 →
            </Link>
          }
        />
        {featured.length ? (
          <div className="post-grid">
            {featured.map((post) => (
              <PostCard key={post.slug} post={post} />
            ))}
          </div>
        ) : (
          <SectionEmpty
            eyebrow="FEED / IDLE"
            title="这里还没有文章"
            description="第一篇文章正在路上。等我把想法整理清楚，它会先出现在这里。"
          />
        )}
      </section>

      <section className="section">
        <SectionHeading
          index="04 / 项目"
          title="正在做的东西"
          action={
            <Link className="text-link" href="/projects">
              全部项目 →
            </Link>
          }
        />
        {projectCount ? (
          <ProjectShowcase projects={projects} />
        ) : (
          <SectionEmpty
            eyebrow="WORK / IDLE"
            title="项目还在酝酿"
            description="一些正在做的事还没整理好，很快会把它们放到这里。"
          />
        )}
      </section>

      <section className="section life-home" id="life-map">
        <SectionHeading index="05 / 生活轨迹" title="走过的地方，发生的故事" />
        <LifeMap entries={lifeTracks} />
      </section>
    </>
  );
}
