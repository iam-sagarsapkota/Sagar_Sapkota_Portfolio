import { useMemo, useState } from "react";
import type { IconType } from "react-icons";

/** Searchable picker limited to the registry keys (the backend allow-list). */
export function IconPicker({
  id,
  value,
  onChange,
  icons,
}: {
  id: string;
  value: string;
  onChange: (slug: string) => void;
  icons: Record<string, { Icon: IconType; label: string }>;
}) {
  const [query, setQuery] = useState("");
  const list = useMemo(
    () =>
      Object.entries(icons).filter(([slug, { label }]) =>
        `${slug} ${label}`.toLowerCase().includes(query.toLowerCase()),
      ),
    [icons, query],
  );
  return (
    <div className="grid gap-2">
      <input
        id={id}
        className="field"
        placeholder="Search icons"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
      />
      <div
        role="radiogroup"
        aria-label="Icon"
        className="grid max-h-52 grid-cols-[repeat(auto-fill,minmax(5.5rem,1fr))] gap-2 overflow-y-auto p-1"
      >
        <button
          type="button"
          role="radio"
          aria-checked={value === ""}
          onClick={() => onChange("")}
          className={`rounded-lg border p-2 text-xs ${value === "" ? "border-accent" : "border-line"}`}
        >
          None
        </button>
        {list.map(([slug, { Icon, label }]) => (
          <button
            key={slug}
            type="button"
            role="radio"
            aria-checked={value === slug}
            onClick={() => onChange(slug)}
            className={`grid justify-items-center gap-1 rounded-lg border p-2 text-xs ${value === slug ? "border-accent bg-surface" : "border-line hover:border-primary"}`}
          >
            <Icon size={20} aria-hidden />
            <span className="truncate">{label}</span>
          </button>
        ))}
      </div>
    </div>
  );
}
