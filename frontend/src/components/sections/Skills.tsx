import { FaCode } from "react-icons/fa6";

import type { Skill, SkillCategory } from "../../api/types";
import { useSkillIcon } from "../../hooks/useSkillIcon";
import { Window } from "../wm/Window";

/** Near-white brand colors (GitHub, Next.js, Rust…) would vanish on the light
 *  theme: draw those in the theme's ink color instead. */
function tileColor(hex: string): string {
  const m = /^#([0-9a-f]{6})$/i.exec(hex);
  if (!m?.[1]) return "var(--c-ink)";
  const n = parseInt(m[1], 16);
  const [r, g, b] = [n >> 16, (n >> 8) & 255, n & 255];
  return (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255 > 0.85 ? "var(--c-ink)" : hex;
}

function SkillTile({ skill, index }: { skill: Skill; index: number }) {
  const icon = useSkillIcon(skill.icon_slug);
  const Icon = icon?.Icon ?? FaCode;
  return (
    <li
      className="skill-tile"
      style={{
        ["--brand" as string]: icon ? tileColor(icon.color) : "var(--c-muted)",
        ["--i" as string]: index,
      }}
    >
      <span className="skill-tile-icon">
        <Icon size={34} aria-hidden="true" />
      </span>
      <span className="skill-tile-name">{skill.name}</span>
    </li>
  );
}

export function Skills({ categories }: { categories: SkillCategory[] }) {
  const withSkills = categories.filter((c) => c.skills.length > 0);
  if (!withSkills.length) return null;
  return (
    <Window id="skills" title="ls ~/skills" labelledBy="skills-title">
      <h2 id="skills-title" className="section-title">
        Tools I work with every day
      </h2>
      <div className="mt-10 grid grid-cols-1 gap-10 xl:grid-cols-2">
        {withSkills.map((cat) => (
          <div key={cat.id}>
            <h3 className="font-mono text-sm font-semibold text-accent">
              {cat.name.toLowerCase().replace(/\s+/g, "-")}/
            </h3>
            <ul className="mt-4 grid grid-cols-[repeat(auto-fill,minmax(6.25rem,1fr))] gap-3">
              {cat.skills.map((skill, i) => (
                <SkillTile key={skill.id} skill={skill} index={i} />
              ))}
            </ul>
          </div>
        ))}
      </div>
    </Window>
  );
}
