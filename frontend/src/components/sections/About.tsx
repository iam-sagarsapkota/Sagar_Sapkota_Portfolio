import { useEffect, useRef, useState } from "react";

import type { Profile } from "../../api/types";
import { useInView } from "../../hooks/useInView";
import { usePrefersReducedMotion } from "../../hooks/usePrefersReducedMotion";
import { SafeHtml } from "../ui/SafeHtml";
import { Window } from "../wm/Window";

function CountUp({ value }: { value: number }) {
  const ref = useRef<HTMLSpanElement>(null);
  const inView = useInView(ref, { once: true });
  const reduced = usePrefersReducedMotion();
  const [shown, setShown] = useState(0);

  useEffect(() => {
    if (!inView || reduced) return;
    const start = performance.now();
    let frame = 0;
    const tick = (now: number) => {
      const t = Math.min(1, (now - start) / 1200);
      setShown(Math.round(value * (1 - (1 - t) ** 3))); // ease-out cubic
      if (t < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [inView, value, reduced]);

  return <span ref={ref}>{reduced ? value : shown}</span>;
}

// One column per stat, so a hidden stat (e.g. no projects yet) leaves no empty cell.
const STAT_COLS: Record<number, string> = { 1: "grid-cols-1", 2: "grid-cols-2", 3: "grid-cols-3" };

export function About({
  profile,
  projectCount,
  techCount,
}: {
  profile: Profile;
  projectCount: number;
  techCount: number;
}) {
  const stats = [
    { value: profile.years_of_experience, suffix: "+", label: "years building software" },
    { value: projectCount, suffix: "", label: "projects shipped" },
    { value: techCount, suffix: "", label: "technologies in use" },
  ].filter((s) => s.value > 0);

  return (
    <Window id="about" title="~/about.md" labelledBy="about-title">
      <div className="grid gap-10 lg:grid-cols-[minmax(0,16rem)_1fr]">
        {profile.avatar ? (
          <img
            src={profile.avatar}
            alt={profile.full_name}
            width={256}
            height={320}
            loading="lazy"
            decoding="async"
            className="aspect-[4/5] w-full max-w-64 rounded-[4px] border border-line object-cover"
          />
        ) : null}
        <div className={profile.avatar ? "" : "lg:col-span-2"}>
          <h2 id="about-title" className="section-title">
            About me
          </h2>
          {profile.long_bio ? (
            <SafeHtml html={profile.long_bio} className="mt-6 max-w-[68ch] text-lg text-muted" />
          ) : (
            <p className="mt-6 max-w-[68ch] text-lg text-muted">{profile.short_bio}</p>
          )}
          {stats.length > 0 && (
            <dl
              className={`mt-10 grid gap-px overflow-hidden rounded-[4px] border border-line bg-line ${STAT_COLS[stats.length]}`}
            >
              {stats.map((s) => (
                <div key={s.label} className="flex flex-col-reverse justify-end bg-win p-3 sm:p-4">
                  <dt className="mt-1 text-xs text-muted sm:text-sm">{s.label}</dt>
                  <dd className="font-mono text-3xl font-bold text-primary sm:text-4xl">
                    <CountUp value={s.value} />
                    {s.suffix}
                  </dd>
                </div>
              ))}
            </dl>
          )}
        </div>
      </div>
    </Window>
  );
}
