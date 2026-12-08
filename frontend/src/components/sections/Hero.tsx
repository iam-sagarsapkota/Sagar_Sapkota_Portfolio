import { motion } from "motion/react";
import { lazy, Suspense, useEffect, useState } from "react";
import { FaDownload } from "react-icons/fa6";

import type { Profile } from "../../api/types";
import { usePrefersReducedMotion } from "../../hooks/usePrefersReducedMotion";
import { HeroFallback } from "../three/HeroFallback";
import { Magnetic } from "../ui/Magnetic";
import { ScrambleText } from "../ui/ScrambleText";

const HeroScene = lazy(() => import("../three/HeroScene"));

/** 3D only when motion is allowed, WebGL exists and the device isn't low-power. */
function useCanRender3D() {
  const reduced = usePrefersReducedMotion();
  const [ok, setOk] = useState(false);
  useEffect(() => {
    if (reduced) return;
    const nav = navigator as Navigator & { connection?: { saveData?: boolean }; deviceMemory?: number };
    const lowPower =
      nav.connection?.saveData || (nav.deviceMemory ?? 8) < 4 || (navigator.hardwareConcurrency ?? 8) < 4;
    const canvas = document.createElement("canvas");
    const webgl = Boolean(canvas.getContext("webgl2") ?? canvas.getContext("webgl"));
    if (lowPower || !webgl) return;
    // Defer until the browser is idle so the 3D bundle never competes with LCP.
    const idle = window.requestIdleCallback ?? ((cb: () => void) => window.setTimeout(cb, 1200));
    idle(() => setOk(true));
  }, [reduced]);
  return ok && !reduced;
}

export function Hero({ profile }: { profile: Profile }) {
  const show3D = useCanRender3D();
  const reduced = usePrefersReducedMotion();
  const [first, ...rest] = (profile.full_name || "Portfolio").split(" ");
  const phrases = profile.hero_tagline_list.length ? profile.hero_tagline_list : [profile.headline];

  const enter = (delay: number) =>
    reduced
      ? {}
      : {
          initial: { opacity: 0, y: 24 },
          animate: { opacity: 1, y: 0 },
          transition: { duration: 0.7, delay, ease: [0.2, 0.7, 0.2, 1] as const },
        };

  return (
    <section className="relative flex min-h-[100svh] items-center overflow-hidden pt-24" aria-labelledby="hero-title">
      <div className="container-page grid items-center gap-10 lg:grid-cols-[1.15fr_1fr]">
        <div>
          {profile.available_for_work && (
            <motion.p {...enter(0)} className="mb-6 inline-flex items-center gap-2 text-sm text-muted">
              <span className="relative flex size-2.5">
                <span className="absolute inline-flex size-full animate-ping rounded-full bg-accent opacity-60" />
                <span className="relative inline-flex size-2.5 rounded-full bg-accent" />
              </span>
              Available for new work
            </motion.p>
          )}
          <h1 id="hero-title" className="font-display font-bold">
            <motion.span
              {...enter(0.08)}
              className="block text-[clamp(3.75rem,12vw,8.5rem)] leading-[0.9] font-extrabold [font-stretch:100%]"
            >
              {first}
            </motion.span>
            <motion.span
              {...enter(0.18)}
              className="block text-[clamp(3.75rem,12vw,8.5rem)] leading-[0.9] font-light text-primary [font-stretch:75%]"
            >
              {rest.join(" ")}
            </motion.span>
          </h1>
          <motion.p {...enter(0.32)} className="mt-8 min-h-[1.6em] font-display text-xl font-medium sm:text-2xl">
            <ScrambleText phrases={phrases.filter(Boolean)} />
          </motion.p>
          {profile.short_bio && (
            <motion.p {...enter(0.4)} className="mt-4 max-w-[52ch] text-lg text-muted">
              {profile.short_bio}
            </motion.p>
          )}
          <motion.div {...enter(0.5)} className="mt-10 flex flex-wrap gap-3">
            <Magnetic>
              <a href="#work" className="btn btn-primary">
                View work
              </a>
            </Magnetic>
            <Magnetic>
              <a href="#contact" className="btn btn-ghost">
                Get in touch
              </a>
            </Magnetic>
            {profile.resume_pdf && (
              <Magnetic>
                <a href={profile.resume_pdf} className="btn btn-ghost" download>
                  <FaDownload aria-hidden /> Download CV
                </a>
              </Magnetic>
            )}
          </motion.div>
        </div>
        <div className="relative mx-auto aspect-square w-full max-w-[34rem]">
          {show3D ? (
            <Suspense fallback={<HeroFallback />}>
              <HeroScene />
            </Suspense>
          ) : (
            <HeroFallback />
          )}
        </div>
      </div>
    </section>
  );
}
