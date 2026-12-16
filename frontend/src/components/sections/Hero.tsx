import { FaDownload } from "react-icons/fa6";

import { usePrefersReducedMotion } from "../../hooks/usePrefersReducedMotion";
import { type ShellData, userName } from "../../lib/shell";
import { Terminal } from "../terminal/Terminal";
import { ScrambleText } from "../ui/ScrambleText";
import { Window } from "../wm/Window";

export function Hero({ shell }: { shell: Omit<ShellData, "history" | "host"> }) {
  const { profile } = shell;
  const reduced = usePrefersReducedMotion();
  const phrases = profile.hero_tagline_list.length ? profile.hero_tagline_list : [profile.headline];
  const user = userName(profile);

  // One orchestrated moment: the shell "prints" its lines in order on load (CSS: .print-N).
  const line = (i: number) => (reduced ? "" : `print print-${i} `);

  const facts = [
    profile.location && { key: "location", value: profile.location },
    profile.years_of_experience > 0 && {
      key: "uptime",
      value: `${profile.years_of_experience}+ years`,
    },
    {
      key: "status",
      value: profile.available_for_work ? "available for new work" : "not taking new work",
    },
  ].filter((f): f is { key: string; value: string } => Boolean(f));

  return (
    <div className="grid gap-tile pt-12 lg:grid-cols-[1fr_1.15fr]">
      <Window
        title={`${user}@${window.location.hostname}: ~/README.md`}
        labelledBy="hero-title"
        focusable={false}
        className="flex flex-col"
        bodyClassName="win-body flex flex-1 flex-col justify-center font-mono"
      >
        <p className={`${line(0)}prompt`}>whoami</p>
        <h1
          id="hero-title"
          className={`${line(1)}mt-2 text-[clamp(2.2rem,5vw,4rem)] leading-[0.95] font-extrabold tracking-[-0.04em] text-primary`}
        >
          {profile.full_name || "Portfolio"}
        </h1>

        <p className={`${line(2)}prompt mt-6`}>cat role.txt</p>
        <p className={`${line(3)}caret mt-1 min-h-[1.6em] text-base font-medium sm:text-lg`}>
          <ScrambleText phrases={phrases.filter(Boolean)} />
        </p>
        {profile.short_bio && (
          <p className={`${line(3)}mt-3 max-w-[60ch] font-sans text-base text-muted`}>
            {profile.short_bio}
          </p>
        )}

        <dl className={`${line(4)}mt-5 grid max-w-xl grid-cols-[auto_1fr] gap-x-6 text-sm`}>
          {facts.map((f) => (
            <div key={f.key} className="contents">
              <dt className="text-accent">{f.key}</dt>
              <dd className={f.key === "status" && profile.available_for_work ? "text-green" : ""}>
                {f.value}
              </dd>
            </div>
          ))}
        </dl>

        <div className={`${line(5)}mt-6 flex flex-wrap gap-3`}>
          <a href="#work" className="btn btn-primary">
            View work
          </a>
          <a href="#contact" className="btn btn-ghost">
            Get in touch
          </a>
          {profile.resume_pdf && (
            <a href={profile.resume_pdf} className="btn btn-ghost" download>
              <FaDownload aria-hidden /> Download CV
            </a>
          )}
        </div>
      </Window>

      <Window
        title="psh: interactive shell"
        labelledBy="shell-title"
        className="flex flex-col"
        bodyClassName="relative h-[26rem] sm:h-[24rem] lg:h-auto lg:min-h-[26rem] lg:flex-1"
      >
        <h2 id="shell-title" className="sr-only">
          Interactive terminal
        </h2>
        <Terminal data={shell} />
      </Window>
    </div>
  );
}
