import { motion, useMotionValue, useSpring, useTransform } from "motion/react";
import { Link } from "react-router";

import type { ProjectSummary } from "../../api/types";
import { usePrefersReducedMotion } from "../../hooks/usePrefersReducedMotion";
import { SkillIcon } from "../ui/SkillIcon";

/** Card with a 3D tilt that follows the pointer (mouse only, motion allowed). */
export function ProjectCard({ project }: { project: ProjectSummary }) {
  const reduced = usePrefersReducedMotion();
  const px = useMotionValue(0.5);
  const py = useMotionValue(0.5);
  const rotateX = useSpring(useTransform(py, [0, 1], [7, -7]), { stiffness: 200, damping: 20 });
  const rotateY = useSpring(useTransform(px, [0, 1], [-7, 7]), { stiffness: 200, damping: 20 });

  return (
    <motion.article
      className="glass group relative overflow-hidden rounded-3xl [transform-style:preserve-3d]"
      style={reduced ? undefined : { rotateX, rotateY, transformPerspective: 900 }}
      onPointerMove={(e) => {
        if (reduced || e.pointerType !== "mouse") return;
        const r = e.currentTarget.getBoundingClientRect();
        px.set((e.clientX - r.left) / r.width);
        py.set((e.clientY - r.top) / r.height);
      }}
      onPointerLeave={() => {
        px.set(0.5);
        py.set(0.5);
      }}
    >
      <div className="aspect-[16/10] overflow-hidden bg-gradient-to-br from-primary/30 to-accent/20">
        {project.cover_image && (
          <img
            src={project.cover_image}
            alt=""
            loading="lazy"
            decoding="async"
            width={800}
            height={500}
            className="size-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
          />
        )}
      </div>
      <div className="p-6">
        <h3 className="font-display text-2xl font-semibold">
          {/* Stretched link: the whole card is clickable, one tab stop. */}
          <Link to={`/projects/${project.slug}`} className="after:absolute after:inset-0">
            {project.title}
          </Link>
        </h3>
        {project.summary && <p className="mt-2 text-muted">{project.summary}</p>}
        {project.tech_stack.length > 0 && (
          <ul className="mt-5 flex flex-wrap gap-3" aria-label="Built with">
            {project.tech_stack.map((t) => (
              <li key={t.id}>
                <SkillIcon slug={t.icon_slug} name={t.name} size={20} />
              </li>
            ))}
          </ul>
        )}
      </div>
    </motion.article>
  );
}
