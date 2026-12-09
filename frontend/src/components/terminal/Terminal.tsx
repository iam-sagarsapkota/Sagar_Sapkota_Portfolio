import { type KeyboardEvent, useCallback, useEffect, useId, useRef, useState } from "react";
import { useNavigate } from "react-router";

import { usePrefersReducedMotion } from "../../hooks/usePrefersReducedMotion";
import { useTheme } from "../../hooks/useTheme";
import { commonPrefix, complete, type Line, neofetch, run, type Seg, type ShellData, type Tone, userName } from "../../lib/shell";

const TONE: Record<Tone, string> = {
  muted: "text-muted",
  primary: "text-primary",
  accent: "text-accent",
  green: "text-green",
  red: "text-red",
  orange: "text-orange",
  blue: "text-blue",
  purple: "text-purple",
};
const MAX_ENTRIES = 150;

const welcome = (d: ShellData): Line[] => [
  ...neofetch(d).lines,
  [],
  [
    { text: "Try: ", tone: "muted" },
    ...["help", "about", "skills", "projects", "contact"].flatMap((c, i) => [
      ...(i ? [{ text: " · ", tone: "muted" as Tone }] : []),
      { text: c, run: c },
    ]),
  ],
];

interface Entry {
  id: number;
  input?: string;
  lines: Line[];
}

function Segment({ seg, onRun }: { seg: Seg; onRun: (c: string) => void }) {
  const cls = `${seg.tone ? TONE[seg.tone] : ""} ${seg.bold ? "font-bold" : ""}`;
  if (seg.run) {
    const lead = seg.text.match(/^\s*/)?.[0] ?? "";
    return (
      <>
        {lead}
        <button type="button" className={`shell-cmd ${cls}`} onClick={() => onRun(seg.run!)}>
          {seg.text.slice(lead.length)}
        </button>
      </>
    );
  }
  if (seg.href) {
    const external = !seg.href.startsWith("mailto:") && !seg.href.startsWith(window.location.origin) && !seg.href.startsWith("/");
    return (
      <a href={seg.href} className={`underline underline-offset-2 hover:text-primary ${cls}`} {...(external ? { target: "_blank", rel: "noopener noreferrer" } : {})}>
        {seg.text}
      </a>
    );
  }
  return <span className={cls}>{seg.text}</span>;
}

