import { expect, test } from "@playwright/test";

test("Maya creates a studio and opens it", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("link", { name: "Continue as Maya" }).click();

  await expect(page).toHaveURL(/\/studios$/);
  await expect(
    page.getByRole("heading", { level: 1, name: "My Studios" }),
  ).toBeVisible();
  await expect(page.getByText("0 studios")).toBeVisible();
  await expect(page.getByText("No studios yet.")).toBeVisible();

  await page.getByRole("button", { name: "New studio" }).click();
  await page.getByRole("button", { name: "Create studio" }).click();
  await expect(page.getByText("A song title is required.")).toBeVisible();

  await page.getByLabel("Song title").fill("Friday Demo");
  await page.getByRole("button", { name: "Create studio" }).click();

  await expect(page.getByText("1 studio")).toBeVisible();
  await expect(
    page.getByRole("img", { name: "Friday Demo cover" }),
  ).toBeVisible();

  await page.getByRole("link", { name: /Friday Demo/ }).click();

  await expect(
    page.getByRole("heading", { level: 1, name: "Friday Demo" }),
  ).toBeVisible();
  await expect(
    page.getByRole("list", { name: "Members" }).getByText("Maya"),
  ).toBeVisible();
  await expect(page.getByText("No tracks yet.")).toBeVisible();
});
