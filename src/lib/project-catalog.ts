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

const builtInProjects: PublicProject[] = [
  {
    slug: "cihuishiguang",
    title: "词汇时光",
    summary: "把碎片时间变成看得见的英语进步：每日四档英文内容、点词即查、英汉互译译解与间隔复习。",
    type: "产品",
    technologies: ["微信小程序", "CloudBase", "AI", "Canvas"],
    href: "/projects/cihuishiguang",
  },
  {
    slug: "memes",
    title: "表情包工坊",
    summary: "搜索经典台词，制作和收藏表情包，支持授权素材审核与作者投稿。",
    type: "实验",
    technologies: ["Next.js", "Canvas", "GIF"],
    href: "/projects/memes",
  },
];

// The public catalogue includes site tools and published projects. Prefer a
// managed project when it uses the same slug as a built-in tool.
export function publicProjects(): PublicProject[] {
  const managed = projectRepository.all().map((project) => ({
    slug: project.slug,
    title: project.title,
    summary: project.summary,
    type: project.type,
    technologies: project.technologies,
    href: `/projects/${encodeURIComponent(project.slug)}`,
  }));
  const slugs = new Set(managed.map((project) => project.slug));
  return [...managed, ...builtInProjects.filter((project) => !slugs.has(project.slug))];
}
