import { useEffect, useState } from "react";
import { FaLock, FaLockOpen } from "react-icons/fa6";
import { Link, useLocation } from "react-router";

import { useActiveSection } from "../../hooks/useActiveSection";
import { ThemeToggle } from "../ui/ThemeToggle";

// Workspaces, i3-style: number always shown, name from md up.
const WORKSPACES = [
  { id: "about", label: "about" },
  { id: "skills", label: "skills" },
  { id: "experience", label: "experience" },
  { id: "work", label: "work" },
  { id: "wip", label: "wip" },
  { id: "contact", label: "contact" },
];
const IDS = WORKSPACES.map((w) => w.id);

const clockFmt = new Intl.DateTimeFormat("en", {
  weekday: "short",
  day: "numeric",
  month: "short",
  hour: "2-digit",
  minute: "2-digit",
  hour12: false,
});

function Clock() {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const id = window.setInterval(() => setNow(new Date()), 20_000);
    return () => window.clearInterval(id);
  }, []);
  return (
    <time dateTime={now.toISOString()} className="hidden tabular-nums sm:inline">
      {clockFmt.format(now)}
    </time>
  );
}

/** Real connection state, like a VPN/TLS indicator in a bar. */
function TlsBadge() {
  const secure = window.location.protocol === "https:";
  return (
    <span
      className={`flex items-center gap-1.5 ${secure ? "text-green" : "text-orange"}`}
      title={secure ? "Encrypted connection (HTTPS/TLS)" : "Unencrypted connection (development)"}
    >
      {secure ? <FaLock aria-hidden /> : <FaLockOpen aria-hidden />}
      <span>{secure ? "tls" : "http"}</span>
      <span className="sr-only">
        {secure ? ": connection is encrypted" : ": connection is not encrypted"}
      </span>
    </span>
  );
}

/** The status bar: user@host, workspaces (section links), clock, theme. */
export function Nav({ name }: { name: string }) {
  const onHome = useLocation().pathname === "/";
  const active = useActiveSection(onHome ? IDS : []);
  const user = (name.split(" ")[0] || "guest").toLowerCase().replace(/[^a-z0-9_-]/g, "");
  const host = window.location.hostname;

  return (
    <header className="fixed inset-x-0 top-0 z-50 border-b border-line bg-bar font-mono text-xs">
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:absolute focus:left-2 focus:top-10 btn btn-primary"
      >
        Skip to content
      </a>
      <nav aria-label="Main" className="flex h-9 items-stretch justify-between gap-2 pr-1">
        <div className="flex min-w-0 items-stretch">
          <Link
            to="/"
            className="flex items-center bg-primary px-3 font-bold text-on-primary"
            title={`${name}, home`}
          >
            {user}
            <span className="hidden lg:inline">@{host}</span>
            <span className="sr-only"> (home)</span>
          </Link>
          <ul className="flex items-stretch">
            {WORKSPACES.map((w, i) => {
              const current = onHome && active === w.id;
              return (
                <li key={w.id} className="flex">
                  <a
                    href={`/#${w.id}`}
                    aria-current={current ? "location" : undefined}
                    className={`flex items-center gap-1.5 border-r border-line px-2.5 sm:px-3 ${
                      current ? "bg-win text-primary" : "text-muted hover:bg-win hover:text-ink"
                    }`}
                  >
                    <span aria-hidden="true">{i + 1}</span>
                    <span className="sr-only md:not-sr-only">{w.label}</span>
                  </a>
                </li>
              );
            })}
          </ul>
        </div>
        <div className="flex items-center gap-3 text-muted">
          <TlsBadge />
          <Clock />
          <ThemeToggle />
        </div>
      </nav>
    </header>
  );
}
