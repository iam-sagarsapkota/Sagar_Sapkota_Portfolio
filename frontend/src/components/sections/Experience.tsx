import type { ExperiencePayload } from "../../api/types";
import { dateRange, monthYear } from "../../lib/format";
import { SkillIcon } from "../ui/SkillIcon";
import { Window } from "../wm/Window";

export function Experience({ data }: { data: ExperiencePayload }) {
  const { experience, education, certifications } = data;
  if (!experience.length && !education.length && !certifications.length) return null;

  return (
    <Window id="experience" title="git log --graph career" labelledBy="experience-title">
      <h2 id="experience-title" className="section-title">
        Where I&apos;ve worked
      </h2>

      {/* A real sequence (newest first), drawn as a git graph. */}
      {experience.length > 0 && (
        <ol className="mt-10 grid">
          {experience.map((job, i) => (
            <li
              key={job.id}
              className="relative grid grid-cols-[1.25rem_1fr] gap-x-4 pb-12 last:pb-0"
            >
              <span aria-hidden="true" className="relative flex justify-center">
                <span className="absolute top-0 bottom-0 w-px bg-line" />
                <span
                  className={`relative mt-1.5 size-3 rounded-full border-2 ${
                    i === 0 && !job.end_date ? "border-primary bg-primary" : "border-accent bg-win"
                  }`}
                />
              </span>
              <div className="min-w-0">
                <p className="font-mono text-sm text-primary">
                  {dateRange(job.start_date, job.end_date)}
                  {i === 0 && !job.end_date && (
                    <span className="ml-2 whitespace-nowrap text-green">(HEAD -&gt; current)</span>
                  )}
                </p>
                <h3 className="mt-1 text-xl font-semibold">
                  {job.role} <span className="font-normal text-muted">at {job.company}</span>
                </h3>
                {job.location && <p className="font-mono text-xs text-muted">{job.location}</p>}
                {job.description && (
                  <p className="mt-3 max-w-[68ch] text-muted">{job.description}</p>
                )}
                {job.achievements.length > 0 && (
                  <ul className="mt-4 grid max-w-[68ch] gap-1.5">
                    {job.achievements.map((a) => (
                      <li key={a} className="flex gap-3">
                        <span aria-hidden="true" className="font-mono text-green">
                          +
                        </span>
                        {a}
                      </li>
                    ))}
                  </ul>
                )}
                {job.technologies.length > 0 && (
                  <ul className="mt-4 flex flex-wrap gap-3" aria-label="Technologies used">
                    {job.technologies.map((t) => (
                      <li key={t.id}>
                        <SkillIcon slug={t.icon_slug} name={t.name} size={20} />
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </li>
          ))}
        </ol>
      )}

      {(education.length > 0 || certifications.length > 0) && (
        <div
          className={`grid gap-10 md:grid-cols-2 ${experience.length ? "mt-14 border-t border-line pt-10" : "mt-10"}`}
        >
          {education.length > 0 && (
            <div>
              <h3 className="font-mono text-sm font-semibold text-accent">education/</h3>
              <ul className="mt-4 grid gap-4">
                {education.map((e) => (
                  <li key={e.id}>
                    <p className="font-medium">
                      {e.degree}
                      {e.field && `, ${e.field}`}
                    </p>
                    <p className="text-sm text-muted">
                      {e.institution}
                      {e.start_date && <>, {dateRange(e.start_date, e.end_date)}</>}
                    </p>
                  </li>
                ))}
              </ul>
            </div>
          )}
          {certifications.length > 0 && (
            <div>
              <h3 className="font-mono text-sm font-semibold text-accent">certifications/</h3>
              <ul className="mt-4 grid gap-4">
                {certifications.map((c) => (
                  <li key={c.id} className="flex items-center gap-4">
                    {c.badge_image && (
                      <img
                        src={c.badge_image}
                        alt=""
                        width={40}
                        height={40}
                        loading="lazy"
                        className="size-10 rounded-sm"
                      />
                    )}
                    <div>
                      {c.credential_url ? (
                        <a
                          href={c.credential_url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="font-medium underline decoration-line underline-offset-4 hover:text-primary"
                        >
                          {c.name}
                        </a>
                      ) : (
                        <p className="font-medium">{c.name}</p>
                      )}
                      <p className="text-sm text-muted">
                        {c.issuer}
                        {c.issue_date && <>, {monthYear(c.issue_date)}</>}
                      </p>
                    </div>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}
    </Window>
  );
}
