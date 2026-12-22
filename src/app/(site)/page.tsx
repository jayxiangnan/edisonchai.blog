import Link from "next/link";
import { getProfile } from "@/lib/database/profile";
import { articles } from "@/lib/content";
import { projectRepository } from "@/lib/project-repository";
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
          <div className="hero-actions">
            <Link className="btn btn-primary" href="/blog">
              浏览文章{" "}
              <svg className="icon" viewBox="0 0 24 24" aria-hidden="true">
                <path d="M5 12h14M13 6l6 6-6 6" />
              </svg>
            </Link>
            <Link className="btn btn-secondary" href="/projects">
              查看项目
            </Link>
          </div>
          <div className="hero-stats">
            <div>
              <b>{all.length}</b>
              <span>篇文章</span>
            </div>
            <div>
              <b>{projectCount}</b>
              <span>个项目</span>
            </div>
            <div>
              <b>{profile?.location ?? "—"}</b>
              <span>所在地</span>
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
