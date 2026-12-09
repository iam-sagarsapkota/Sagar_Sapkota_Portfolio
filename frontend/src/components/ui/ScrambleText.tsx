import { useEffect, useRef, useState } from "react";

import { usePrefersReducedMotion } from "../../hooks/usePrefersReducedMotion";

const GLYPHS = "abcdefghijklmnopqrstuvwxyz<>/{}[]=+*#";

/** Cycles through phrases, resolving each one out of scrambled glyphs. */
export function ScrambleText({
  phrases,
  interval = 3200,
}: {
  phrases: string[];
  interval?: number;
}) {
  const reduced = usePrefersReducedMotion();
  const [index, setIndex] = useState(0);
  const [text, setText] = useState(phrases[0] ?? "");
  const frame = useRef(0);

  useEffect(() => {
    if (phrases.length < 2) return;
    const id = window.setInterval(() => setIndex((i) => (i + 1) % phrases.length), interval);
    return () => window.clearInterval(id);
  }, [phrases.length, interval]);

  useEffect(() => {
    const target = phrases[index] ?? "";
    if (reduced) return; // rendered directly below, no animation
    let tick = 0;
    const total = 22;
    const step = () => {
      tick += 1;
      const revealed = Math.floor((tick / total) * target.length);
      setText(
        target
          .split("")
          .map((ch, i) =>
            i < revealed || ch === " " ? ch : GLYPHS[Math.floor(Math.random() * GLYPHS.length)],
          )
          .join(""),
      );
      if (tick < total) frame.current = requestAnimationFrame(step);
    };
    frame.current = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frame.current);
  }, [index, phrases, reduced]);

  return (
    <span aria-live="polite" aria-atomic="true">
      <span className="sr-only">{phrases[index]}</span>
      <span aria-hidden="true">{reduced ? phrases[index] : text}</span>
    </span>
  );
}