/** An interactive shell over the portfolio data. Never steals focus on load. */
export function Terminal({ data }: { data: Omit<ShellData, "history" | "host"> }) {
  const host = window.location.hostname;
  const user = userName(data.profile);
  const navigate = useNavigate();
  const reduced = usePrefersReducedMotion();
  const { theme, toggle } = useTheme();
  const inputId = useId();
  const nextId = useRef(1);
  const outRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const [value, setValue] = useState("");
  const [history, setHistory] = useState<string[]>([]);
  const [cursor, setCursor] = useState<number | null>(null);
  const [entries, setEntries] = useState<Entry[]>(() => [
    { id: 0, input: "neofetch", lines: welcome({ ...data, host, history: [] }) },
  ]);

  // Refresh the welcome screen once the data has loaded, until the visitor types.
  const touched = useRef(false);
  useEffect(() => {
    if (!touched.current) setEntries([{ id: 0, input: "neofetch", lines: welcome({ ...data, host, history: [] }) }]);
  }, [data, host]);

  // Keep the newest output in view by scrolling the pane, never the page.
  useEffect(() => {
    const el = outRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [entries]);

  const exec = useCallback(
    (raw: string) => {
      touched.current = true;
      const input = raw.trim();
      const nextHistory = input ? [...history, input].slice(-50) : history;
      const result = run(input, { ...data, host, history: nextHistory });
      setHistory(nextHistory);
      setCursor(null);
      setValue("");
      const fx = result.effect;
      if (fx?.kind === "clear") {
        setEntries([]);
        return;
      }
      setEntries((prev) => [...prev, { id: nextId.current++, input, lines: result.lines }].slice(-MAX_ENTRIES));
      if (fx?.kind === "scroll") {
        document.getElementById(fx.id)?.scrollIntoView({ behavior: reduced ? "auto" : "smooth", block: "start" });
      } else if (fx?.kind === "navigate") {
        navigate(fx.to);
      } else if (fx?.kind === "theme") {
        if (fx.theme === "toggle" || fx.theme !== theme) toggle();
      }
    },
    [data, host, history, navigate, reduced, theme, toggle],
  );

  const onKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter") {
      e.preventDefault();
      exec(value);
    } else if (e.key === "ArrowUp" || e.key === "ArrowDown") {
      if (!history.length) return;
      e.preventDefault();
      const up = e.key === "ArrowUp";
      const i = cursor === null ? (up ? history.length - 1 : null) : cursor + (up ? -1 : 1);
      if (i === null || i >= history.length) {
        setCursor(null);
        setValue("");
      } else {
        const clamped = Math.max(0, i);
        setCursor(clamped);
        setValue(history[clamped] ?? "");
      }
    } else if (e.key === "Tab" && !e.shiftKey && value.trim()) {
      // Complete only when there is something to complete, so Tab still
      // moves focus out of the terminal for keyboard users.
      const options = complete(value, { ...data, host, history });
      if (!options.length) return;
      e.preventDefault();
      if (options.length === 1) {
        setValue(options[0]!);
      } else {
        const prefix = commonPrefix(options);
        if (prefix.length > value.length) setValue(prefix);
        else setEntries((prev) => [...prev, { id: nextId.current++, input: value, lines: [[{ text: options.map((o) => o.trim().split(" ").pop()).join("   "), tone: "muted" }]] }]);
      }
    } else if (e.key === "l" && e.ctrlKey) {
      e.preventDefault();
      setEntries([]);
    } else if (e.key === "c" && e.ctrlKey && !window.getSelection()?.toString()) {
      e.preventDefault();
      setEntries((prev) => [...prev, { id: nextId.current++, input: `${value}^C`, lines: [] }]);
      setValue("");
    }
  };

  const prompt = (
    <span aria-hidden="true" className="shrink-0 whitespace-pre select-none">
      <span className="font-bold text-green">
        {user}
        <span className="hidden sm:inline">@{host}</span>
      </span>
      <span className="text-muted">:</span>
      <span className="font-bold text-blue">~</span>
      <span className="text-muted">$ </span>
    </span>
  );

  return (
    <div
      className="shell absolute inset-0 flex flex-col"
      onMouseUp={() => {
        // Click anywhere to type, unless the visitor is selecting text.
        if (!window.getSelection()?.toString()) inputRef.current?.focus({ preventScroll: true });
      }}
    >
      <div ref={outRef} data-lenis-prevent className="flex-1 overflow-y-auto overscroll-contain px-4 pt-3">
        <div role="log" aria-live="polite" aria-label="Terminal output">
          {entries.map((entry) => (
            <div key={entry.id} className="mb-2">
              {entry.input !== undefined && (
                <p className="flex">
                  {prompt}
                  <span className="whitespace-pre-wrap break-all">{entry.input}</span>
                </p>
              )}
              {entry.lines.map((l, i) => (
                <p key={i} className="min-h-[1.55em] whitespace-pre-wrap break-words">
                  {l.map((seg, j) => (
                    <Segment key={j} seg={seg} onRun={exec} />
                  ))}
                </p>
              ))}
            </div>
          ))}
        </div>
      </div>
      <div className="flex items-center border-t border-line px-4 py-2.5">
        {prompt}
        <label htmlFor={inputId} className="sr-only">
          Terminal command. Type help to see the commands.
        </label>
        <input
          ref={inputRef}
          id={inputId}
          className="shell-input"
          value={value}
          onChange={(e) => setValue(e.target.value)}
          onKeyDown={onKeyDown}
          placeholder="type help, or click a command"
          autoComplete="off"
          autoCapitalize="off"
          autoCorrect="off"
          spellCheck={false}
          enterKeyHint="send"
          maxLength={200}
        />
      </div>
    </div>
  );
}
