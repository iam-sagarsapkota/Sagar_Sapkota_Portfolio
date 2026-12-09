import { motion } from "motion/react";
import { lazy, Suspense, useEffect, useState } from "react";
import { FaDownload } from "react-icons/fa6";

import type { Profile } from "../../api/types";
import { usePrefersReducedMotion } from "../../hooks/usePrefersReducedMotion";
import { HeroFallback } from "../three/HeroFallback";
import { ScrambleText } from "../ui/ScrambleText";
import { Window } from "../wm/Window";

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
    const wide = window.matchMedia("(min-width: 1024px)").matches; // graph window is desktop-only
    if (lowPower || !webgl || !wide) return;
    // Defer until the browser is idle so the 3D bundle never competes with LCP.
    const idle = window.requestIdleCallback ?? ((cb: () => void) => window.setTimeout(cb, 1200));
    idle(() => setOk(true));
  }, [reduced]);
  return ok && !reduced;
}

export function Hero({ profile }: { profile: Profile }) {
  const show3D = useCanRender3D();
  const reduced = usePrefersReducedMotion();
  const phrases = profile.hero_tagline_list.length ? profile.hero_tagline_list : [profile.headline];
  const user = (profile.full_name.split(" ")[0] || "guest").toLowerCase().replace(/[^a-z0-9_-]/g, "");

  // One orchestrated moment: the shell "prints" its lines in order on load.
  const line = (i: number) =>
    reduced
      ? {}
      : {
          initial: { opacity: 0 },
          animate: { opacity: 1 },
          transition: { duration: 0.01, delay: 0.15 + i * 0.22 },
        };

  const facts = [
    profile.location && { key: "location", value: profile.location },
    profile.years_of_experience > 0 && { key: "uptime", value: `${profile.years_of_experience}+ years` },
    { key: "status", value: profile.available_for_work ? "available for new work" : "not taking new work" },
  ].filter((f): f is { key: string; value: string } => Boolean(f));

  return (
    <div className="grid gap-tile pt-12 lg:min-h-[calc(100svh-3.75rem)] lg:grid-cols-[1.35fr_1fr]">
      <Window title={`${user}@${window.location.hostname}: ~`} labelledBy="hero-title" className="flex flex-col" bodyClassName="win-body flex flex-1 flex-col justify-center font-mono">
        <motion.p {...line(0)} className="prompt">whoami</motion.p>
        <motion.h1
          {...line(1)}
          id="hero-title"
          className="mt-3 text-[clamp(2.4rem,7.5vw,5.75rem)] leading-[0.95] font-extrabold tracking-[-0.04em] text-primary [font-stretch:87.5%]"
        >
          {profile.full_name || "Portfolio"}
        </motion.h1>

        <motion.p {...line(2)} className="prompt mt-10">cat role.txt</motion.p>
        <motion.p {...line(3)} className="caret mt-2 min-h-[1.6em] text-lg font-medium sm:text-xl">
          <ScrambleText phrases={phrases.filter(Boolean)} />
        </motion.p>
        {profile.short_bio && (
          <motion.p {...line(3)} className="mt-4 max-w-[60ch] font-sans text-lg text-muted">
            {profile.short_bio}
          </motion.p>
        )}

        <motion.dl {...line(4)} className="mt-8 grid max-w-xl grid-cols-[auto_1fr] gap-x-6 gap-y-1 text-sm">
          {facts.map((f) => (
            <div key={f.key} className="contents">
              <dt className="text-accent">{f.key}</dt>
              <dd className={f.key === "status" && profile.available_for_work ? "text-green" : ""}>{f.value}</dd>
            </div>
          ))}
        </motion.dl>

        <motion.div {...line(5)} className="mt-10 flex flex-wrap gap-3">
          <a href="#work" className="btn btn-primary">View work</a>
          <a href="#contact" className="btn btn-ghost">Get in touch</a>
          {profile.resume_pdf && (
            <a href={profile.resume_pdf} className="btn btn-ghost" download>
              <FaDownload aria-hidden /> Download CV
            </a>
          )}
        </motion.div>
      </Window>

      <Window title="~/system-graph" focusable={false} className="hidden lg:flex lg:flex-col" bodyClassName="relative flex-1 bg-bg">
        <div className="absolute inset-0 grid place-items-center p-6">
          <div className="aspect-square w-full max-w-[30rem]">
            {show3D ? (
              <Suspense fallback={<HeroFallback />}>
                <HeroScene />
              </Suspense>
            ) : (
              <HeroFallback />
            )}
          </div>
        </div>
      </Window>
    </div>
  );
}
