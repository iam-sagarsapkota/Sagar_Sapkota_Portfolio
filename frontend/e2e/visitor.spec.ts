import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

test("visitor sees the profile, sections and can navigate", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  await expect(page.getByRole("heading", { name: "About me" })).toBeVisible();
  await expect(page.locator("#contact")).toBeAttached();
  await page.goto("/this-does-not-exist");
  await expect(page.getByRole("heading", { name: "This page doesn't exist" })).toBeVisible();
});

test("home page has no serious accessibility violations", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  await page.getByRole("heading", { name: "About me" }).waitFor();
  const results = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"]).analyze();
  const serious = results.violations.filter((v) => v.impact === "serious" || v.impact === "critical");
  expect(serious, JSON.stringify(serious.map((v) => [v.id, v.nodes.length]), null, 2)).toEqual([]);
});

test("contact form validates before sending", async ({ page }) => {
  await page.goto("/#contact");
  const form = page.locator("form").filter({ hasText: "Send message" });
  await form.getByLabel("Email").fill("not-an-email");
  await form.getByLabel("Message").fill("short");
  await form.getByLabel("Name").fill("Tester");
  // Turnstile test key passes automatically in dev.
  await expect(form.getByRole("button", { name: "Send message" })).toBeEnabled({ timeout: 15_000 });
  await form.getByRole("button", { name: "Send message" }).click();
  await expect(form.getByText("Enter a valid email address.")).toBeVisible();
  await expect(form.getByText("Write at least 10 characters.")).toBeVisible();
});

test("visitor can use the terminal", async ({ page }) => {
  await page.goto("/");
  const input = page.getByLabel(/Terminal command/);
  const log = page.getByRole("log", { name: "Terminal output" });
  await input.fill("help");
  await input.press("Enter");
  await expect(log.getByText("audit security headers")).toBeVisible();
  await input.fill("nope");
  await input.press("Enter");
  await expect(log.getByText(/command not found: nope/)).toBeVisible();
  await input.fill("nmap");
  await input.press("Enter");
  await expect(log.getByText(/Host is up \(\d+\.\d ms latency\)/)).toBeVisible();
  await log.getByRole("button", { name: "projects" }).last().click();
  // The newest output block lists the projects; the first name opens its page.
  await log.locator(":scope > div").last().getByRole("button").first().click();
  await expect(page).toHaveURL(/\/projects\//);
});

test("home page does not scroll sideways on small phones", async ({ page }) => {
  for (const width of [320, 375]) {
    await page.setViewportSize({ width, height: 800 });
    await page.goto("/");
    await page.locator("#skills").scrollIntoViewIfNeeded();
    const overflow = Number(await page.evaluate("document.documentElement.scrollWidth - document.documentElement.clientWidth"));
    expect(overflow, `page is ${overflow}px wider than a ${width}px screen`).toBeLessThanOrEqual(0);
  }
});
