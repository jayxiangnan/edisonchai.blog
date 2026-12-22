import { z } from "zod";

export const PROJECT_TYPES = ["产品", "开源", "实验", "写作"] as const;
export const PROJECT_STATUSES = ["持续维护", "已完成", "实验中", "已归档"] as const;

export type Project = {
  title: string;
  slug: string;
  summary: string;
  detail: string;
  details?: {
    background?: string;
    problem?: string;
    approach?: string;
    contribution?: string;
    status?: (typeof PROJECT_STATUSES)[number];
  };
  type: (typeof PROJECT_TYPES)[number];
  technologies: string[];
  repositoryUrl?: string;
  demoUrl?: string;
  articleUrl?: string;
  featured: boolean;
  order: number;
};

const optionalUrl = z
  .string()
  .trim()
  .max(500)
  .refine((value) => value === "" || /^https?:\/\//.test(value), "需为 http(s) 链接")
  .optional()
  .transform((value) => (value ? value : undefined));

export const projectInputSchema = z.object({
  title: z.string().trim().min(1, "标题必填").max(80),
  slug: z.string().trim().min(1, "slug 必填").max(120),
  summary: z.string().trim().min(1, "简介必填").max(200),
  detail: z.string().trim().min(1, "详细描述必填").max(4000),
  type: z.enum(PROJECT_TYPES),
  technologies: z.array(z.string().trim().min(1)).min(1, "至少填写一项技术"),
  status: z.enum(PROJECT_STATUSES).default("持续维护"),
  background: z.string().trim().max(4000).optional().default(""),
  problem: z.string().trim().max(4000).optional().default(""),
  approach: z.string().trim().max(4000).optional().default(""),
  contribution: z.string().trim().max(4000).optional().default(""),
  repositoryUrl: optionalUrl,
  demoUrl: optionalUrl,
  articleUrl: z.string().trim().max(200).optional().transform((value) => (value ? value : undefined)),
  featured: z.boolean().default(false),
  order: z.number().int().min(0).max(999).default(99),
});

export type ProjectInput = z.infer<typeof projectInputSchema>;

/** 把表单输入转换为存储结构；空的可选文案不落盘。 */
export function toProject(input: ProjectInput): Project {
  const clean = (value?: string) => (value ? value : undefined);
  return {
    title: input.title,
    slug: input.slug,
    summary: input.summary,
    detail: input.detail,
    details: {
      background: clean(input.background),
      problem: clean(input.problem),
      approach: clean(input.approach),
      contribution: clean(input.contribution),
      status: input.status,
    },
    type: input.type,
    technologies: input.technologies,
    repositoryUrl: input.repositoryUrl,
    demoUrl: input.demoUrl,
    articleUrl: input.articleUrl,
    featured: input.featured,
    order: input.order,
  };
}

/** 把存储结构转换为表单初值。 */
export function toProjectInput(project: Project): ProjectInput {
  return {
    title: project.title,
    slug: project.slug,
    summary: project.summary,
    detail: project.detail,
    type: project.type,
    technologies: project.technologies,
    status: project.details?.status ?? "持续维护",
    background: project.details?.background ?? "",
    problem: project.details?.problem ?? "",
    approach: project.details?.approach ?? "",
    contribution: project.details?.contribution ?? "",
    repositoryUrl: project.repositoryUrl ?? "",
    demoUrl: project.demoUrl ?? "",
    articleUrl: project.articleUrl ?? "",
    featured: project.featured,
    order: project.order,
  };
}
