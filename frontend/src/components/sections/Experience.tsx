import type { ExperiencePayload } from "../../api/types";
import { dateRange, monthYear } from "../../lib/format";
import { Reveal } from "../ui/Reveal";
import { SkillIcon } from "../ui/SkillIcon";

export function Experience({ data }: { data: ExperiencePayload }) {
  const { experience, education, certifications } = data;
  if (!experience.length && !education.length && !certifications.length) return null;

  return (
    <section id="experience" className="section" aria-labelledby="experience-title">
      <div className="container-page">
        <h2 id="experience-title" className="section-title">
          Where I&apos;ve worked
        </h2>

        {/* A real sequence, so it is an ordered list with numbered markers. */}
        <ol className="relative mt-14 border-l border-line pl-8 sm:pl-12">
          {experience.map((job, i) => (
            <li key={job.id} className="relative pb-14 last:pb-0">
              <span
                aria-hidden
                className="absolute top-1 -left-[calc(2rem+0.8rem)] grid size-[1.6rem] place-items-center rounded-full bg-accent font-display text-xs font-bold text-[#1a1c3a] sm:-left-[calc(3rem+0.8rem)]"
              >
                {experience.length - i}
              </span>
              <Reveal>
                <p className="text-sm text-muted">
                  {dateRange(job.start_date, job.end_date)}
                  {job.location && <> &nbsp;/&nbsp; {job.location}</>}
                </p>
                <h3 className="mt-1 font-display text-2xl font-semibold">
                  {job.role} <span className="text-muted">at {job.company}</span>
                </h3>
                {job.description && <p className="mt-3 max-w-[65ch] text-muted">{job.description}</p>}
                {job.achievements.length > 0 && (
                  <ul className="mt-4 grid max-w-[65ch] gap-2">
                    {job.achievements.map((a) => (
                      <li key={a} className="flex gap-3">
                        <span aria-hidden className="mt-2.5 size-1.5 shrink-0 rounded-full bg-primary" />
                        {a}
                      </li>
                    ))}
                  </ul>
                )}
                {job.technologies.length > 0 && (
                  <ul className="mt-5 flex flex-wrap gap-3" aria-label="Technologies used">
                    {job.technologies.map((t) => (
                      <li key={t.id}>
                        <SkillIcon slug={t.icon_slug} name={t.name} size={22} />
                      </li>
                    ))}
                  </ul>
                )}
              </Reveal>
            </li>
          ))}
        </ol>

        {(education.length > 0 || certifications.length > 0) && (
          <div className="mt-20 grid gap-12 md:grid-cols-2">
            {education.length > 0 && (
              <div>
                <h3 className="font-display text-2xl font-semibold">Education</h3>
                <ul className="mt-5 grid gap-5">
                  {education.map((e) => (
                    <li key={e.id}>
                      <p className="font-medium">
                        {e.degree}
                        {e.field && `, ${e.field}`}
                      </p>
                      <p className="text-sm text-muted">
                        {e.institution}
                        {e.start_date && <> &nbsp;/&nbsp; {dateRange(e.start_date, e.end_date)}</>}
                      </p>
                    </li>
                  ))}
                </ul>
              </div>
            )}
            {certifications.length > 0 && (
              <div>
                <h3 className="font-display text-2xl font-semibold">Certifications</h3>
                <ul className="mt-5 grid gap-5">
                  {certifications.map((c) => (
                    <li key={c.id} className="flex items-center gap-4">
                      {c.badge_image && (
                        <img src={c.badge_image} alt="" width={40} height={40} loading="lazy" className="size-10 rounded" />
                      )}
                      <div>
                        {c.credential_url ? (
                          <a href={c.credential_url} target="_blank" rel="noopener noreferrer" className="font-medium hover:text-primary">
                            {c.name}
                          </a>
                        ) : (
                          <p className="font-medium">{c.name}</p>
                        )}
                        <p className="text-sm text-muted">
                          {c.issuer}
                          {c.issue_date && <> &nbsp;/&nbsp; {monthYear(c.issue_date)}</>}
                        </p>
                      </div>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        )}
      </div>
    </section>
  );
}
