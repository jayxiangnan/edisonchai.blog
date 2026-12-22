import Link from "next/link";
import { projectRepository } from "@/lib/project-repository";

export async function ProjectShowcase() {
  const projects = projectRepository.all();
  return (
    <div className="project-grid">
      {projects.map((project, i) => (
        <Link className="project-card" href={`/projects/${encodeURIComponent(project.slug)}`} key={project.slug} id={project.slug}>
          <div className="top">
            <span className="tag"><i aria-hidden="true" />{project.type}</span>
            <span className="idx">/ {String(i + 1).padStart(2, "0")}</span>
          </div>
          <h3>{project.title}</h3>
          <p>{project.summary}</p>
          <div className="techs">{project.technologies.map((t) => <span key={t}>{t}</span>)}</div>
          <span className="project-card-link">查看详情 →</span>
        </Link>
      ))}
    </div>
  );
}
