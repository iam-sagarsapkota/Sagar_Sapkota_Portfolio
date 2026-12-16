import { afterEach, describe, expect, it, vi } from "vitest";

import type { Profile } from "../api/types";
import {
  b64decode,
  commonPrefix,
  complete,
  type Line,
  rot13,
  run,
  safeLink,
  type Seg,
  type ShellData,
  suggest,
} from "./shell";

const profile: Profile = {
  full_name: "Ada Lovelace",
  headline: "Engineer",
  short_bio: "Bio.",
  long_bio: "",
  public_email: "ada@example.com",
  phone: null,
  location: "London",
  years_of_experience: 5,
  avatar: null,
  resume_pdf: null,
  available_for_work: true,
  hero_tagline_list: [],
};
const data: ShellData = {
  profile,
  socials: [
    { platform: "GitHub", url: "https://github.com/example", icon_slug: "github" },
    { platform: "Evil", url: "javascript:alert(1)", icon_slug: "x" },
  ],
  skills: [
    {
      id: 1,
      name: "Back End",
      skills: [
        {
          id: 1,
          name: "Django",
          icon_slug: "django",
          is_featured: true,
        },
      ],
    },
  ],
  experience: [],
  projects: [
    {
      id: 1,
      title: "Invoices",
      slug: "invoices",
      summary: "",
      cover_image: null,
      tech_stack: [],
      tags: [],
      live_url: "http://insecure.example",
      repo_url: "https://github.com/example/invoices",
      is_featured: true,
      status: "completed",
    },
  ],
  host: "example.test",
  history: [],
};
const rows = (lines: Line[]): Seg[][] =>
  lines.flatMap((l) => (Array.isArray(l) ? [l] : "fetch" in l ? l.fetch : l.cols));
const text = (r: { lines: Line[] }) =>
  rows(r.lines)
    .map((l) => l.map((s) => s.text).join(""))
    .join("\n");

describe("psh", () => {
  it("prints help and reports unknown commands", () => {
    expect(text(run("help", data))).toContain("neofetch");
    expect(text(run("frobnicate", data))).toContain("command not found: frobnicate");
  });

  it("uses profile data, not hard-coded text", () => {
    expect(text(run("about", data))).toContain("Ada Lovelace");
    expect(text(run("neofetch", data))).toContain("ada@example.test");
    expect(text(run("skills back-end", data))).toMatch(/back-end\/\s+▸ Django/);
    expect(text(run("skills back-end", data))).not.toMatch(/%/);
  });

  it("only links https and mailto URLs", () => {
    const hrefs = rows([...run("contact", data).lines, ...run("cat projects/invoices", data).lines])
      .flat()
      .map((s) => s.href)
      .filter(Boolean);
    expect(hrefs).toEqual([
      "mailto:ada@example.com",
      "https://github.com/example",
      "https://github.com/example/invoices",
    ]);
    expect(safeLink("javascript:alert(1)")).toBeUndefined();
    expect(safeLink("data:text/html,x")).toBeUndefined();
  });

  it("returns effects for navigation, scrolling, theme and clear", () => {
    expect(run("open invoices", data).effect).toEqual({
      kind: "navigate",
      to: "/projects/invoices",
    });
    expect(run("cd projects", data).effect).toEqual({ kind: "scroll", id: "work" });
    expect(run("theme light", data).effect).toEqual({ kind: "theme", theme: "light" });
    expect(run("clear", data).effect).toEqual({ kind: "clear" });
    expect(run("open nope", data).effect).toBeUndefined();
  });

  it("completes commands and arguments", () => {
    expect(complete("neo", data)).toEqual(["neofetch "]);
    expect(complete("open in", data)).toEqual(["open invoices"]);
    expect(commonPrefix(["experience ", "echo "])).toBe("e");
  });

  it("suggests from history first", () => {
    expect(suggest("sk", { ...data, history: ["skills back-end"] })).toBe("skills back-end");
    expect(suggest("neo", data)).toBe("neofetch");
  });
});

describe("psh security commands", () => {
  afterEach(() => vi.unstubAllGlobals());

  it("encodes, decodes and rotates", () => {
    expect(text(run("base64 hello", data))).toBe("aGVsbG8=");
    expect(text(run("base64 -d aGVsbG8=", data))).toBe("hello");
    expect(text(run("base64 -d %%%", data))).toContain("invalid input");
    expect(rot13(rot13("Hello, World"))).toBe("Hello, World");
  });

  it("the CTF can be solved inside the shell", () => {
    expect(text(run("ls -a", data))).toContain(".flag");
    const encoded = text(run("cat .flag", data));
    const flag = rot13(b64decode(encoded));
    expect(flag).toMatch(/^flag\{.+\}$/);
    expect(text(run(`submit ${flag}`, data))).toContain("Correct");
    expect(text(run("submit flag{wrong}", data))).toContain("Not the flag");
    const state = { hint: 0 };
    expect(text(run("hint", data, state))).toContain("hint 1/3");
    expect(text(run("hint", data, state))).toContain("hint 2/3");
  });

  it("refuses to scan other hosts", () => {
    const r = run("nmap 8.8.8.8", data);
    expect(r.task).toBeUndefined();
    expect(text(r)).toContain("only scan");
    expect(text(run("curl https://evil.example", data))).toContain("only `curl -I`");
  });

  it("curl -I grades this site's own headers", async () => {
    const fetchMock = vi.fn(
      async () =>
        new Response(null, {
          status: 200,
          headers: { "content-security-policy": "default-src 'self'", "x-frame-options": "DENY" },
        }),
    );
    vi.stubGlobal("fetch", fetchMock);
    const lines = await run("curl -I", data).task!();
    expect(fetchMock).toHaveBeenCalledWith(
      "/",
      expect.objectContaining({ method: "HEAD", credentials: "omit" }),
    );
    expect(text({ lines })).toContain("score 2/7");
  });
});
