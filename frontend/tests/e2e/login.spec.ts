import { test, expect } from "@playwright/test";

test("login page displays the required sign-in form", async ({ page }) => {
  await page.goto("/login");

  await expect(
    page.getByRole("heading", { name: "WorkSphere" })
  ).toBeVisible();

  await expect(
    page.getByLabel("Organization ID")
  ).toBeVisible();

  await expect(
    page.getByLabel("Email address")
  ).toBeVisible();

  await expect(
    page.getByLabel("Password")
  ).toBeVisible();

  await expect(
    page.getByRole("button", { name: "Sign in" })
  ).toBeVisible();

  await expect(
    page.getByRole("link", { name: "Create an account" })
  ).toHaveAttribute("href", "/register");
});