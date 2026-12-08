import { useState } from "react";
import { FaBars, FaXmark } from "react-icons/fa6";
import { Link } from "react-router";

import { ThemeToggle } from "../ui/ThemeToggle";

const LINKS = [
  { href: "/#about", label: "About" },
  { href: "/#skills", label: "Skills" },
  { href: "/#experience", label: "Experience" },
  { href: "/#work", label: "Work" },
  { href: "/#contact", label: "Contact" },
];

export function Nav({ name }: { name: string }) {
  const [open, setOpen] = useState(false);
  const initials = name
    .split(" ")
    .map((w) => w[0])
    .join("")
    .slice(0, 2);

  return (
    <header className="fixed inset-x-0 top-3 z-50">
      <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-2 btn btn-primary">
        Skip to content
      </a>
      <nav aria-label="Main" className="container-page glass flex items-center justify-between rounded-full py-2 pr-2 pl-5">
        <Link to="/" className="font-display text-lg font-bold" aria-label={`${name}, home`}>
          {initials || "Home"}
        </Link>
        <ul className="hidden items-center gap-6 text-sm md:flex">
          {LINKS.map((l) => (
            <li key={l.href}>
              <a href={l.href} className="text-muted hover:text-ink">
                {l.label}
              </a>
            </li>
          ))}
        </ul>
        <div className="flex items-center gap-2">
          <ThemeToggle />
          <button
            type="button"
            className="grid size-10 place-items-center rounded-full border border-line md:hidden"
            aria-expanded={open}
            aria-controls="mobile-menu"
            aria-label={open ? "Close menu" : "Open menu"}
            onClick={() => setOpen((o) => !o)}
          >
            {open ? <FaXmark aria-hidden /> : <FaBars aria-hidden />}
          </button>
        </div>
      </nav>
      {open && (
        <ul id="mobile-menu" className="container-page glass mt-2 grid gap-1 rounded-2xl p-3 md:hidden">
          {LINKS.map((l) => (
            <li key={l.href}>
              <a href={l.href} onClick={() => setOpen(false)} className="block rounded-lg px-3 py-2 hover:bg-surface">
                {l.label}
              </a>
            </li>
          ))}
        </ul>
      )}
    </header>
  );
}
