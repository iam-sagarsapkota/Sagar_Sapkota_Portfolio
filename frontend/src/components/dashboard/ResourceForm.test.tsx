import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { ApiError } from "../../api/client";
import { safeMediaUrl } from "../../lib/safeUrl";
import { ResourceForm } from "./ResourceForm";
import type { FieldDef } from "./resources";

const fields: FieldDef[] = [
  { name: "public_email", label: "Public email", type: "email" },
  { name: "full_name", label: "Full name", type: "text", required: true },
];

function setup(onSubmit = vi.fn().mockResolvedValue(undefined)) {
  render(
    <QueryClientProvider client={new QueryClient()}>
      <ResourceForm
        fields={fields}
        initial={{ public_email: "old@example.com", full_name: "Sagar" }}
        submitLabel="Save changes"
        onSubmit={onSubmit}
      />
    </QueryClientProvider>,
  );
  return onSubmit;
}

describe("ResourceForm", () => {
  it("submits only the fields that changed", async () => {
    const onSubmit = setup();
    const email = screen.getByLabelText("Public email");
    await userEvent.clear(email);
    await userEvent.type(email, "new@example.com");
    await userEvent.click(screen.getByRole("button", { name: "Save changes" }));
    expect(onSubmit).toHaveBeenCalledWith({ public_email: "new@example.com" });
    expect(await screen.findByText("Saved")).toBeInTheDocument();
  });

  it("shows server field errors", async () => {
    setup(
      vi
        .fn()
        .mockRejectedValue(
          new ApiError(400, {
            error: {
              code: "invalid",
              message: "Invalid input.",
              fields: { public_email: ["Enter a valid email address."] },
            },
          }),
        ),
    );
    await userEvent.type(screen.getByLabelText("Public email"), "x");
    await userEvent.click(screen.getByRole("button", { name: "Save changes" }));
    expect(await screen.findByText("Enter a valid email address.")).toBeInTheDocument();
  });

  it("blocks saving when a required field is empty", async () => {
    const onSubmit = setup();
    await userEvent.clear(screen.getByLabelText(/Full name/));
    expect(screen.getByRole("button", { name: "Save changes" })).toBeDisabled();
    expect(onSubmit).not.toHaveBeenCalled();
  });
});

describe("safeMediaUrl", () => {
  it("allows previews, https media and same-site paths", () => {
    expect(safeMediaUrl("blob:http://localhost:3000/abc")).toBe("blob:http://localhost:3000/abc");
    expect(safeMediaUrl("https://media.sagarsapkota.work/a.webp")).toBe(
      "https://media.sagarsapkota.work/a.webp",
    );
    expect(safeMediaUrl("/media/images/a.webp")).toBe(
      `${window.location.origin}/media/images/a.webp`,
    );
  });
  it("rejects script, data and foreign http URLs", () => {
    expect(safeMediaUrl("javascript:alert(1)")).toBeNull();
    expect(safeMediaUrl("data:text/html,<script>")).toBeNull();
    expect(safeMediaUrl("http://evil.example/x.png")).toBeNull();
    expect(safeMediaUrl(null)).toBeNull();
  });
});
