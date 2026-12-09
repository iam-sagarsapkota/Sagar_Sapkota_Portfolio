import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { ScrambleText } from "./ScrambleText";

describe("ScrambleText", () => {
  it("exposes the real phrase to assistive tech", () => {
    render(<ScrambleText phrases={["Full Stack Developer"]} />);
    expect(screen.getByText("Full Stack Developer", { selector: ".sr-only" })).toBeInTheDocument();
  });

  it("renders text directly when reduced motion is preferred", () => {
    vi.spyOn(window, "matchMedia").mockImplementation((q: string) => ({
      matches: q.includes("reduce"),
      media: q,
      onchange: null,
      addEventListener: () => {},
      removeEventListener: () => {},
      addListener: () => {},
      removeListener: () => {},
      dispatchEvent: () => false,
    }));
    const { container } = render(<ScrambleText phrases={["Builder"]} />);
    expect(container.querySelector('[aria-hidden="true"]')?.textContent).toBe("Builder");
  });
});
