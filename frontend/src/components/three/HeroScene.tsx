/**
 * Lazy-loaded hero: a slowly turning graph of connected nodes — the shape of
 * a full-stack system. Loaded only after first paint, never on reduced
 * motion or low-power devices (the static <HeroFallback> shows instead).
 */
import { AdaptiveDpr } from "@react-three/drei";
import { Canvas, useFrame } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import * as THREE from "three";

const NODE_COUNT = 70;
const LINK_DISTANCE = 1.35;

function readColor(name: string, fallback: string) {
  const v = getComputedStyle(document.documentElement).getPropertyValue(name).trim();
  return v || fallback;
}

function Graph() {
  const group = useRef<THREE.Group>(null);

  const { positions, linePositions, sizes } = useMemo(() => {
    const pts: THREE.Vector3[] = [];
    // Deterministic pseudo-random so the shape is stable across reloads.
    let seed = 7;
    const rand = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    for (let i = 0; i < NODE_COUNT; i++) {
      const r = 1.6 + rand() * 1.4;
      const theta = rand() * Math.PI * 2;
      const phi = Math.acos(2 * rand() - 1);
      pts.push(new THREE.Vector3(r * Math.sin(phi) * Math.cos(theta), r * Math.cos(phi) * 0.75, r * Math.sin(phi) * Math.sin(theta)));
    }
    const lines: number[] = [];
    for (let i = 0; i < pts.length; i++) {
      for (let j = i + 1; j < pts.length; j++) {
        if (pts[i]!.distanceTo(pts[j]!) < LINK_DISTANCE) {
          lines.push(...pts[i]!.toArray(), ...pts[j]!.toArray());
        }
      }
    }
    return {
      positions: new Float32Array(pts.flatMap((p) => p.toArray())),
      linePositions: new Float32Array(lines),
      sizes: pts.map((_, i) => (i % 9 === 0 ? 0.13 : 0.06)),
    };
  }, []);

  const primary = useMemo(() => new THREE.Color(readColor("--c-primary", "#8b9cff")), []);
  const accent = useMemo(() => new THREE.Color(readColor("--c-accent", "#ffb547")), []);

  useFrame((state, delta) => {
    if (!group.current) return;
    group.current.rotation.y += delta * 0.06;
    // gentle parallax toward the pointer
    group.current.rotation.x = THREE.MathUtils.lerp(group.current.rotation.x, state.pointer.y * 0.25, 0.04);
    group.current.position.x = THREE.MathUtils.lerp(group.current.position.x, state.pointer.x * 0.25, 0.04);
  });

  return (
    <group ref={group}>
      <lineSegments>
        <bufferGeometry>
          <bufferAttribute attach="attributes-position" args={[linePositions, 3]} />
        </bufferGeometry>
        <lineBasicMaterial color={primary} transparent opacity={0.3} toneMapped={false} />
      </lineSegments>
      {sizes.map((size, i) => (
        <mesh key={i} position={[positions[i * 3]!, positions[i * 3 + 1]!, positions[i * 3 + 2]!]}>
          <sphereGeometry args={[size, 12, 12]} />
          <meshBasicMaterial color={size > 0.1 ? accent : primary} toneMapped={false} />
        </mesh>
      ))}
    </group>
  );
}

export default function HeroScene() {
  return (
    <Canvas
      flat
      camera={{ position: [0, 0, 6.2], fov: 50 }}
      dpr={[1, 1.75]}
      gl={{ antialias: true, alpha: true, powerPreference: "low-power" }}
      aria-hidden="true"
    >
      <AdaptiveDpr pixelated={false} />
      <Graph />
    </Canvas>
  );
}
