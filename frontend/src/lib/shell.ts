/**
 * psh, the portfolio shell: a tiny command interpreter over the public site
 * data. Command logic is pure (input → lines + an optional effect or async
 * task) and never touches the DOM. Output is plain text rendered by React;
 * links are limited to https:, mailto: and same-site media.
 *
 * The network commands (curl, nmap, ping) only ever request this site's own
 * origin, so the shell cannot be used to probe anyone else.
 */
import type { Experience, Profile, ProjectSummary, SkillCategory, SocialLink } from "../api/types";
import { dateRange } from "./format";
import { safeMediaUrl } from "./safeUrl";

export type Tone = "muted" | "primary" | "accent" | "green" | "red" | "orange" | "blue" | "purple";
export interface Seg {
  text: string;
  tone?: Tone;
  bold?: boolean;
  href?: string;
  /** A command to run when the segment is clicked. */
  run?: string;
}
/** A text line, or a block of lines laid out in two columns on wide screens. */
export type Line = Seg[] | { cols: Seg[][] };
export type Effect =
  | { kind: "clear" }
  | { kind: "scroll"; id: string }
  | { kind: "navigate"; to: string }
  | { kind: "theme"; theme: "dark" | "light" | "toggle" };
export interface Result {
  lines: Line[];
  effect?: Effect;
  /** Slow work (network, hashing). Its lines replace a "running…" line. */
  task?: () => Promise<Line[]>;
}

export interface ShellData {
  profile: Profile;
  socials: SocialLink[];
  skills: SkillCategory[];
  experience: Experience[];
  projects: ProjectSummary[];
  host: string;
  history: string[];
}

type Group = "portfolio" | "security" | "system";
const COMMANDS: [name: string, args: string, help: string, group: Group][] = [
  ["about", "", "who I am", "portfolio"],
  ["skills", "[cat]", "tools + proficiency", "portfolio"],
  ["experience", "", "work history", "portfolio"],
  ["projects", "", "things I've built", "portfolio"],
  ["open", "<project>", "open a project", "portfolio"],
  ["contact", "", "reach me", "portfolio"],
  ["resume", "", "download my CV", "portfolio"],
  ["curl", "-I", "audit security headers", "security"],
  ["nmap", "", "scan this host", "security"],
  ["ping", "", "real round-trip time", "security"],
  ["ctf", "", "capture the flag", "security"],
  ["sha256sum", "<text>", "hash some text", "security"],
  ["base64", "[-d] <text>", "encode / decode", "security"],
  ["rot13", "<text>", "Caesar shift by 13", "security"],
  ["neofetch", "", "system info", "system"],
  ["ls", "[-a] [dir]", "list files", "system"],
  ["cat", "<file>", "print a file", "system"],
  ["cd", "<section>", "jump on the page", "system"],
  ["theme", "[dark|light]", "switch colours", "system"],
  ["history", "", "your commands", "system"],
  ["clear", "", "clear (Ctrl+L)", "system"],
];
const EXTRA = [
  "help",
  "whoami",
  "pwd",
  "date",
  "echo",
  "uname",
  "sudo",
  "exit",
  "git",
  "socials",
  "cv",
  "hint",
  "submit",
  "ssh",
  "headers",
  "whois",
  "id",
];
export const COMMAND_NAMES = [...new Set([...COMMANDS.map((c) => c[0]), ...EXTRA])].sort();
const ALIASES = new Set([
  "?",
  "man",
  "fastfetch",
  "ll",
  "dir",
  "less",
  "more",
  "cls",
  "logout",
  "vim",
  "vi",
  "nano",
  "emacs",
  "rm",
  "passwd",
  "hydra",
  "john",
  "sqlmap",
  "msfconsole",
  "hashcat",
  "audit",
]);
export const isCommand = (name: string) => COMMAND_NAMES.includes(name) || ALIASES.has(name);
/** True while a half-typed word could still become a command. */
export const isCommandPrefix = (word: string) =>
  [...COMMAND_NAMES, ...ALIASES].some((c) => c.startsWith(word));

const SECTIONS: Record<string, string> = {
  "~": "top",
  about: "about",
  skills: "skills",
  experience: "experience",
  projects: "work",
  work: "work",
  contact: "contact",
};
const DIRS = ["skills/", "experience/", "projects/"];

