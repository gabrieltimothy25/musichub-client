import { expect, test } from "@playwright/test";

test("a visitor lands on the MusicHub home page", async ({ page }) => {
  await page.goto("/");

  await expect(page).toHaveTitle(/MusicHub/);
  await expect(
    page.getByRole("heading", { level: 1, name: "MusicHub" }),
  ).toBeVisible();
  await expect(
    page.getByText("A shared studio for musicians who record separately."),
  ).toBeVisible();
});
