import { useId } from "react";

/**
 * The site's neofetch logo: the Himalaya at sunrise, a nod to home (Nepal).
 * Its colours come from the theme (except the snow), so it follows dark and light mode.
 */
// Snow stays snow-white in both themes.
const SNOW = "#f6efdc";

export function HimalayaLogo({ className = "" }: { className?: string }) {
  const id = useId();
  const sun = `${id}-sun`;
  const rock = `${id}-rock`;
  return (
    <svg
      viewBox="0 0 120 84"
      className={className}
      role="img"
      aria-label="Himalayan peaks at sunrise"
    >
      <defs>
        <linearGradient id={sun} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" className="[stop-color:var(--color-primary)]" />
          <stop offset="1" className="[stop-color:var(--color-orange)]" />
        </linearGradient>
        <linearGradient id={rock} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" className="[stop-color:var(--color-blue)]" />
          <stop offset="1" className="[stop-color:var(--color-blue)] [stop-opacity:0.35]" />
        </linearGradient>
      </defs>

      {/* sun with a soft halo */}
      <circle cx="88" cy="24" r="19" fill={`url(#${sun})`} opacity="0.18" />
      <circle cx="88" cy="24" r="12" fill={`url(#${sun})`} />

      {/* far range */}
      <path
        d="M0 84 L16 50 L26 60 L42 36 L56 54 L74 38 L92 58 L104 48 L120 62 V84 Z"
        className="fill-blue"
        opacity="0.3"
      />

      {/* the big peak and its neighbour */}
      <path d="M4 84 L44 16 L62 42 L72 30 L104 84 Z" fill={`url(#${rock})`} />
      {/* snow caps */}
      <path d="M44 16 L56 33 L51.5 30.5 L47.5 34.5 L43.5 29.5 L39.5 33 L35.8 31.5 Z" fill={SNOW} />
      <path d="M72 30 L78.6 41 L74.5 39 L71 42 L67.5 38.5 L65 39.8 Z" fill={SNOW} />

      {/* foothills */}
      <path
        d="M0 84 Q22 66 46 74 T92 70 Q108 67 120 72 V84 Z"
        className="fill-green"
        opacity="0.9"
      />
    </svg>
  );
}