// ── tiny helpers ─────────────────────────────────────────────────
const t = (text: string, tone?: Tone, extra: Partial<Seg> = {}): Seg => ({ text, tone, ...extra });
const cmd = (c: string, label = c): Seg => ({ text: label, run: c });
const line = (...segs: (Seg | string)[]): Seg[] =>
  segs.map((s) => (typeof s === "string" ? { text: s } : s));
const blank: Seg[] = [];
const err = (text: string, ...more: Seg[]): Result => ({ lines: [line(t(text, "red"), ...more)] });
const slug = (s: string) => s.toLowerCase().trim().replace(/\s+/g, "-");

export function safeLink(url: string): string | undefined {
  if (url.startsWith("mailto:")) return url;
  try {
    return new URL(url).protocol === "https:" ? url : undefined;
  } catch {
    return undefined;
  }
}

export function userName(profile: Profile) {
  return (
    (profile.full_name.split(" ")[0] || "guest").toLowerCase().replace(/[^a-z0-9_-]/g, "") ||
    "guest"
  );
}

export function rot13(s: string) {
  return s.replace(/[a-z]/gi, (c) => {
    const base = c <= "Z" ? 65 : 97;
    return String.fromCharCode(((c.charCodeAt(0) - base + 13) % 26) + base);
  });
}
export function b64encode(s: string) {
  return btoa(String.fromCharCode(...new TextEncoder().encode(s)));
}
export function b64decode(s: string) {
  const bin = atob(s.trim());
  return new TextDecoder("utf-8", { fatal: true }).decode(
    Uint8Array.from(bin, (c) => c.charCodeAt(0)),
  );
}

// The CTF flag lives in client code on purpose: the lesson is in the flag.
const FLAG = "flag{n3v3r_trust_th3_cl13nt}";
const FLAG_FILE = b64encode(rot13(FLAG));

function meter(value: number, cells = 10): Seg[] {
  const v = Math.max(0, Math.min(100, value));
  const filled = Math.round((v / 100) * cells);
  return [
    t("["),
    t("|".repeat(filled), "green"),
    t(" ".repeat(cells - filled)),
    t("] "),
    t(`${v}%`.padStart(4), "muted"),
  ];
}

const files = (d: ShellData, all = false) => [
  ...(all ? [".flag"] : []),
  "about.md",
  "contact.txt",
  "security.txt",
  ...(d.profile.resume_pdf ? ["resume.pdf"] : []),
  ...DIRS,
];

// ── portfolio ────────────────────────────────────────────────────

function help(): Result {
  const col = (g: Group) => [
    line(t(g, "primary", { bold: true })),
    ...COMMANDS.filter((c) => c[3] === g).map(([n, a, h]) =>
      line(cmd(n), t(` ${a}`.padEnd(20 - n.length), "muted"), t(h, "muted")),
    ),
  ];
  return {
    lines: [
      { cols: [...col("portfolio"), blank, ...col("system"), blank, ...col("security")] },
      line(t("Tab completes · → accepts suggestion · ↑↓ history · Ctrl+L clears", "muted")),
    ],
  };
}

export function neofetch(d: ShellData): Result {
  const p = d.profile;
  const user = userName(p);
  const skillCount = d.skills.reduce((n, c) => n + c.skills.length, 0);
  const art = [
    "    .--.    ",
    "   |o_o |   ",
    "   |:_/ |   ",
    "  //   \\ \\  ",
    " (|     | ) ",
    "/'\\_   _/`\\ ",
    "\\___)=(___/ ",
  ];
  const kv = (k: string, v: Seg | string) => line(t(k.padEnd(8), "accent"), v);
  const info: Seg[][] = [
    line(t(`${user}@${d.host}`, "primary", { bold: true })),
    ...(p.headline ? [kv("role", p.headline)] : []),
    ...(p.location ? [kv("loc", p.location)] : []),
    ...(p.years_of_experience > 0 ? [kv("uptime", `${p.years_of_experience}+ years`)] : []),
    kv("status", p.available_for_work ? t("open to work", "green") : t("not taking work", "muted")),
    kv("pkgs", `${skillCount} skills · ${d.projects.length} projects`),
    kv("shell", "psh 2.0"),
    (["red", "orange", "primary", "green", "accent", "blue", "purple"] as Tone[]).map((tone) =>
      t("██", tone),
    ),
  ];
  const rows = Math.max(art.length, info.length);
  const lines: Seg[][] = [];
  for (let i = 0; i < rows; i++)
    lines.push([t(art[i] ?? " ".repeat(12), "primary"), t(" "), ...(info[i] ?? [])]);
  return { lines };
}

