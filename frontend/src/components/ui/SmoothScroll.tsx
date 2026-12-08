import Lenis from "lenis";
import { useEffect } from "react";

import { usePrefersReducedMotion } from "../../hooks/usePrefersReducedMotion";

/** Lenis smooth scrolling; off when the visitor prefers reduced motion. */
export function SmoothScroll() {
  const reduced = usePrefersReducedMotion();
  useEffect(() => {
    if (reduced) return;
    const lenis = new Lenis({ lerp: 0.12 });
    let id = 0;
    const raf = (t: number) => {
      lenis.raf(t);
      id = requestAnimationFrame(raf);
    };
    id = requestAnimationFrame(raf);
    return () => {
      cancelAnimationFrame(id);
      lenis.destroy();
    };
  }, [reduced]);
  return null;
}
