import { type ReactNode, useRef } from "react";

import { useInView } from "../../hooks/useInView";

/**
 * A tiled window: title bar + body. Like a tiling WM, the window under the
 * middle of the viewport is the "focused" one and gets the highlighted
 * border and title bar. That is the page's only ambient motion.
 */
export function Window({
  id,
  title,
  labelledBy,
  children,
  className = "",
  bodyClassName = "win-body",
  focusable = true,
}: {
  id?: string;
  title: string;
  labelledBy?: string;
  children: ReactNode;
  className?: string;
  bodyClassName?: string;
  /** false for side panes that should never take focus. */
  focusable?: boolean;
}) {
  const ref = useRef<HTMLElement>(null);
  const focused = useInView(ref, { rootMargin: "-45% 0px -45% 0px" });
  return (
    <section
      ref={ref}
      id={id}
      aria-labelledby={labelledBy}
      data-focused={focusable && focused}
      className={`win ${className}`}
    >
      <div className="win-bar" aria-hidden="true">
        <span className="truncate">{title}</span>
      </div>
      <div className={bodyClassName}>{children}</div>
    </section>
  );
}
