import { notFound } from "next/navigation";
import { projectRepository } from "@/lib/project-repository";
import { ProjectEditor } from "@/components/admin/project-editor";

export const dynamic = "force-dynamic";

type Props = {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ saved?: string }>;
};

export default async function EditProjectPage({ params, searchParams }: Props) {
  const { slug } = await params;
  const { saved } = await searchParams;
  const project = projectRepository.get(slug);
  if (!project) notFound();
  return (
    <div className="admin">
      <div className="admin-head"><h1>编辑项目</h1><span className="badge published">{project.type}</span></div>
      <ProjectEditor initial={project} isNew={false} savedNotice={saved === "1"} />
    </div>
  );
}