function about(d: ShellData): Result {
  const p = d.profile;
  return {
    lines: [
      line(
        t(`# ${p.full_name}`, "primary", { bold: true }),
        ...(p.headline ? [t(`  ${p.headline}`, "accent")] : []),
      ),
      line(p.short_bio || t("No bio yet.", "muted")),
      line(
        t("more: ", "muted"),
        cmd("skills"),
        t(" · ", "muted"),
        cmd("experience"),
        t(" · ", "muted"),
        cmd("projects"),
      ),
    ],
  };
}

function skills(d: ShellData, arg: string): Result {
  const cats = d.skills.filter((c) => c.skills.length);
  if (!cats.length) return { lines: [line(t("No skills listed yet.", "muted"))] };
  const pick = arg ? cats.filter((c) => slug(c.name) === slug(arg)) : cats;
  if (!pick.length) {
    return err(
      `skills: no category '${arg}'. Try: `,
      ...cats.flatMap((c, i) => [
        ...(i ? [t(", ")] : []),
        cmd(`skills ${slug(c.name)}`, slug(c.name)),
      ]),
    );
  }
  const width = Math.max(...pick.flatMap((c) => c.skills.map((s) => s.name.length))) + 1;
  const block = (c: SkillCategory) => [
    line(t(`${slug(c.name)}/`, "accent", { bold: true })),
    ...c.skills.map((s) => [t(" " + s.name.padEnd(width)), ...meter(s.proficiency, 8)]),
  ];
  return { lines: [{ cols: pick.flatMap((c, i) => [...(i ? [blank] : []), ...block(c)]) }] };
}

function experience(d: ShellData): Result {
  if (!d.experience.length) return { lines: [line(t("No experience listed yet.", "muted"))] };
  const out: Seg[][] = [];
  d.experience.forEach((j, i) => {
    const head = i === 0 && !j.end_date;
    out.push(
      line(
        t("* ", head ? "primary" : "accent"),
        t(dateRange(j.start_date, j.end_date), "orange"),
        ...(head ? [t(" (HEAD)", "green")] : []),
        t(` ${j.role}`, undefined, { bold: true }),
        t(` @ ${j.company}`, "muted"),
      ),
    );
    for (const a of j.achievements.slice(0, 2))
      out.push(line(t("|   ", "muted"), t("+ ", "green"), a));
  });
  return { lines: out };
}

function projects(d: ShellData): Result {
  if (!d.projects.length) return { lines: [line(t("No projects published yet.", "muted"))] };
  const width = Math.max(...d.projects.map((p) => p.slug.length)) + 2;
  return {
    lines: [
      ...d.projects.map((p) =>
        line(
          cmd(`open ${p.slug}`, p.slug),
          t(" ".repeat(width - p.slug.length)),
          p.title,
          ...(p.status === "in_progress" ? [t(" [wip]", "orange")] : []),
        ),
      ),
      line(t("click a name, or: ", "muted"), t("open <project>", "accent")),
    ],
  };
}

function project(d: ShellData, slugArg: string): Result | null {
  const p = d.projects.find((x) => x.slug === slugArg.replace(/\/$/, ""));
  if (!p) return null;
  const live = safeLink(p.live_url);
  const repo = safeLink(p.repo_url);
  return {
    lines: [
      line(
        t(p.title, "primary", { bold: true }),
        ...(p.summary ? [t(`  ${p.summary}`, "muted")] : []),
      ),
      ...(p.tech_stack.length
        ? [line(t("stack ", "accent"), p.tech_stack.map((s) => s.name).join(", "))]
        : []),
      ...(live ? [line(t("live  ", "accent"), t(live, "blue", { href: live }))] : []),
      ...(repo ? [line(t("repo  ", "accent"), t(repo, "blue", { href: repo }))] : []),
      line(t("page  ", "accent"), cmd(`open ${p.slug}`, `/projects/${p.slug}`)),
    ],
  };
}

