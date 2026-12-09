import { afterEach, describe, expect, it, vi } from "vitest";

import { toBody } from "./admin";
import { api, ApiError, readCsrfToken } from "./client";

afterEach(() => {
  vi.restoreAllMocks();
  document.cookie = "csrftoken=; expires=Thu, 01 Jan 1970 00:00:00 GMT";
});

describe("api client", () => {
  it("reads the CSRF token from either cookie name", () => {
    document.cookie = "csrftoken=abc123";
    expect(readCsrfToken()).toBe("abc123");
  });

  it("sends the CSRF header on writes and parses errors", async () => {
    document.cookie = "csrftoken=tok";
    const fetchMock = vi.spyOn(globalThis, "fetch").mockResolvedValue(
      new Response(
        JSON.stringify({
          error: { code: "invalid", message: "Invalid input.", fields: { email: ["Bad email"] } },
        }),
        { status: 400 },
      ),
    );
    const err = (await api("/public/contact/", { method: "POST", body: { a: 1 } }).catch(
      (e: unknown) => e,
    )) as ApiError;
    expect(err).toBeInstanceOf(ApiError);
    expect(err.status).toBe(400);
    expect(err.fieldMessage("email")).toBe("Bad email");
    const init = fetchMock.mock.calls[0]![1]!;
    expect((init.headers as Record<string, string>)["X-CSRFToken"]).toBe("tok");
    expect(init.credentials).toBe("same-origin");
  });

  it("returns undefined for 204", async () => {
    document.cookie = "csrftoken=tok";
    vi.spyOn(globalThis, "fetch").mockResolvedValue(new Response(null, { status: 204 }));
    await expect(api("/x/", { method: "DELETE" })).resolves.toBeUndefined();
  });
});

describe("toBody", () => {
  it("uses JSON without files and multipart with files", () => {
    expect(toBody({ a: 1 })).toEqual({ a: 1 });
    const fd = toBody({
      img: new File(["x"], "a.png"),
      tech: [1, 2],
      tags: ["a"],
      clear: null,
    }) as FormData;
    expect(fd.getAll("tech")).toEqual(["1", "2"]);
    expect(fd.get("tags")).toBe('["a"]');
    expect(fd.get("clear")).toBe("");
  });
});
