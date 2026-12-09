/**
 * psh, the portfolio shell: a tiny command interpreter over the public site
 * data. Pure functions only (input → lines + an optional effect), so it is
 * easy to test and never touches the DOM. All output is plain text rendered
 * by React; links are limited to https:, mailto: and same-site paths.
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
export type Line = Seg[];
export type Effect =
  | { kind: "clear" }
  | { kind: "scroll"; id: string }
  | { kind: "navigate"; to: string }
  | { kind: "theme"; theme: "dark" | "light" | "toggle" };
export interface Result {
  lines: Line[];
  effect?: Effect;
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

const COMMANDS: [name: string, args: string, help: string][] = [
  ["help", "", "show this list"],
  ["neofetch", "", "system info, portfolio edition"],
  ["about", "", "who I am"],
  ["skills", "[category]", "tools I use, with proficiency"],
  ["experience", "", "work history (alias: git log)"],
  ["projects", "", "things I've built"],
  ["open", "<project>", "open a project page"],
  ["contact", "", "how to reach me"],
  ["resume", "", "download my CV"],
  ["ls", "[dir]", "list files"],
  ["cat", "<file>", "print a file"],
  ["cd", "<dir>", "jump to a section of the page"],
  ["theme", "[dark|light]", "switch the colour theme"],
  ["history", "", "commands you've run"],
  ["clear", "", "clear the screen (Ctrl+L)"],
];
const EXTRA = ["whoami", "pwd", "date", "echo", "uname", "sudo", "exit", "git", "socials", "cv"];
export const COMMAND_NAMES = [...COMMANDS.map((c) => c[0]), ...EXTRA].sort();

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

const t = (text: string, tone?: Tone, extra: Partial<Seg> = {}): Seg => ({ text, tone, ...extra });
const cmd = (c: string, label = c): Seg => ({ text: label, run: c });
const line = (...segs: (Seg | string)[]): Line => segs.map((s) => (typeof s === "string" ? { text: s } : s));
const blank: Line = [];

export function safeLink(url: string): string | undefined {
  if (url.startsWith("mailto:")) return url;
  try {
    return new URL(url).protocol === "https:" ? url : undefined;
  } catch {
    return undefined;
  }
}

export function userName(profile: Profile) {
  return (profile.full_name.split(" ")[0] || "guest").toLowerCase().replace(/[^a-z0-9_-]/g, "") || "guest";
}

function meter(value: number, cells = 10): Seg[] {
  const v = Math.max(0, Math.min(100, value));
  const filled = Math.round((v / 100) * cells);
  return [t("["), t("|".repeat(filled), "green"), t(" ".repeat(cells - filled)), t("] "), t(`${v}%`.padStart(4), "muted")];
}

const files = (d: ShellData) => [
  "about.md",
  "contact.txt",
  ...(d.profile.resume_pdf ? ["resume.pdf"] : []),
  ...DIRS,
];

// ── commands ─────────────────────────────────────────────────────

function help(): Result {
  const width = Math.max(...COMMANDS.map(([n, a]) => `${n} ${a}`.length)) + 2;
  return {
    lines: [
      line(t("Available commands", "primary", { bold: true }), t("  (click one, or type it)", "muted")),
      blank,
      ...COMMANDS.map(([n, a, h]) =>
        line(t("  "), cmd(a.startsWith("<") ? n : `${n}`, n), t(` ${a}`.padEnd(width - n.length), "muted"), h),
      ),
      blank,
      line(t("Tab completes, ↑/↓ walks history, Ctrl+L clears.", "muted")),
    ],
  };
}

export function neofetch(d: ShellData): Result {
  const p = d.profile;
  const user = userName(p);
  const skillCount = d.skills.reduce((n, c) => n + c.skills.length, 0);
  const art = [
    "    .--.     ",
    "   |o_o |    ",
    "   |:_/ |    ",
    "  //   \\ \\   ",
    " (|     | )  ",
    "/'\\_   _/`\\  ",
    "\\___)=(___/  ",
  ];
  const head = `${user}@${d.host}`;
  const info: Line[] = [
    line(t(user, "primary", { bold: true }), "@", t(d.host, "primary", { bold: true })),
    line(t("-".repeat(head.length), "muted")),
    line(t("Name", "accent"), `: ${p.full_name}`),
    ...(p.headline ? [line(t("Role", "accent"), `: ${p.headline}`)] : []),
    ...(p.location ? [line(t("Location", "accent"), `: ${p.location}`)] : []),
    ...(p.years_of_experience > 0 ? [line(t("Uptime", "accent"), `: ${p.years_of_experience}+ years`)] : []),
    line(t("Status", "accent"), ": ", p.available_for_work ? t("available for new work", "green") : t("not taking new work", "muted")),
    ...(skillCount ? [line(t("Packages", "accent"), `: ${skillCount} (skills)`)] : []),
    ...(d.projects.length ? [line(t("Projects", "accent"), `: ${d.projects.length}`)] : []),
    line(t("Shell", "accent"), ": psh 1.0"),
    blank,
    (["red", "orange", "primary", "green", "accent", "blue", "purple"] as Tone[]).map((tone) => t("███", tone)),
  ];
  const rows = Math.max(art.length, info.length);
  const lines: Line[] = [];
  for (let i = 0; i < rows; i++) {
    lines.push([t(art[i] ?? " ".repeat(13), "primary"), t(" "), ...(info[i] ?? [])]);
  }
  return { lines };
}

function about(d: ShellData): Result {
  const p = d.profile;
  return {
    lines: [
      line(t(`# ${p.full_name}`, "primary", { bold: true })),
      ...(p.headline ? [line(t(p.headline, "accent"))] : []),
      blank,
      ...(p.short_bio ? [line(p.short_bio)] : [line(t("No bio yet.", "muted"))]),
      blank,
      line(t("more: ", "muted"), cmd("skills"), t(" · ", "muted"), cmd("experience"), t(" · ", "muted"), cmd("projects")),
    ],
  };
}

function skills(d: ShellData, arg: string): Result {
  const cats = d.skills.filter((c) => c.skills.length);
  if (!cats.length) return { lines: [line(t("No skills listed yet.", "muted"))] };
  const pick = arg ? cats.filter((c) => slug(c.name) === slug(arg)) : cats;
  if (!pick.length) {
    return {
      lines: [
        line(t(`skills: no category '${arg}'. Try: `, "red"), ...cats.flatMap((c, i) => [...(i ? [t(", ")] : []), cmd(`skills ${slug(c.name)}`, slug(c.name))])),
      ],
    };
  }
  const width = Math.max(...pick.flatMap((c) => c.skills.map((s) => s.name.length))) + 2;
  const out: Line[] = [];
  pick.forEach((c, i) => {
    if (i) out.push(blank);
    out.push(line(t(`${slug(c.name)}/`, "accent", { bold: true })));
    for (const s of c.skills) {
      out.push([t("  " + s.name.padEnd(width)), ...meter(s.proficiency), t(s.years_used ? `  ${s.years_used}y` : "", "muted")]);
    }
  });
  return { lines: out };
}

function experience(d: ShellData): Result {
  if (!d.experience.length) return { lines: [line(t("No experience listed yet.", "muted"))] };
  const out: Line[] = [];
  d.experience.forEach((j, i) => {
    const head = i === 0 && !j.end_date;
    out.push(
      line(
        t("* ", head ? "primary" : "accent"),
        t(dateRange(j.start_date, j.end_date), "orange"),
        ...(head ? [t(" (HEAD -> current)", "green")] : []),
      ),
    );
    out.push(line(t("| ", "muted"), t(j.role, undefined, { bold: true }), t(` @ ${j.company}`, "muted")));
    for (const a of j.achievements.slice(0, 3)) out.push(line(t("| ", "muted"), t("+ ", "green"), a));
    if (i < d.experience.length - 1) out.push(line(t("|", "muted")));
  });
  return { lines: out, effect: undefined };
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
          ...(p.status === "in_progress" ? [t("  [wip]", "orange")] : []),
        ),
      ),
      blank,
      line(t("Click a name or type ", "muted"), t("open <project>", "accent"), t(" for details.", "muted")),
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
      line(t(p.title, "primary", { bold: true })),
      ...(p.summary ? [line(p.summary)] : []),
      ...(p.tech_stack.length ? [line(t("stack: ", "accent"), p.tech_stack.map((s) => s.name).join(", "))] : []),
      ...(live ? [line(t("live:  ", "accent"), t(live, "blue", { href: live }))] : []),
      ...(repo ? [line(t("repo:  ", "accent"), t(repo, "blue", { href: repo }))] : []),
      line(t("page:  ", "accent"), cmd(`open ${p.slug}`, `/projects/${p.slug}`)),
    ],
  };
}

function contact(d: ShellData): Result {
  const p = d.profile;
  const out: Line[] = [];
  if (p.public_email) out.push(line(t("email   ", "accent"), t(p.public_email, "blue", { href: `mailto:${p.public_email}` })));
  for (const s of d.socials) {
    const href = safeLink(s.url);
    if (href) out.push(line(t(s.platform.toLowerCase().padEnd(8), "accent"), t(href.replace(/^mailto:/, ""), "blue", { href })));
  }
  out.push(blank, line(t("Or write to me with the form: ", "muted"), cmd("cd contact")));
  return { lines: out };
}

function resume(d: ShellData): Result {
  const href = safeMediaUrl(d.profile.resume_pdf);
  if (!href) return { lines: [line(t("No CV uploaded yet. Try ", "muted"), cmd("contact"), t(".", "muted"))] };
  return { lines: [line(t("resume.pdf  ", "accent"), t("download", "blue", { href }))] };
}

function ls(d: ShellData, arg: string): Result {
  const dir = arg.replace(/^~\/?/, "").replace(/\/$/, "");
  if (!dir || dir === ".") {
    return {
      lines: [
        files(d).map((f, i) => {
          const isDir = f.endsWith("/");
          const seg = isDir ? cmd(`ls ${f.slice(0, -1)}`, f) : cmd(`cat ${f}`, f);
          return { ...seg, text: (i ? "  " : "") + seg.text, tone: isDir ? "blue" : undefined };
        }),
      ],
    };
  }
  if (dir === "projects" || dir === "work") return projects(d);
  if (dir === "skills") return { lines: [d.skills.filter((c) => c.skills.length).map((c, i) => ({ ...cmd(`skills ${slug(c.name)}`, `${i ? "  " : ""}${slug(c.name)}/`), tone: "blue" as Tone }))] };
  if (dir === "experience") return experience(d);
  return { lines: [line(t(`ls: cannot access '${arg}': No such file or directory`, "red"))] };
}

function cat(d: ShellData, arg: string): Result {
  const f = arg.replace(/^~\//, "");
  if (!f) return { lines: [line(t("cat: missing file. Try ", "red"), cmd("ls"))] };
  if (f === "about.md") return about(d);
  if (f === "contact.txt") return contact(d);
  if (f === "resume.pdf") return resume(d);
  if (f.startsWith("projects/")) {
    const r = project(d, f.slice("projects/".length));
    if (r) return r;
  }
  if (DIRS.includes(`${f.replace(/\/$/, "")}/`)) return { lines: [line(t(`cat: ${f}: Is a directory`, "red"))] };
  return { lines: [line(t(`cat: ${f}: No such file or directory`, "red"))] };
}

function cd(arg: string): Result {
  const key = arg.replace(/^~\/?/, "").replace(/\/$/, "") || "~";
  const id = SECTIONS[key];
  if (!id) return { lines: [line(t(`cd: no such file or directory: ${arg}`, "red"))] };
  return { lines: [line(t(`→ ${key === "~" ? "top of page" : `~/${key}`}`, "muted"))], effect: { kind: "scroll", id } };
}

const slug = (s: string) => s.toLowerCase().trim().replace(/\s+/g, "-");

// ── entry points ─────────────────────────────────────────────────

export function run(raw: string, d: ShellData): Result {
  const input = raw.trim();
  if (!input) return { lines: [] };
  const [name = "", ...rest] = input.split(/\s+/);
  const arg = rest.join(" ");
  switch (name) {
    case "help":
    case "?":
    case "man":
      return help();
    case "neofetch":
    case "fastfetch":
      return neofetch(d);
    case "about":
      return about(d);
    case "whoami":
      return { lines: [line(t(d.profile.full_name, undefined, { bold: true }), ...(d.profile.headline ? [t(` — ${d.profile.headline}`, "muted")] : []))] };
    case "skills":
      return skills(d, arg);
    case "experience":
      return experience(d);
    case "git":
      return arg.startsWith("log") ? experience(d) : { lines: [line(t(`git: '${arg}' is not available here. Try `, "red"), cmd("git log"))] };
    case "projects":
      return projects(d);
    case "open": {
      if (!arg) return projects(d);
      const p = d.projects.find((x) => x.slug === arg);
      if (!p) return { lines: [line(t(`open: no project '${arg}'. Try `, "red"), cmd("projects"))] };
      return { lines: [line(t(`→ opening /projects/${p.slug}`, "muted"))], effect: { kind: "navigate", to: `/projects/${p.slug}` } };
    }
    case "contact":
    case "socials":
      return contact(d);
    case "resume":
    case "cv":
      return resume(d);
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
      return { lines: [line(arg.includes("a") ? `psh 1.0 ${d.host} portfolio x86_64/aarch64 GNU/Linux` : "Linux")] };
    case "theme": {
      if (arg && arg !== "dark" && arg !== "light") return { lines: [line(t("theme: use 'theme dark' or 'theme light'", "red"))] };
      const theme = (arg || "toggle") as "dark" | "light" | "toggle";
      return { lines: [line(t(`→ theme ${arg || "switched"}`, "muted"))], effect: { kind: "theme", theme } };
    }
    case "history":
      return { lines: d.history.map((h, i) => line(t(String(i + 1).padStart(4) + "  ", "muted"), cmd(h, h))) };
    case "clear":
    case "cls":
      return { lines: [], effect: { kind: "clear" } };
    case "sudo":
      return { lines: [line(t(`${userName(d.profile)} is not in the sudoers file. This incident will be reported.`, "red"))] };
    case "rm":
      return { lines: [line(t("rm: permission denied. Nice try.", "red"))] };
    case "exit":
    case "logout":
      return { lines: [line(t("There's no leaving that easily. Try ", "muted"), cmd("contact"), t(" instead.", "muted"))] };
    case "vim":
    case "vi":
    case "nano":
    case "emacs":
      return { lines: [line(t(`${name}: read-only file system. Everything here is edited from the dashboard.`, "muted"))] };
    default:
      return { lines: [line(t(`psh: command not found: ${name}. Type `, "red"), cmd("help"), t(" to see what you can do.", "red"))] };
  }
}

/** Candidates for Tab completion of the current input. */
export function complete(raw: string, d: ShellData): string[] {
  const input = raw.replace(/^\s+/, "");
  const parts = input.split(/\s+/);
  if (parts.length <= 1) return COMMAND_NAMES.filter((c) => c.startsWith(parts[0] ?? "")).map((c) => c + " ");
  const [name, ...rest] = parts;
  const partial = rest.join(" ");
  let options: string[] = [];
  if (name === "open") options = d.projects.map((p) => p.slug);
  else if (name === "skills") options = d.skills.filter((c) => c.skills.length).map((c) => slug(c.name));
  else if (name === "cd") options = Object.keys(SECTIONS).filter((k) => k !== "work");
  else if (name === "cat") options = [...files(d).filter((f) => !f.endsWith("/")), ...d.projects.map((p) => `projects/${p.slug}`)];
  else if (name === "ls") options = DIRS;
  else if (name === "theme") options = ["dark", "light"];
  return options.filter((o) => o.startsWith(partial)).map((o) => `${name} ${o}`);
}

/** Longest common prefix, for completing as far as the candidates agree. */
export function commonPrefix(xs: string[]): string {
  if (!xs.length) return "";
  let p = xs[0]!;
  for (const x of xs) while (!x.startsWith(p)) p = p.slice(0, -1);
  return p;
}
