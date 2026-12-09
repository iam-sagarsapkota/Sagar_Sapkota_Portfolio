import { useEffect, useState } from "react";

/** Id of the section crossing the middle of the viewport (for the workspace bar). */
export function useActiveSection(ids: string[]) {
  const [active, setActive] = useState("");
  const key = ids.join(",");
  useEffect(() => {
    const els = key
      .split(",")
      .map((id) => document.getElementById(id))
      .filter((el): el is HTMLElement => el !== null);
    if (!els.length) return;
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) if (e.isIntersecting) setActive(e.target.id);
      },
      { rootMargin: "-45% 0px -54% 0px" },
    );
    els.forEach((el) => io.observe(el));
    // Sections render after their data loads, so look again once it has.
    const retry = window.setTimeout(() => {
      key.split(",").forEach((id) => {
        const el = document.getElementById(id);
        if (el && !els.includes(el)) io.observe(el);
      });
    }, 1500);
    return () => {
      io.disconnect();
      window.clearTimeout(retry);
    };
  }, [key]);
  return active;
}
