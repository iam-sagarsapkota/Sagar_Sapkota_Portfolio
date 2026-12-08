import { describe, expect, it } from "vitest";

import { contactSchema } from "./contactSchema";

const ok = { name: "Visitor", email: "v@example.com", message: "Hello, I'd like to talk." };

describe("contactSchema (mirrors backend rules)", () => {
  it("accepts a valid message", () => {
    expect(contactSchema.safeParse(ok).success).toBe(true);
  });
  it.each([
    [{ email: "nope" }],
    [{ message: "short" }],
    [{ name: "<script>" }],
    [{ subject: "a\r\nBcc: x@y.z" }],
    [{ message: "x".repeat(5001) }],
  ])("rejects %j", (patch) => {
    expect(contactSchema.safeParse({ ...ok, ...patch }).success).toBe(false);
  });
});
