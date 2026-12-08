import { FaMoon, FaSun } from "react-icons/fa6";

import { useTheme } from "../../hooks/useTheme";

export function ThemeToggle() {
  const { theme, toggle } = useTheme();
  const next = theme === "dark" ? "light" : "dark";
  return (
    <button
      type="button"
      onClick={toggle}
      className="grid size-10 place-items-center rounded-full border border-line hover:border-primary"
      aria-label={`Switch to ${next} theme`}
    >
      {theme === "dark" ? <FaSun aria-hidden /> : <FaMoon aria-hidden />}
    </button>
  );
}
