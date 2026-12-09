import { describe, expect, it } from "vitest";

import type { Profile } from "../api/types";
import { commonPrefix, complete, run, safeLink, type ShellData } from "./shell";

const profile: Profile = {
  full_name: "Ada Lovelace", headline: "Engineer", short_bio: "Bio.", long_bio: "", public_email: "ada@example.com",
  phone: null, location: "London", years_of_experience: 5, avatar: null, resume_pdf: null, available_for_work: true,
  hero_tagline_list: [],
};
const data: ShellData = {
  profile,
  socials: [
    { platform: "GitHub", url: "https://github.com/example", icon_slug: "github" },
    { platform: "Evil", url: "javascript:alert(1)", icon_slug: "x" },
  ],
  skills: [{ id: 1, name: "Back End", skills: [{ id: 1, name: "Django", icon_slug: "django", proficiency: 90, years_used: 4, is_featured: true }] }],
  experience: [],
  projects: [{ id: 1, title: "Invoices", slug: "invoices", summary: "", cover_image: null, tech_stack: [], tags: [], live_url: "http://insecure.example", repo_url: "https://github.com/example/invoices", is_featured: true, status: "completed" }],
  host: "example.test",
  history: [],
};
const text = (r: ReturnType<typeof run>) => r.lines.map((l) => l.map((s) => s.text).join("")).join("\n");

describe("psh", () => {
  it("prints help and reports unknown commands", () => {
    expect(text(run("help", data))).toContain("neofetch");
    expect(text(run("frobnicate", data))).toContain("command not found: frobnicate");
  });

  it("uses profile data, not hard-coded text", () => {
    expect(text(run("whoami", data))).toContain("Ada Lovelace");
    expect(text(run("neofetch", data))).toContain("ada@example.test");
    expect(text(run("skills back-end", data))).toMatch(/Django\s+\[\|{9}\s\]\s+90%/);
  });

  it("only links https and mailto URLs", () => {
    const hrefs = [...run("contact", data).lines, ...run("cat projects/invoices", data).lines].flat().map((s) => s.href).filter(Boolean);
    expect(hrefs).toEqual(["mailto:ada@example.com", "https://github.com/example", "https://github.com/example/invoices"]);
    expect(safeLink("javascript:alert(1)")).toBeUndefined();
    expect(safeLink("data:text/html,x")).toBeUndefined();
  });

  it("returns effects for navigation, scrolling, theme and clear", () => {
    expect(run("open invoices", data).effect).toEqual({ kind: "navigate", to: "/projects/invoices" });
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
});
