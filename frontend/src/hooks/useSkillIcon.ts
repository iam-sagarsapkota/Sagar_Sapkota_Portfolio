import { useEffect, useState } from "react";

import type { SkillIcon as SkillIconDef } from "../lib/skillIcons";

/**
 * The brand-icon registry (~90 SVGs) is loaded on demand so it stays out of
 * the critical bundle; a generic code icon shows until it arrives.
 */
let registry: Promise<typeof import("../lib/skillIcons")> | null = null;
const loadRegistry = () => (registry ??= import("../lib/skillIcons"));

export function useSkillIcon(slug: string): SkillIconDef | null {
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
