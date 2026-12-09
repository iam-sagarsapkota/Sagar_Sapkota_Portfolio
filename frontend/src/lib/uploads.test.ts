import { describe, expect, it } from "vitest";

import { ApiError } from "../api/client";
import { MAX_UPLOAD_BYTES, sizeError } from "./uploads";

const fileOf = (bytes: number) =>
  new File([new Uint8Array(bytes)], "x.pdf", { type: "application/pdf" });

describe("upload size", () => {
  it("accepts files up to the limit", () => {
    expect(sizeError(fileOf(MAX_UPLOAD_BYTES))).toBeNull();
  });

  it("explains files over the limit", () => {
    expect(sizeError(fileOf(MAX_UPLOAD_BYTES + 1024 * 1024))).toMatch(/6\.0 MB.*limit is 5 MB/);
  });

  it("turns a 413 from the server into a readable message", () => {
    expect(new ApiError(413, null).message).toMatch(/5 MB or smaller/);
    expect(new ApiError(500, null).message).toBe("Request failed (500)");
  });
});
