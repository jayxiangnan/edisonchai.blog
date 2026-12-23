import { RouteButton } from "@/components/ui/route-button";
import { projectRepository } from "@/lib/project-repository";
import { viewCounts } from "@/lib/page-views";
import { ViewCount } from "@/components/ui/view-count";

export async function ProjectShowcase() {
  const projects = projectRepository.all();
  const views = viewCounts("projects");
  return (
    <div className="project-grid">
      {projects.map((project, i) => (
        <RouteButton
          className="project-card"
          href={`/projects/${encodeURIComponent(project.slug)}`}
          key={project.slug}
          id={project.slug}
        >
          <div className="top">
            <span className="tag">
              <i aria-hidden="true" />
              {project.type}
            </span>
            <span className="idx">/ {String(i + 1).padStart(2, "0")}</span>
          </div>
          <h3>{project.title}</h3>
          <p>{project.summary}</p>
          <ViewCount count={views[project.slug]} />
          <div className="techs">
            {project.technologies.map((t) => (
              <span key={t}>{t}</span>
            ))}
          </div>
          <span className="project-card-link">查看详情 →</span>
        </RouteButton>
      ))}
    </div>
  );
}
