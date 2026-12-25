export const dynamic = "force-dynamic";
import type { Metadata } from "next";
import Link from "next/link";
import { ProjectShowcase } from "@/components/home/project-showcase";
import { projectRepository } from "@/lib/project-repository";
import { EmptyState } from "@/components/ui/empty-state";

export const metadata: Metadata = { title: "项目", description: "产品、开源、实验与写作项目" };

export default function Projects() {
  const projects = projectRepository.all();

  return (
    <>
      <header className="page-head">
        <p className="eyebrow">
          <i aria-hidden="true" />
          WORK / 项目
        </p>
        <h1>项目</h1>
        <p>
          产品、开源、实验与写作的持续记录{projects.length ? `，共 ${projects.length} 个。` : "。"}
        </p>
      </header>
      <Link href="/projects/memes" className="meme-project-entry">
        <span className="eyebrow"><i aria-hidden="true" /> PROJECT LAB</span>
        <strong>表情包工坊 →</strong>
        <span>搜索经典台词，选择模板并生成表情包</span>
      </Link>
      {projects.length ? (
        <ProjectShowcase />
      ) : (
        <div className="empty-inline">
          <EmptyState
            code="0"
            eyebrow="WORK / EMPTY"
            title="项目还在酝酿"
            description="正在做的东西还没整理好，很快会把它们放到这里。"
            compact
            action={
              <Link className="btn btn-primary" href="/blog">
                浏览文章
              </Link>
            }
            links={
              <Link className="btn btn-secondary" href="/about">
                关于我
              </Link>
            }
          />
        </div>
      )}
    </>
  );
}
