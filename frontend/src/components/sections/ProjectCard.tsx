import { Link } from "react-router";

import type { ProjectSummary } from "../../api/types";
import { SkillIcon } from "../ui/SkillIcon";

/** A project is a small window of its own; the title bar shows its slug. */
export function ProjectCard({ project }: { project: ProjectSummary }) {
  return (
    <article className="win group relative flex flex-col hover:border-primary">
      <div
        className="win-bar group-hover:bg-primary group-hover:text-on-primary"
        aria-hidden="true"
      >
        <span className="truncate">~/projects/{project.slug}</span>
      </div>
      {project.cover_image && (
        <div className="aspect-[16/9] overflow-hidden border-b border-line bg-bg">
          <img
            src={project.cover_image}
            alt=""
            loading="lazy"
            decoding="async"
            width={800}
            height={450}
            className="size-full object-cover"
          />
        </div>
      )}
      <div className="flex flex-1 flex-col p-5">
        <h3 className="text-xl font-semibold">
          {/* Stretched link: the whole card is clickable, one tab stop. */}
          <Link to={`/projects/${project.slug}`} className="after:absolute after:inset-0">
            {project.title}
          </Link>
        </h3>
        {project.summary && <p className="mt-2 text-muted">{project.summary}</p>}
        {project.tech_stack.length > 0 && (
          <ul className="mt-auto flex flex-wrap gap-3 pt-5" aria-label="Built with">
            {project.tech_stack.map((t) => (
              <li key={t.id}>
                <SkillIcon slug={t.icon_slug} name={t.name} size={20} />
              </li>
            ))}
          </ul>
        )}
      </div>
    </article>
  );
}
