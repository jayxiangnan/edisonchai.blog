import type { Metadata } from "next";
import { ProjectEditor } from "@/components/admin/project-editor";
import type { Project } from "@/lib/projects";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "新建项目" };

const initial: Project = {
  title: "未命名项目",
  slug: "new-project",
  summary: "一句话介绍这个项目",
  detail: "在这里写项目概览。",
  type: "实验",
  technologies: ["TypeScript"],
  featured: false,
  order: 99,
  details: { status: "实验中" },
};

export default function NewProjectPage() {
  return (
    <div className="admin">
      <div className="admin-head"><h1>新建项目</h1></div>
      <ProjectEditor initial={initial} isNew />
    </div>
  );
}
