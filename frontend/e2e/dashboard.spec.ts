import { expect, test } from "@playwright/test";

import { totp } from "./totp";

const user = process.env.E2E_USERNAME;
const password = process.env.E2E_PASSWORD;
const secret = process.env.E2E_TOTP_SECRET;

test.describe("dashboard", () => {
  test.skip(!user || !password || !secret, "Set E2E_USERNAME, E2E_PASSWORD, E2E_TOTP_SECRET");
  test.describe.configure({ mode: "serial" });

  test("dashboard requires login", async ({ page }) => {
    await page.goto("/dashboard");
    await expect(page).toHaveURL(/\/dashboard\/login$/);
  });

  test("login + 2FA, edit the public email, see it on the live site", async ({ page }) => {
    await page.goto("/dashboard/login");
    await page.getByLabel("Username").fill(user!);
    await page.getByLabel("Password").fill(password!);
    await page.getByRole("button", { name: "Continue" }).click();
    await page.getByLabel("Code").fill(totp(secret!));
    await page.getByRole("button", { name: "Verify and sign in" }).click();
    await expect(page.getByRole("heading", { name: "Overview" })).toBeVisible();

    const newEmail = `hello+${Date.now()}@example.com`;
    await page.getByRole("link", { name: "Profile" }).click();
    const field = page.getByLabel("Public email");
    await field.fill(newEmail);
    await page.getByRole("button", { name: "Save changes" }).click();
    await expect(page.getByText("Saved")).toBeVisible();

    await page.goto("/");
    await expect(page.getByRole("link", { name: newEmail })).toBeVisible();

    // Rich-text form: create a project, edit its description, publish toggle.
    await page.goto("/dashboard/content/projects");
    await page.getByRole("button", { name: "New project" }).click();
    const slug = `e2e-${Date.now()}`;
    await page.getByLabel("Title").fill("E2E project");
    await page.getByLabel("URL slug").fill(slug);
    await page.locator("#description").click();
    await page.keyboard.type("Built during an end-to-end test.");
    await page.getByRole("button", { name: "Create project" }).click();
    await expect(page.getByRole("button", { name: "Edit E2E project" }).first()).toBeVisible();
    await page.getByRole("button", { name: "Edit E2E project" }).first().click();
    await expect(page.locator("#description")).toContainText("Built during an end-to-end test.");
    await page.getByRole("button", { name: "Cancel" }).click();

    await page.goto(`/projects/${slug}`);
    await expect(page.getByText("Built during an end-to-end test.")).toBeVisible();
  });
});
