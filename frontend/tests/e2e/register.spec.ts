import { test, expect } from "@playwright/test";

test("registration blocks submission when required fields are empty", async ({ page }) => {
  let registrationRequests = 0;

  page.on("request", (request) => {
    if (
      request.method() === "POST" &&
      request.url().endsWith("/api/auth/register-organization")
    ) {
      registrationRequests++;
    }
  });

  await page.goto("/register");
  await expect(page.getByRole("heading", { name: "WorkSphere" })).toBeVisible();

  const organizationName = page.getByLabel("Organization name");
  await page.getByRole("button", { name: "Create Account" }).click();

  await expect(organizationName).toBeFocused();
  expect(await organizationName.evaluate((element: HTMLInputElement) => element.validity.valueMissing)).toBe(true);
  expect(registrationRequests).toBe(0);
});