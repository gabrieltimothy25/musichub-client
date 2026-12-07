import { expect, test } from "@playwright/test";

test("Maya creates a studio and opens it", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("link", { name: "Continue as Maya" }).click();

  await expect(page).toHaveURL(/\/studios$/);
  await expect(page.getByRole("link", { name: "MusicHub home" })).toBeVisible();
  await expect(
    page.getByRole("navigation", { name: "Main" }).getByRole("link", {
      name: "My Studios",
    }),
  ).toBeVisible();
  await expect(page.getByRole("banner").getByText("Maya")).toBeVisible();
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
    page.getByRole("region", { name: "Members" }).getByText("Maya"),
  ).toBeVisible();
  await expect(page.getByText("No tracks yet.")).toBeVisible();
});

test("a studio description appears on its card", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("link", { name: "Continue as Maya" }).click();

  await page.getByRole("button", { name: "New studio" }).click();
  await page.getByLabel("Song title").fill("Cover Song");
  await page
    .getByLabel("Description")
    .fill("A laid-back take recorded at home.");
  await page.getByRole("button", { name: "Create studio" }).click();

  await expect(
    page.getByText("A laid-back take recorded at home."),
  ).toBeVisible();
});
