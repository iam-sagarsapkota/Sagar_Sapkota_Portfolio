import type { SkillCategory } from "../../api/types";
import { SkillIcon } from "../ui/SkillIcon";
import { Window } from "../wm/Window";

const CELLS = 10;

/** htop-style meter: [|||||||   ] 72%. Text, so it inherits the theme. */
function Meter({ value }: { value: number }) {
  const filled = Math.round((Math.max(0, Math.min(100, value)) / 100) * CELLS);
  return (
    <span className="font-mono text-xs whitespace-pre" title={`${value}% proficiency`}>
      <span aria-hidden="true">
        <span className="text-muted">[</span>
        <span className="text-green">{"|".repeat(filled)}</span>
        <span>{" ".repeat(CELLS - filled)}</span>
        <span className="text-muted">]</span>
        <span className="ml-2 inline-block w-[4ch] text-right text-muted">{value}%</span>
      </span>
      <span className="sr-only">{value}% proficiency</span>
    </span>
  );
}

export function Skills({ categories }: { categories: SkillCategory[] }) {
  const withSkills = categories.filter((c) => c.skills.length > 0);
  if (!withSkills.length) return null;
  return (
    <Window id="skills" title="ls -l ~/skills" labelledBy="skills-title">
      <h2 id="skills-title" className="section-title">
        Tools I work with every day
      </h2>
      <div className="mt-10 grid grid-cols-1 gap-10 xl:grid-cols-2">
        {withSkills.map((cat) => (
          <div key={cat.id}>
            <h3 className="font-mono text-sm font-semibold text-accent">
              {cat.name.toLowerCase().replace(/\s+/g, "-")}/
            </h3>
            <ul className="mt-3 divide-y divide-line border-y border-line">
              {cat.skills.map((skill) => (
                <li key={skill.id} className="flex items-center gap-3 py-2">
                  <SkillIcon slug={skill.icon_slug} name={skill.name} size={20} />
                  <span className="min-w-0 flex-1 truncate font-medium">{skill.name}</span>
                  {skill.years_used > 0 && (
                    <span className="hidden font-mono text-xs text-muted sm:inline">
                      {skill.years_used}y
                    </span>
                  )}
                  <Meter value={skill.proficiency} />
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
    </Window>
  );
}
