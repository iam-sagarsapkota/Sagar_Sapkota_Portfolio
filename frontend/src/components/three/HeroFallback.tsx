/** Static stand-in for the 3D graph: shown first, and permanently on
 *  reduced-motion or low-power devices. Pure SVG, no JS cost. */
const NODES: [number, number, boolean][] = [
  [60, 70, true], [150, 40, false], [230, 95, false], [300, 55, true], [110, 150, false],
  [200, 175, true], [290, 160, false], [70, 240, false], [170, 260, false], [260, 245, true],
  [330, 225, false], [130, 320, true], [230, 330, false], [310, 310, false],
];
const LINKS: [number, number][] = [
  [0, 1], [1, 2], [2, 3], [0, 4], [4, 5], [2, 5], [5, 6], [3, 6], [4, 7], [7, 8], [5, 8],
  [8, 9], [6, 9], [9, 10], [8, 11], [11, 12], [9, 12], [12, 13], [10, 13],
];

export function HeroFallback() {
  return (
    <svg viewBox="0 0 380 380" className="h-full w-full" aria-hidden="true">
      {LINKS.map(([a, b], i) => (
        <line
          key={i}
          x1={NODES[a]![0]} y1={NODES[a]![1]} x2={NODES[b]![0]} y2={NODES[b]![1]}
          stroke="var(--c-primary)" strokeOpacity="0.35" strokeWidth="1.2"
        />
      ))}
      {NODES.map(([x, y, hub], i) => (
        <circle key={i} cx={x} cy={y} r={hub ? 7 : 3.5} fill={hub ? "var(--c-accent)" : "var(--c-primary)"} />
      ))}
    </svg>
  );
}
