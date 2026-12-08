import { animate, useInView } from "motion/react";
import { useEffect, useRef, useState } from "react";

import type { Profile } from "../../api/types";
import { usePrefersReducedMotion } from "../../hooks/usePrefersReducedMotion";
import { SafeHtml } from "../ui/SafeHtml";

function CountUp({ value }: { value: number }) {
  const ref = useRef<HTMLSpanElement>(null);
  const inView = useInView(ref, { once: true });
  const reduced = usePrefersReducedMotion();
  const [shown, setShown] = useState(0);

  useEffect(() => {
    if (!inView || reduced) return;
    const controls = animate(0, value, { duration: 1.4, ease: "easeOut", onUpdate: (v) => setShown(Math.round(v)) });
    return () => controls.stop();
  }, [inView, value, reduced]);

  return <span ref={ref}>{reduced ? value : shown}</span>;
}

export function About({ profile, projectCount, techCount }: { profile: Profile; projectCount: number; techCount: number }) {
  const stats = [
    { value: profile.years_of_experience, suffix: "+", label: "years building software" },
    { value: projectCount, suffix: "", label: "projects shipped" },
    { value: techCount, suffix: "", label: "technologies in use" },
  ].filter((s) => s.value > 0);

  return (
    <section id="about" className="section" aria-labelledby="about-title">
      <div className="container-page grid gap-12 lg:grid-cols-[minmax(0,18rem)_1fr]">
        {profile.avatar ? (
          <img
            src={profile.avatar}
            alt={profile.full_name}
            width={288}
            height={360}
            loading="lazy"
            decoding="async"
            className="aspect-[4/5] w-full max-w-72 rounded-[2rem] object-cover"
          />
        ) : (
          <div aria-hidden className="hidden aspect-[4/5] max-w-72 rounded-[2rem] bg-gradient-to-br from-primary/40 to-accent/30 lg:block" />
        )}
        <div>
          <h2 id="about-title" className="section-title">
            About me
          </h2>
          {profile.long_bio ? (
            <SafeHtml html={profile.long_bio} className="mt-6 max-w-[65ch] text-lg text-muted" />
          ) : (
            <p className="mt-6 max-w-[65ch] text-lg text-muted">{profile.short_bio}</p>
          )}
          {stats.length > 0 && (
            <dl className="mt-12 grid gap-8 sm:grid-cols-3">
              {stats.map((s) => (
                <div key={s.label} className="border-t border-line pt-4">
                  <dt className="text-sm text-muted">{s.label}</dt>
                  <dd className="font-display text-5xl font-bold [font-stretch:80%]">
                    <CountUp value={s.value} />
                    {s.suffix}
                  </dd>
                </div>
              ))}
            </dl>
          )}
        </div>
      </div>
    </section>
  );
}
