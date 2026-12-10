import { describe, expect, it } from "vitest";

import { timeAgo } from "./format";

const NOW = Date.parse("2026-12-11T12:00:00Z");

describe("timeAgo", () => {
  it("formats past times in the largest fitting unit", () => {
    expect(timeAgo("2026-12-11T11:59:30Z", NOW)).toBe("just now");
    expect(timeAgo("2026-12-11T11:15:00Z", NOW)).toBe("45 minutes ago");
    expect(timeAgo("2026-12-11T09:00:00Z", NOW)).toBe("3 hours ago");
    expect(timeAgo("2026-12-10T12:00:00Z", NOW)).toBe("yesterday");
    expect(timeAgo("2026-12-10T12:30:00Z", NOW)).toBe("yesterday"); // 23.5 h
    expect(timeAgo("2026-12-08T12:00:00Z", NOW)).toBe("3 days ago");
    expect(timeAgo("2026-11-20T12:00:00Z", NOW)).toBe("3 weeks ago");
    expect(timeAgo("2025-12-01T12:00:00Z", NOW)).toBe("last year");
  });

  it("returns an empty string for missing or invalid dates", () => {
    expect(timeAgo(null, NOW)).toBe("");
    expect(timeAgo("not a date", NOW)).toBe("");
  });
});
