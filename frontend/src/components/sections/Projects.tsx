import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { useMemo, useState } from "react";

import { projectsQuery } from "../../api/public";
import type { SkillCategory } from "../../api/types";
import { ProjectCard } from "./ProjectCard";

export function Projects({ categories }: { categories: SkillCategory[] }) {
  const [tech, setTech] = useState("");
  const [page, setPage] = useState(1);
  const { data, isPending, isError } = useQuery({ ...projectsQuery(tech, page), placeholderData: keepPreviousData });

  // Filter chips: featured skills are the technologies worth filtering by.
  const filters = useMemo(
    () => categories.flatMap((c) => c.skills).filter((s) => s.is_featured && s.icon_slug),
    [categories],
  );

  const choose = (slug: string) => {
    setTech(slug);
    setPage(1);
  };

  return (
    <section id="work" className="section" aria-labelledby="work-title">
      <div className="container-page">
        <h2 id="work-title" className="section-title">
          Selected work
        </h2>

        {filters.length > 0 && (
          <div role="group" aria-label="Filter projects by technology" className="mt-8 flex flex-wrap gap-2">
            {[{ id: 0, name: "All", icon_slug: "" }, ...filters].map((f) => (
              <button
                key={f.id}
                type="button"
                aria-pressed={tech === f.icon_slug}
                onClick={() => choose(f.icon_slug)}
                className={`rounded-full border px-4 py-1.5 text-sm transition-colors ${
                  tech === f.icon_slug ? "border-accent bg-accent text-[#1a1c3a]" : "border-line hover:border-primary"
                }`}
              >
                {f.name}
              </button>
            ))}
          </div>
        )}

        <div aria-live="polite" aria-busy={isPending}>
          {isError && <p className="mt-10 text-muted">Projects could not be loaded. Refresh the page to try again.</p>}
          {data && data.results.length === 0 && (
            <p className="mt-10 text-muted">No projects use this technology yet. Choose another filter.</p>
          )}
          <div className="mt-10 grid gap-6 md:grid-cols-2">
            {data?.results.map((p) => <ProjectCard key={p.id} project={p} />)}
          </div>
        </div>

        {data && data.num_pages > 1 && (
          <nav aria-label="Project pages" className="mt-10 flex items-center gap-3">
            <button type="button" className="btn btn-ghost" disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>
              Previous
            </button>
            <span className="text-sm text-muted">
              Page {page} of {data.num_pages}
            </span>
            <button
              type="button"
              className="btn btn-ghost"
              disabled={page >= data.num_pages}
              onClick={() => setPage((p) => p + 1)}
            >
              Next
            </button>
          </nav>
        )}
      </div>
    </section>
  );
}
