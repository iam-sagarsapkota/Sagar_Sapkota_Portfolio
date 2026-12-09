import { FaMoon, FaSun } from "react-icons/fa6";

import { useTheme } from "../../hooks/useTheme";

export function ThemeToggle() {
  const { theme, toggle } = useTheme();
  const next = theme === "dark" ? "light" : "dark";
  return (
    <button
      type="button"
      onClick={toggle}
      className="grid size-8 place-items-center rounded-sm text-muted hover:bg-win hover:text-primary"
      aria-label={`Switch to ${next} theme`}
    >
      {theme === "dark" ? <FaSun aria-hidden /> : <FaMoon aria-hidden />}
    </button>
  );
}