function contact(d: ShellData): Result {
  const p = d.profile;
  const out: Seg[][] = [];
  if (p.public_email)
    out.push(
      line(
        t("email   ", "accent"),
        t(p.public_email, "blue", { href: `mailto:${p.public_email}` }),
      ),
    );
  for (const s of d.socials) {
    const href = safeLink(s.url);
    if (href)
      out.push(
        line(
          t(s.platform.toLowerCase().padEnd(8), "accent"),
          t(href.replace(/^mailto:/, ""), "blue", { href }),
        ),
      );
  }
  out.push(line(t("or use the form: ", "muted"), cmd("cd contact")));
  return { lines: out };
}

function resume(d: ShellData): Result {
  const href = safeMediaUrl(d.profile.resume_pdf);
  if (!href) return { lines: [line(t("No CV uploaded yet. Try ", "muted"), cmd("contact"))] };
  return { lines: [line(t("resume.pdf  ", "accent"), t("download", "blue", { href }))] };
}

// ── security ─────────────────────────────────────────────────────

const SEC_HEADERS: [header: string, why: string][] = [
  ["content-security-policy", "blocks injected scripts (XSS)"],
  ["strict-transport-security", "forces HTTPS"],
  ["x-content-type-options", "no MIME sniffing"],
  ["x-frame-options", "no clickjacking"],
  ["referrer-policy", "limits leaked URLs"],
  ["permissions-policy", "camera/mic/geo off"],
  ["cross-origin-opener-policy", "isolates the window"],
];

const ms = (n: number) => `${n.toFixed(1)} ms`;
async function timedFetch(path: string, init?: RequestInit) {
  const start = performance.now();
  const res = await fetch(path, { cache: "no-store", credentials: "omit", ...init });
  return { res, time: performance.now() - start };
}

function curl(arg: string): Result {
  if (!/^-I\b|^--head\b/.test(arg) && arg !== "") {
    return err("curl: only `curl -I` (headers of this site) is allowed here.");
  }
  return {
    lines: [],
    task: async () => {
      const { res } = await timedFetch("/", { method: "HEAD" });
      const out: Seg[][] = [
        line(
          t(`HTTP ${res.status} ${res.statusText || "OK"}`, res.ok ? "green" : "red", {
            bold: true,
          }),
        ),
      ];
      let score = 0;
      for (const [h, why] of SEC_HEADERS) {
        const v = res.headers.get(h);
        if (v) score++;
        out.push(
          line(
            t(v ? "✓ " : "✗ ", v ? "green" : "red"),
            t(h.padEnd(27), v ? undefined : "muted"),
            t(v ? (v.length > 40 ? `${v.slice(0, 39)}…` : v) : why, v ? "muted" : "orange"),
          ),
        );
      }
      const grade =
        score >= 7 ? "A+" : score >= 6 ? "A" : score >= 4 ? "B" : score >= 2 ? "D" : "F";
      out.push(
        line(
          t("score ", "accent"),
          t(`${score}/${SEC_HEADERS.length}  grade ${grade}`, score >= 6 ? "green" : "orange", {
            bold: true,
          }),
        ),
      );
      if (score < 6 && location.hostname === "localhost")
        out.push(line(t("(dev server: the production nginx adds these headers)", "muted")));
      return out;
    },
  };
}

function nmap(d: ShellData, arg: string): Result {
  if (
    arg &&
    !["localhost", "127.0.0.1", d.host, "-sV", "-A"].some((a) => arg.split(/\s+/).includes(a))
  ) {
    return err(`nmap: I only scan ${d.host}. Scanning hosts without permission is illegal.`);
  }
  return {
    lines: [
      line(
        t(
          `Starting Nmap 7.95 at ${new Date().toISOString().slice(0, 16).replace("T", " ")}`,
          "muted",
        ),
      ),
    ],
    task: async () => {
      const { res, time } = await timedFetch("/health/");
      const https = location.protocol === "https:";
      return [
        line(`Nmap scan report for ${d.host}`),
        line(`Host is ${res.ok ? "up" : "degraded"} (${ms(time)} latency).`),
        line(t("Not shown: 998 filtered tcp ports (no-response)", "muted")),
        line(t("PORT     STATE     SERVICE  INFO", "accent", { bold: true })),
        line("80/tcp   ", t("open      ", "green"), "http     ", t("301 → https", "muted")),
        line(
          "443/tcp  ",
          t("open      ", "green"),
          "https    ",
          t(https ? "TLS 1.2+, HSTS" : "dev: plain http", "muted"),
        ),
        line(t("22/tcp   filtered  ssh      origin not reachable", "muted")),
        line(t("Nmap done: 1 host up. Next: ", "muted"), cmd("curl -I")),
      ];
    },
  };
}

