import { seoPage, jsonLd, siteUrl } from "@/lib/seo";
import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { projectRepository } from "@/lib/project-repository";
import { CommentSection } from "@/components/comments/comment-section";
import { ViewRecorder } from "@/components/ui/view-recorder";
import { ViewCount } from "@/components/ui/view-count";
import { viewCounts } from "@/lib/page-views";

export const dynamic = "force-dynamic";

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const project = projectRepository.get(slug);
  return project ? seoPage(`/projects/${encodeURIComponent(project.slug)}`, project.title, project.summary) : { title: "项目未找到" };
}

function paragraphs(text?: string) {
  return (text ?? "")
    .split(/\n{2,}/)
    .map((part) => part.trim())
    .filter(Boolean);
}

const SECTIONS: {
  key: "background" | "problem" | "approach" | "contribution";
  label: string;
  code: string;
}[] = [
  { key: "background", label: "背景", code: "BACKGROUND" },
  { key: "problem", label: "问题", code: "PROBLEM" },
  { key: "approach", label: "做法", code: "APPROACH" },
  { key: "contribution", label: "我的角色", code: "CONTRIBUTION" },
];

export default async function ProjectDetailPage({ params }: Props) {
  const { slug } = await params;
  const project = projectRepository.get(slug);
  if (!project) notFound();

  const links = [
    project.repositoryUrl && {
      href: project.repositoryUrl,
      label: "代码仓库 ↗",
      external: /^https?:\/\//.test(project.repositoryUrl),
    },
    project.demoUrl && {
      href: project.demoUrl,
      label: "在线演示 ↗",
      external: /^https?:\/\//.test(project.demoUrl),
    },
    project.articleUrl && {
      href: project.articleUrl,
      label: "相关文章 →",
      external: /^https?:\/\//.test(project.articleUrl),
    },
  ].filter((item): item is { href: string; label: string; external: boolean } => Boolean(item));

  const status = project.details?.status;

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd({
        "@context": "https://schema.org", "@type": "CreativeWork", name: project.title,
        description: project.summary, url: siteUrl(`/projects/${encodeURIComponent(project.slug)}`),
        creator: { "@type": "Person", name: "Edison Chai", url: siteUrl("/about") },
      }) }} />
      <ViewRecorder kind="projects" id={project.slug} />
      <header className="page-head">
        <div>
          <p className="eyebrow">
            <i aria-hidden="true" />
            {project.type} / 项目
          </p>
          <h1>{project.title}</h1>
          <p>{project.summary}</p>
          <ViewCount
            kind="projects"
            id={project.slug}
            count={viewCounts("projects")[project.slug]}
          />
        </div>
        <Link className="text-link" href="/projects">
          ← 全部项目
        </Link>
      </header>

      <article className="project-detail">
        <div className="project-detail-main">
          <section className="project-section">
            <h2 className="caption">
              <b>项目概览</b>
              <span>OVERVIEW</span>
            </h2>
            <p className="project-lead">{project.detail}</p>
          </section>

          {SECTIONS.map((section) => {
            const content = paragraphs(project.details?.[section.key]);
            if (content.length === 0) return null;
            return (
              <section className="project-section" key={section.key}>
                <h2 className="caption">
                  <b>{section.label}</b>
                  <span>{section.code}</span>
                </h2>
                <div className="prose">
                  {content.map((text, i) => (
                    <p key={i}>{text}</p>
                  ))}
                </div>
              </section>
            );
          })}
        </div>

        <aside className="project-aside">
          <div className="project-fact">
            <span>类型</span>
            <b>{project.type}</b>
          </div>
          {status && (
            <div className="project-fact">
              <span>状态</span>
              <b className={`badge ${status === "已归档" ? "" : "published"}`}>{status}</b>
            </div>
          )}
          <div className="project-fact">
            <span>技术栈</span>
            <div className="techs">
              {project.technologies.map((t) => (
                <span key={t}>{t}</span>
              ))}
            </div>
          </div>
          {links.length > 0 && (
            <div className="project-fact">
              <span>链接</span>
              <div className="project-links">
                {links.map((link) => (
                  <Link
                    key={link.href}
                    href={link.href}
                    className="text-link"
                    {...(link.external ? { target: "_blank", rel: "noreferrer" } : {})}
                  >
                    {link.label}
                  </Link>
                ))}
              </div>
            </div>
          )}
        </aside>
      </article>

      <CommentSection targetType="project" targetSlug={project.slug} />
    </>
  );
}
