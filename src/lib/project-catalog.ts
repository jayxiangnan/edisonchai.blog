import "server-only";
import { projectRepository } from "@/lib/project-repository";

export type PublicProject = {
  slug: string;
  title: string;
  summary: string;
  type: string;
  technologies: string[];
  href: string;
};

const builtInProjects: PublicProject[] = [{
  slug: "memes",
  title: "表情包工坊",
  summary: "搜索经典台词，制作和收藏表情包，支持授权素材审核与作者投稿。",
  type: "实验",
  technologies: ["Next.js", "Canvas", "GIF"],
  href: "/projects/memes",
}];

// The public catalogue includes site tools and published projects. Prefer a
// managed project when it uses the same slug as a built-in tool.
export function publicProjects(): PublicProject[] {
  const managed = projectRepository.all().map(project => ({
    slug: project.slug, title: project.title, summary: project.summary,
    type: project.type, technologies: project.technologies,
    href: `/projects/${encodeURIComponent(project.slug)}`,
  }));
  const slugs = new Set(managed.map(project => project.slug));
  return [...managed, ...builtInProjects.filter(project => !slugs.has(project.slug))];
}