function ping(d: ShellData): Result {
  return {
    lines: [line(`PING ${d.host}: 4 requests over HTTPS`)],
    task: async () => {
      const times: number[] = [];
      const out: Seg[][] = [];
      for (let seq = 1; seq <= 4; seq++) {
        const { res, time } = await timedFetch("/health/");
        times.push(time);
        out.push(
          line(
            `reply from ${d.host}: seq=${seq} status=${res.status} time=`,
            t(ms(time), time < 100 ? "green" : "orange"),
          ),
        );
      }
      const avg = times.reduce((a, b) => a + b, 0) / times.length;
      out.push(
        line(
          t(
            `4 sent, 4 received, 0% loss · min/avg/max ${ms(Math.min(...times))}/${ms(avg)}/${ms(Math.max(...times))}`,
            "muted",
          ),
        ),
      );
      return out;
    },
  };
}

function security(): Result {
  const item = (k: string, v: string) => line(t("✓ ", "green"), t(k.padEnd(10), "accent"), v);
  return {
    lines: [
      line(t("# How this site defends itself", "primary", { bold: true })),
      item("auth", "Argon2 password hashes + TOTP two-factor login"),
      item("brute", "lockout after failed logins, edge rate limits"),
      item("xss", "strict CSP with nonces, HTML sanitised server-side"),
      item("bots", "Turnstile + honeypot on the contact form"),
      item("network", "no open inbound ports; traffic enters via a tunnel"),
      item("runtime", "non-root containers, DEBUG off, secrets never in git"),
      item("supply", "pinned versions, CodeQL, Trivy, gitleaks in CI"),
      line(t("verify it: ", "muted"), cmd("curl -I"), t(" · ", "muted"), cmd("nmap")),
    ],
  };
}

function ctf(): Result {
  return {
    lines: [
      line(
        t("[ CTF ] ", "red", { bold: true }),
        t("A flag is hidden in this shell.", undefined, { bold: true }),
      ),
      line(t("format: flag{...}   submit with: ", "muted"), t("submit flag{...}", "accent")),
      line(t("stuck? ", "muted"), cmd("hint"), t(" (asks again for the next hint)", "muted")),
    ],
  };
}

const HINTS = [
  "Hidden files on Linux start with a dot. How does ls show them?",
  "That file's contents end in '=' padding. Which encoding does that?",
  "Close, but it doesn't start with 'flag'. Julius Caesar would shift it by 13.",
];

