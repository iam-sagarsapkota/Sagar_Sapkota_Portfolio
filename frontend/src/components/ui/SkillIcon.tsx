import { useEffect, useState } from "react";
import { FaCode } from "react-icons/fa6";

import type { SkillIcon as SkillIconDef } from "../../lib/skillIcons";

/**
 * The brand-icon registry (~90 SVGs) is loaded on demand so it stays out of
 * the critical bundle; a generic code icon shows until it arrives.
 */
let registry: Promise<typeof import("../../lib/skillIcons")> | null = null;
const loadRegistry = () => (registry ??= import("../../lib/skillIcons"));

function useSkillIcon(slug: string): SkillIconDef | null {
  const [icon, setIcon] = useState<SkillIconDef | null>(null);
  useEffect(() => {
    let alive = true;
    loadRegistry().then((m) => alive && setIcon(m.getSkillIcon(slug)));
    return () => {
      alive = false;
    };
  }, [slug]);
  return icon;
}

export function SkillIcon({
  slug,
  name,
  size = 28,
}: {
  slug: string;
  name: string;
  size?: number;
}) {
  const icon = useSkillIcon(slug);
  const Icon = icon?.Icon ?? FaCode;
  return (
    <span
      className="group/icon inline-flex text-muted transition-colors"
      style={{ ["--brand" as string]: icon?.color ?? "currentColor" }}
      title={name}
    >
      <Icon
        aria-label={name}
        role="img"
        size={size}
        className="transition-colors duration-200 group-hover/icon:text-[var(--brand)]"
      />
    </span>
  );
}
