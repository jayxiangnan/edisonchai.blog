import Link from "next/link";
import { getProfile } from "@/lib/database/profile";
import { articles } from "@/lib/content";
import { projectRepository } from "@/lib/project-repository";
import { newsItems } from "@/lib/news";
import { readingRepository } from "@/lib/reading/repository";
import { totalViews } from "@/lib/page-views";

export const dynamic = "force-dynamic";
import { OrbitPortrait } from "@/components/home/orbit-portrait";
import { PostCard } from "@/components/home/post-card";
import { ProjectShowcase } from "@/components/home/project-showcase";
import { ActivityPanel } from "@/components/contributions/activity-panel";
import { SectionHeading } from "@/components/ui/section-heading";
import { SectionEmpty } from "@/components/ui/section-empty";

export default function Home() {
  const profile = getProfile();
  const all = articles();
  const featured = [...all].sort((a, b) => Number(b.featured) - Number(a.featured)).slice(0, 3);
  const projectCount = projectRepository.all().length;
  const modules = [
    { label: "文章", action: "浏览文章", href: "/blog", count: all.length, unit: "篇" },
    { label: "项目", action: "查看项目", href: "/projects", count: projectCount, unit: "个" },
    { label: "资讯", action: "查看资讯", href: "/news", count: newsItems().length, unit: "条" },
    {
      label: "阅读",
      action: "浏览阅读",
      href: "/reading",
      count: readingRepository.published().length,
      unit: "个系列",
    },
  ];

  return (
    <>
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
          <div className="hero-overview" aria-label="站点入口与内容统计">
            <nav className="hero-actions" aria-label="内容入口">
              {modules.map((module, index) => (
                <Link
                  key={module.href}
                  className={index === 0 ? "btn btn-primary" : "btn btn-secondary"}
                  href={module.href}
                >
                  {module.action}{" "}
                  {index === 0 && (
                    <svg className="icon" viewBox="0 0 24 24" aria-hidden="true">
                      <path d="M5 12h14M13 6l6 6-6 6" />
                    </svg>
                  )}
                </Link>
              ))}
            </nav>
            <div className="hero-stats" aria-label="内容数量与浏览量">
              {modules.map((module) => (
                <Link key={module.href} href={module.href}>
                  <b>{module.count}</b>
                  <span>
                    {module.unit}
                    {module.label}
                  </span>
                  <span>
                    {totalViews(module.href.slice(1) as "blog" | "projects" | "news" | "reading")}{" "}
                    次浏览
                  </span>
                </Link>
              ))}
            </div>
          </div>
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
          <ProjectShowcase />
        ) : (
          <SectionEmpty
            eyebrow="WORK / IDLE"
            title="项目还在酝酿"
            description="一些正在做的事还没整理好，很快会把它们放到这里。"
          />
        )}
      </section>
    </>
  );
}
