import { FaCode } from "react-icons/fa6";

import { useSkillIcon } from "../../hooks/useSkillIcon";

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
