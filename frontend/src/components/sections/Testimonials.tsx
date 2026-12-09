import { AnimatePresence, motion } from "motion/react";
import { useEffect, useState } from "react";
import { FaChevronLeft, FaChevronRight } from "react-icons/fa6";

import type { Testimonial } from "../../api/types";
import { usePrefersReducedMotion } from "../../hooks/usePrefersReducedMotion";
import { Window } from "../wm/Window";

export function Testimonials({ items }: { items: Testimonial[] }) {
  const reduced = usePrefersReducedMotion();
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const count = items.length;

  useEffect(() => {
    // Auto-play, but never with reduced motion or while the visitor is reading/hovering.
    if (reduced || paused || count < 2) return;
    const id = window.setInterval(() => setIndex((i) => (i + 1) % count), 7000);
    return () => window.clearInterval(id);
  }, [reduced, paused, count]);

  if (!count) return null;
  const t = items[index % count]!;

  return (
    <Window title="less testimonials.txt" labelledBy="testimonials-title">
        <h2 id="testimonials-title" className="section-title">
          What people say
        </h2>
        <div
          className="mt-12"
          role="region"
          aria-roledescription="carousel"
          aria-label="Testimonials"
          onPointerEnter={() => setPaused(true)}
          onPointerLeave={() => setPaused(false)}
          onFocus={() => setPaused(true)}
          onBlur={() => setPaused(false)}
        >
          <div className={count > 1 ? "min-h-[14rem]" : ""} aria-live={paused ? "polite" : "off"}>
            <AnimatePresence mode="wait">
              <motion.figure
                key={t.id}
                initial={reduced ? false : { opacity: 0, x: 30 }}
                animate={{ opacity: 1, x: 0 }}
                exit={reduced ? undefined : { opacity: 0, x: -30 }}
                transition={{ duration: 0.35 }}
                aria-roledescription="slide"
                aria-label={`${index + 1} of ${count}`}
              >
                <blockquote className="max-w-[48ch] border-l-2 border-primary pl-5 text-[clamp(1.25rem,2.4vw,1.75rem)] leading-snug font-medium">
                  &ldquo;{t.quote}&rdquo;
                </blockquote>
                <figcaption className="mt-8 flex items-center gap-4">
                  {t.avatar && (
                    <img src={t.avatar} alt="" width={48} height={48} loading="lazy" className="size-12 rounded-sm object-cover" />
                  )}
                  <div>
                    <p className="font-mono text-sm font-semibold">{t.author_name}</p>
                    <p className="text-sm text-muted">{[t.author_role, t.company].filter(Boolean).join(", ")}</p>
                  </div>
                </figcaption>
              </motion.figure>
            </AnimatePresence>
          </div>
          {count > 1 && (
            <div className="mt-8 flex items-center gap-2">
              <button
                type="button"
                className="btn btn-ghost size-11 justify-center p-0"
                aria-label="Previous testimonial"
                onClick={() => setIndex((i) => (i - 1 + count) % count)}
              >
                <FaChevronLeft aria-hidden />
              </button>
              <button
                type="button"
                className="btn btn-ghost size-11 justify-center p-0"
                aria-label="Next testimonial"
                onClick={() => setIndex((i) => (i + 1) % count)}
              >
                <FaChevronRight aria-hidden />
              </button>
              <span className="ml-2 font-mono text-xs text-muted" aria-hidden="true">
                {index + 1}/{count}
              </span>
            </div>
          )}
        </div>
    </Window>
  );
}
