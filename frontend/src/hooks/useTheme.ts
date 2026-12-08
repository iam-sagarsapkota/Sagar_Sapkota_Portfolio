import { useCallback, useSyncExternalStore } from "react";

export type Theme = "dark" | "light";
const KEY = "theme"; // a UI preference only — never auth data
const listeners = new Set<() => void>();

function current(): Theme {
  return document.documentElement.dataset.theme === "light" ? "light" : "dark";
}

export function initTheme() {
  const saved = localStorage.getItem(KEY);
  document.documentElement.dataset.theme = saved === "light" ? "light" : "dark"; // dark-first
}

export function useTheme() {
  const theme = useSyncExternalStore(
    (cb) => {
      listeners.add(cb);
      return () => listeners.delete(cb);
    },
    current,
    () => "dark" as Theme,
  );
  const toggle = useCallback(() => {
    const next: Theme = current() === "dark" ? "light" : "dark";
    document.documentElement.dataset.theme = next;
    localStorage.setItem(KEY, next);
    listeners.forEach((l) => l());
  }, []);
  return { theme, toggle };
}
