import { AnimatePresence, motion } from "motion/react";
import { useEffect, useState } from "react";
import { FaChevronLeft, FaChevronRight } from "react-icons/fa6";

import type { Testimonial } from "../../api/types";
import { usePrefersReducedMotion } from "../../hooks/usePrefersReducedMotion";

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
    <section className="section" aria-labelledby="testimonials-title">
      <div className="container-page">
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
          <div className="min-h-[16rem]" aria-live={paused ? "polite" : "off"}>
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
                <blockquote className="max-w-[40ch] font-display text-[clamp(1.5rem,3vw,2.25rem)] leading-snug font-medium">
                  &ldquo;{t.quote}&rdquo;
                </blockquote>
                <figcaption className="mt-8 flex items-center gap-4">
                  {t.avatar && (
                    <img src={t.avatar} alt="" width={48} height={48} loading="lazy" className="size-12 rounded-full object-cover" />
                  )}
                  <div>
                    <p className="font-semibold">{t.author_name}</p>
                    <p className="text-sm text-muted">{[t.author_role, t.company].filter(Boolean).join(", ")}</p>
                  </div>
                </figcaption>
              </motion.figure>
            </AnimatePresence>
          </div>
          {count > 1 && (
            <div className="mt-8 flex gap-2">
              <button
                type="button"
                className="grid size-11 place-items-center rounded-full border border-line hover:border-primary"
                aria-label="Previous testimonial"
                onClick={() => setIndex((i) => (i - 1 + count) % count)}
              >
                <FaChevronLeft aria-hidden />
              </button>
              <button
                type="button"
                className="grid size-11 place-items-center rounded-full border border-line hover:border-primary"
                aria-label="Next testimonial"
                onClick={() => setIndex((i) => (i + 1) % count)}
              >
                <FaChevronRight aria-hidden />
              </button>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
