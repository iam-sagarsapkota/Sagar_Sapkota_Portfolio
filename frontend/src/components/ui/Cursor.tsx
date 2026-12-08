import { motion, useMotionValue, useSpring } from "motion/react";
import { useEffect, useState } from "react";

import { usePrefersReducedMotion } from "../../hooks/usePrefersReducedMotion";

/** A ring that trails the pointer and grows over links. Desktop only. */
export function Cursor() {
  const reduced = usePrefersReducedMotion();
  const [finePointer] = useState(() => window.matchMedia("(pointer: fine)").matches);
  const enabled = finePointer && !reduced;
  const [hovering, setHovering] = useState(false);
  const x = useSpring(useMotionValue(-100), { stiffness: 500, damping: 40 });
  const y = useSpring(useMotionValue(-100), { stiffness: 500, damping: 40 });

  useEffect(() => {
    if (!enabled) return;
    document.documentElement.classList.add("has-custom-cursor");
    const move = (e: PointerEvent) => {
      x.set(e.clientX);
      y.set(e.clientY);
      const target = e.target as HTMLElement | null;
      setHovering(Boolean(target?.closest("a, button, [role='button'], input, textarea, select")));
    };
    window.addEventListener("pointermove", move);
    return () => {
      window.removeEventListener("pointermove", move);
      document.documentElement.classList.remove("has-custom-cursor");
    };
  }, [enabled, x, y]);

  if (!enabled) return null;
  return (
    <motion.div
      aria-hidden="true"
      className="pointer-events-none fixed top-0 left-0 z-[100] rounded-full border-2 border-accent mix-blend-difference"
      style={{ x, y, translateX: "-50%", translateY: "-50%" }}
      animate={{ width: hovering ? 44 : 18, height: hovering ? 44 : 18 }}
      transition={{ type: "spring", stiffness: 400, damping: 30 }}
    />
  );
}
