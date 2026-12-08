import type { SkillCategory } from "../../api/types";
import { Reveal } from "../ui/Reveal";
import { SkillIcon } from "../ui/SkillIcon";

function Ring({ value }: { value: number }) {
  const r = 15;
  const c = 2 * Math.PI * r;
  return (
    <svg viewBox="0 0 36 36" className="size-9 -rotate-90" aria-hidden="true">
      <circle cx="18" cy="18" r={r} fill="none" stroke="var(--c-line)" strokeWidth="3" />
      <circle
        cx="18" cy="18" r={r} fill="none" stroke="var(--c-primary)" strokeWidth="3" strokeLinecap="round"
        strokeDasharray={c} strokeDashoffset={c * (1 - value / 100)}
      />
    </svg>
  );
}

export function Skills({ categories }: { categories: SkillCategory[] }) {
  const withSkills = categories.filter((c) => c.skills.length > 0);
  if (!withSkills.length) return null;
  return (
    <section id="skills" className="section" aria-labelledby="skills-title">
      <div className="container-page">
        <h2 id="skills-title" className="section-title">
          Tools I work with every day
        </h2>
        <div className="mt-14 grid gap-12">
          {withSkills.map((cat) => (
            <div key={cat.id} className="grid gap-5 md:grid-cols-[12rem_1fr]">
              <h3 className="font-display text-xl font-semibold text-muted">{cat.name}</h3>
              <ul className="grid grid-cols-[repeat(auto-fill,minmax(13.5rem,1fr))] gap-3">
                {cat.skills.map((skill, i) => (
                  <li key={skill.id}>
                    <Reveal delay={Math.min(i * 0.04, 0.4)}>
                      <div className="glass flex items-center gap-3 rounded-2xl p-3">
                        <SkillIcon slug={skill.icon_slug} name={skill.name} />
                        <div className="min-w-0 flex-1">
                          <p className="font-medium leading-tight">{skill.name}</p>
                          {skill.years_used > 0 && (
                            <p className="text-xs text-muted">{skill.years_used} yrs</p>
                          )}
                        </div>
                        <div className="relative" title={`${skill.proficiency}% proficiency`}>
                          <Ring value={skill.proficiency} />
                          <span className="sr-only">{skill.proficiency}% proficiency</span>
                        </div>
                      </div>
                    </Reveal>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
