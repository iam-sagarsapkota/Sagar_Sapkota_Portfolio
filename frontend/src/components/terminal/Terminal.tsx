import {
  type KeyboardEvent,
  useCallback,
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import { useNavigate } from "react-router";

import { usePrefersReducedMotion } from "../../hooks/usePrefersReducedMotion";
import { useTheme } from "../../hooks/useTheme";
import {
  commonPrefix,
  complete,
  isCommand,
  isCommandPrefix,
  type Line,
  neofetch,
  run,
  type Seg,
  type ShellData,
  suggest,
  type Tone,
} from "../../lib/shell";
import { HimalayaLogo } from "../ui/HimalayaLogo";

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
const MAX_ENTRIES = 120;

interface Entry {
  id: number;
  input?: string;
  lines: Line[];
  pending?: boolean;
}

const welcome = (d: ShellData): Line[] => [
  ...neofetch(d).lines,
  [
    { text: "try ", tone: "muted" },
    ...["help", "ctf", "nmap", "curl -I", "projects", "contact"].flatMap((c, i) => [
      ...(i ? [{ text: " · ", tone: "muted" as Tone }] : []),
      { text: c, run: c },
    ]),
  ],
];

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
    const external = /^https?:/.test(seg.href) && !seg.href.startsWith(window.location.origin);
    return (
      <a
        href={seg.href}
        className={`underline underline-offset-2 hover:text-primary ${cls}`}
        {...(external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
      >
        {seg.text}
      </a>
    );
  }
  return <span className={cls}>{seg.text}</span>;
}

function Row({
  segs,
  onRun,
  className = "",
}: {
  segs: Seg[];
  onRun: (c: string) => void;
  className?: string;
}) {
  return (
    <p className={`min-h-[1.5em] break-inside-avoid whitespace-pre-wrap break-words ${className}`}>
      {segs.map((seg, j) => (
        <Segment key={j} seg={seg} onRun={onRun} />
      ))}
    </p>
  );
}

/** An interactive shell over the portfolio data. Never takes focus on load. */
export function Terminal({ data }: { data: Omit<ShellData, "history" | "host"> }) {
  const host = window.location.hostname;
  const navigate = useNavigate();
  const reduced = usePrefersReducedMotion();
  const { theme, toggle } = useTheme();
  const inputId = useId();
  const nextId = useRef(1);
  const hints = useRef({ hint: 0 });
  const outRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const [value, setValue] = useState("");
  const [history, setHistory] = useState<string[]>([]);
  const [cursor, setCursor] = useState<number | null>(null);
  const [overflow, setOverflow] = useState(false);
  const [entries, setEntries] = useState<Entry[]>(() => [
    { id: 0, input: "neofetch", lines: welcome({ ...data, host, history: [] }) },
  ]);

  // Refresh the welcome screen once the data has loaded, until the visitor types.
  const touched = useRef(false);
  useEffect(() => {
    if (!touched.current)
      setEntries([{ id: 0, input: "neofetch", lines: welcome({ ...data, host, history: [] }) }]);
  }, [data, host]);

  // Keep the newest output in view by scrolling the pane, never the page.
  useEffect(() => {
    const el = outRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [entries]);

  // The coloured mirror can only line up while the input doesn't scroll.
  useLayoutEffect(() => {
    const el = inputRef.current;
    if (el) setOverflow(el.scrollWidth > el.clientWidth + 1);
  }, [value]);

  const ctx = { ...data, host, history };
  const ghost = cursor === null ? suggest(value, ctx) : "";

  const exec = useCallback(
    (raw: string) => {
      touched.current = true;
      const input = raw.trim();
      const nextHistory =
        input && input !== history.at(-1) ? [...history, input].slice(-50) : history;
      const result = run(input, { ...data, host, history: nextHistory }, hints.current);
      setHistory(nextHistory);
      setCursor(null);
      setValue("");
      const fx = result.effect;
      if (fx?.kind === "clear") {
        setEntries([]);
        return;
      }
      const id = nextId.current++;
      const add = (e: Entry) => setEntries((prev) => [...prev, e].slice(-MAX_ENTRIES));
      if (result.task) {
        add({ id, input, lines: result.lines, pending: true });
        result
          .task()
          .catch(() => [
            [
              {
                text: "error: the request failed. Check your connection and try again.",
                tone: "red" as Tone,
              },
            ],
          ])
          .then((more) =>
            setEntries((prev) =>
              prev.map((e) =>
                e.id === id ? { ...e, lines: [...e.lines, ...more], pending: false } : e,
              ),
            ),
          );
      } else {
        add({ id, input, lines: result.lines });
      }
      if (fx?.kind === "scroll") {
        document
          .getElementById(fx.id)
          ?.scrollIntoView({ behavior: reduced ? "auto" : "smooth", block: "start" });
      } else if (fx?.kind === "navigate") {
        navigate(fx.to);
      } else if (fx?.kind === "theme" && (fx.theme === "toggle" || fx.theme !== theme)) {
        toggle();
      }
    },
    [data, host, history, navigate, reduced, theme, toggle],
  );

  const onKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    const atEnd = e.currentTarget.selectionStart === value.length;
    if (e.key === "Enter") {
      e.preventDefault();
      exec(value);
    } else if ((e.key === "ArrowRight" || e.key === "End") && ghost && atEnd) {
      e.preventDefault();
      setValue(ghost);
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
      // Complete only when something is typed, so Tab still leaves the terminal.
      const options = complete(value, ctx);
      if (!options.length) return;
      e.preventDefault();
      if (options.length === 1) setValue(options[0]!);
      else {
        const prefix = commonPrefix(options);
        if (prefix.length > value.length) setValue(prefix);
        else
          setEntries((prev) => [
            ...prev,
            {
              id: nextId.current++,
              input: value,
              lines: [
                [{ text: options.map((o) => o.trim().split(" ").pop()).join("  "), tone: "muted" }],
              ],
            },
          ]);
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
        guest
        <span className="hidden sm:inline">@{host}</span>
      </span>
      <span className="text-muted">:</span>
      <span className="font-bold text-blue">~</span>
      <span className="text-muted">$ </span>
    </span>
  );

  // fish-style colouring: the command word is green when it exists, red when not.
  const word = value.match(/^\s*\S+/)?.[0] ?? "";
  const known = isCommand(word.trim());
  const typingFirstWord = !/\s/.test(value.trimStart());
  const wordTone = !word
    ? ""
    : known
      ? "text-green"
      : typingFirstWord && isCommandPrefix(word.trim())
        ? ""
        : "text-red";

  return (
    <div
      className="shell absolute inset-0 flex flex-col"
      onMouseUp={() => {
        if (!window.getSelection()?.toString()) inputRef.current?.focus({ preventScroll: true });
      }}
    >
      <div
        ref={outRef}
        data-lenis-prevent
        className="flex-1 overflow-y-auto overscroll-contain px-3 pt-2 sm:px-4"
      >
        <div role="log" aria-live="polite" aria-label="Terminal output">
          {entries.map((entry) => (
            <div key={entry.id} className="mb-1.5">
              {entry.input !== undefined && (
                <p className="flex">
                  {prompt}
                  <span className="whitespace-pre-wrap break-all">{entry.input}</span>
                </p>
              )}
              {entry.lines.map((l, i) =>
                Array.isArray(l) ? (
                  <Row key={i} segs={l} onRun={exec} />
                ) : "fetch" in l ? (
                  <div key={i} className="flex flex-wrap items-center gap-x-5 gap-y-3 py-1">
                    <HimalayaLogo className="w-28 shrink-0 sm:w-32" />
                    <div className="min-w-[15rem] flex-1">
                      {l.fetch.map((segs, k) => (
                        // A wrapped value lines up under itself, not under its key.
                        <Row key={k} segs={segs} onRun={exec} className="pl-[8ch] -indent-[8ch]" />
                      ))}
                    </div>
                  </div>
                ) : (
                  <div key={i} className="gap-x-8 md:columns-2">
                    {l.cols.map((segs, k) => (
                      <Row key={k} segs={segs} onRun={exec} />
                    ))}
                  </div>
                ),
              )}
              {entry.pending && <p className="animate-pulse text-muted">running…</p>}
            </div>
          ))}
        </div>
      </div>
      <div className="shell-prompt flex items-center gap-0 border-t border-line bg-bar/60 px-3 py-2 sm:px-4">
        {prompt}
        <label htmlFor={inputId} className="sr-only">
          Terminal command. Type help to see the commands.
        </label>
        <div className="relative min-w-0 flex-1">
          {!overflow && (
            <span
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 overflow-hidden whitespace-pre"
            >
              <span className={wordTone}>{word}</span>
              <span>{value.slice(word.length)}</span>
              <span className="text-muted opacity-60">{ghost.slice(value.length)}</span>
            </span>
          )}
          <input
            ref={inputRef}
            id={inputId}
            className={`shell-input w-full ${overflow ? "" : "text-transparent"}`}
            value={value}
            onChange={(e) => {
              setCursor(null);
              setValue(e.target.value);
            }}
            onKeyDown={onKeyDown}
            placeholder="type help · or click a command"
            autoComplete="off"
            autoCapitalize="off"
            autoCorrect="off"
            spellCheck={false}
            enterKeyHint="send"
            maxLength={200}
          />
        </div>
      </div>
    </div>
  );
}