async function sha256(text: string) {
  const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

// ── filesystem ───────────────────────────────────────────────────

function ls(d: ShellData, arg: string): Result {
  const all = /(^|\s)-\w*a/.test(arg);
  const dir = arg
    .replace(/(^|\s)-\w+/g, "")
    .trim()
    .replace(/^~\/?/, "")
    .replace(/\/$/, "");
  if (!dir || dir === ".") {
    return {
      lines: [
        files(d, all).map((f, i) => {
          const isDir = f.endsWith("/");
          const seg = isDir ? cmd(`ls ${f.slice(0, -1)}`, f) : cmd(`cat ${f}`, f);
          return {
            ...seg,
            text: (i ? "  " : "") + seg.text,
            tone: isDir ? "blue" : f.startsWith(".") ? "red" : undefined,
          };
        }),
      ],
    };
  }
  if (dir === "projects" || dir === "work") return projects(d);
  if (dir === "skills")
    return {
      lines: [
        d.skills
          .filter((c) => c.skills.length)
          .map((c, i) => ({
            ...cmd(`skills ${slug(c.name)}`, `${i ? "  " : ""}${slug(c.name)}/`),
            tone: "blue" as Tone,
          })),
      ],
    };
  if (dir === "experience") return experience(d);
  return err(`ls: cannot access '${dir}': No such file or directory`);
}

function cat(d: ShellData, arg: string): Result {
  const f = arg.replace(/^~\//, "").replace(/^\.\//, "");
  if (!f) return err("cat: missing file. Try ", cmd("ls"));
  if (f === "about.md") return about(d);
  if (f === "contact.txt") return contact(d);
  if (f === "security.txt") return security();
  if (f === "resume.pdf") return resume(d);
  if (f === ".flag") return { lines: [line(t(FLAG_FILE, "orange"))] };
  if (f.startsWith("projects/")) {
    const r = project(d, f.slice("projects/".length));
    if (r) return r;
  }
  if (DIRS.includes(`${f.replace(/\/$/, "")}/`)) return err(`cat: ${f}: Is a directory`);
  return err(`cat: ${f}: No such file or directory`);
}

function cd(arg: string): Result {
  const key = arg.replace(/^~\/?/, "").replace(/\/$/, "") || "~";
  const id = SECTIONS[key];
  if (!id) return err(`cd: no such file or directory: ${arg}`);
  return {
    lines: [line(t(`→ ${key === "~" ? "top of page" : `~/${key}`}`, "muted"))],
    effect: { kind: "scroll", id },
  };
}

// ── entry points ─────────────────────────────────────────────────

/** Runs a command. `state.hint` counts hints given (owned by the caller). */
export function run(raw: string, d: ShellData, state: { hint: number } = { hint: 0 }): Result {
  const input = raw.trim();
  if (!input) return { lines: [] };
  const name = input.split(/\s+/)[0] ?? "";
  const arg = input.slice(name.length).trim();
  switch (name) {
    case "help":
    case "?":
    case "man":
      return help();
    case "neofetch":
    case "fastfetch":
      return neofetch(d);
    case "about":
    case "whois":
      return about(d);
    case "whoami":
      return {
        lines: [
          line(
            t("guest", "green", { bold: true }),
            t(` (you are browsing ${userName(d.profile)}'s machine)`, "muted"),
          ),
        ],
      };
    case "id":
      return {
        lines: [
          line("uid=1000(guest) gid=1000(guest) groups=1000(guest),27(", t("not-sudo", "red"), ")"),
        ],
      };
    case "skills":
      return skills(d, arg);
    case "experience":
      return experience(d);
    case "git":
      return arg.startsWith("log")
        ? experience(d)
        : err(`git: '${arg}' is not available here. Try `, cmd("git log"));
    case "projects":
      return projects(d);
    case "open": {
      if (!arg) return projects(d);
      const p = d.projects.find((x) => x.slug === arg);
      if (!p) return err(`open: no project '${arg}'. Try `, cmd("projects"));
      return {
        lines: [line(t(`→ opening /projects/${p.slug}`, "muted"))],
        effect: { kind: "navigate", to: `/projects/${p.slug}` },
      };
    }
    case "contact":
    case "socials":
      return contact(d);
    case "resume":
    case "cv":
      return resume(d);
    case "curl":
    case "headers":
    case "audit":
      return curl(name === "curl" ? arg : "-I");
    case "nmap":
      return nmap(d, arg);
    case "ping":
      return ping(d);
    case "ctf":
      return ctf();
    case "hint": {
      const i = Math.min(state.hint, HINTS.length - 1);
      state.hint += 1;
      return { lines: [line(t(`hint ${i + 1}/${HINTS.length}: `, "accent"), HINTS[i]!)] };
    }
    case "submit":
      if (!arg) return err("submit: usage: submit flag{...}");
      return arg === FLAG
        ? {
            lines: [
              line(
                t("✓ Correct! ", "green", { bold: true }),
                "Lesson: anything shipped to the browser can be read. Never trust the client.",
              ),
            ],
          }
        : err("✗ Not the flag. Try ", cmd("hint"));
    case "sha256sum":
    case "hash":
      if (!arg) return err("sha256sum: usage: sha256sum <text>");
      return {
        lines: [],
        task: async () => [line(t(await sha256(arg), "green"), t("  -", "muted"))],
      };
    case "base64": {
      const decode = /^(-d|--decode)\b/.test(arg);
      const text = decode ? arg.replace(/^(-d|--decode)\s*/, "") : arg;
      if (!text) return err("base64: usage: base64 [-d] <text>");
      try {
        return { lines: [line(decode ? b64decode(text) : b64encode(text))] };
      } catch {
        return err("base64: invalid input");
      }
    }
    case "rot13":
      return arg ? { lines: [line(rot13(arg))] } : err("rot13: usage: rot13 <text>");
    case "ls":
    case "ll":
    case "dir":
      return ls(d, arg);
    case "cat":
    case "less":
    case "more":
      return cat(d, arg);
    case "cd":
      return cd(arg);
    case "pwd":
      return { lines: [line(`/home/${userName(d.profile)}`)] };
    case "date":
      return { lines: [line(new Date().toString())] };
    case "echo":
      return { lines: [line(arg)] };
    case "uname":
      return {
        lines: [
          line(arg.includes("a") ? `Linux ${d.host} psh-2.0 x86_64/aarch64 GNU/Linux` : "Linux"),
        ],
      };
    case "theme": {
      if (arg && arg !== "dark" && arg !== "light")
        return err("theme: use 'theme dark' or 'theme light'");
      return {
        lines: [line(t(`→ theme ${arg || "switched"}`, "muted"))],
        effect: { kind: "theme", theme: (arg || "toggle") as "dark" | "light" | "toggle" },
      };
    }
    case "history":
      return {
        lines: d.history.map((h, i) => line(t(String(i + 1).padStart(3) + "  ", "muted"), cmd(h))),
      };
    case "clear":
    case "cls":
      return { lines: [], effect: { kind: "clear" } };
    case "sudo":
      return err(`guest is not in the sudoers file. This incident will be reported.`);
    case "ssh":
      return err(`ssh: connect to host ${d.host} port 22: Connection timed out`);
    case "passwd":
      return err("passwd: Authentication token manipulation error");
    case "rm":
      return err("rm: cannot remove: Read-only file system");
    case "hydra":
    case "john":
    case "hashcat":
    case "sqlmap":
    case "msfconsole":
      return {
        lines: [
          line(
            t(`${name}: `, "red"),
            "only attack what you have written permission to test. Here, that's ",
            cmd("ctf"),
            ".",
          ),
        ],
      };
    case "exit":
    case "logout":
      return {
        lines: [line(t("Leaving so soon? Try ", "muted"), cmd("contact"), t(" first.", "muted"))],
      };
    case "vim":
    case "vi":
    case "nano":
    case "emacs":
      return {
        lines: [
          line(t(`${name}: read-only. Everything here is edited from the dashboard.`, "muted")),
        ],
      };
    default:
      return err(`psh: command not found: ${name}. Type `, cmd("help"));
  }
}

/** Candidates for Tab completion of the current input. */
export function complete(raw: string, d: ShellData): string[] {
  const input = raw.replace(/^\s+/, "");
  const parts = input.split(/\s+/);
  if (parts.length <= 1)
    return COMMAND_NAMES.filter((c) => c.startsWith(parts[0] ?? "")).map((c) => c + " ");
  const [name, ...rest] = parts;
  const partial = rest.join(" ");
  let options: string[] = [];
  if (name === "open") options = d.projects.map((p) => p.slug);
  else if (name === "skills")
    options = d.skills.filter((c) => c.skills.length).map((c) => slug(c.name));
  else if (name === "cd") options = Object.keys(SECTIONS).filter((k) => k !== "work");
  else if (name === "cat")
    options = [
      ...files(d, true).filter((f) => !f.endsWith("/")),
      ...d.projects.map((p) => `projects/${p.slug}`),
    ];
  else if (name === "ls") options = [...DIRS, "-a"];
  else if (name === "theme") options = ["dark", "light"];
  else if (name === "curl") options = ["-I"];
  else if (name === "base64") options = ["-d "];
  return options.filter((o) => o.startsWith(partial)).map((o) => `${name} ${o}`);
}

/** Fish-style inline suggestion: newest matching history entry, then completion. */
export function suggest(raw: string, d: ShellData): string {
  if (!raw.trim()) return "";
  const fromHistory = [...d.history].reverse().find((h) => h.startsWith(raw) && h !== raw);
  if (fromHistory) return fromHistory;
  const options = complete(raw, d);
  return options.length === 1 && options[0]!.trimEnd() !== raw.trimEnd()
    ? options[0]!.trimEnd()
    : "";
}

/** Longest common prefix, for completing as far as the candidates agree. */
export function commonPrefix(xs: string[]): string {
  if (!xs.length) return "";
  let p = xs[0]!;
  for (const x of xs) while (!x.startsWith(p)) p = p.slice(0, -1);
  return p;
}
