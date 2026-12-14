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

test("switching musicians scopes studios and keeps shared URLs unavailable", async ({
  page,
  browser,
}) => {
  await page.goto("/");
  await page.getByRole("link", { name: "Continue as Maya" }).click();

  await page.getByRole("button", { name: "New studio" }).click();
  await page.getByLabel("Song title").fill("Friday Demo");
  await page.getByRole("button", { name: "Create studio" }).click();
  await page.getByRole("link", { name: /Friday Demo/ }).click();

  await expect(
    page.getByRole("heading", { level: 1, name: "Friday Demo" }),
  ).toBeVisible();

  const studioUrl = page.url();

  await page.getByRole("button", { name: "Switch musician" }).click();

  await expect(page).toHaveURL(/\/$/);
  await expect(
    page.getByRole("link", { name: "Continue as Sam" }),
  ).toBeVisible();

  await page.getByRole("link", { name: "Continue as Sam" }).click();

  await expect(page).toHaveURL(/\/studios$/);
  await expect(page.getByRole("banner").getByText("Sam")).toBeVisible();
  await expect(page.getByText("0 studios")).toBeVisible();
  await expect(page.getByText("No studios yet.")).toBeVisible();
  await expect(page.getByRole("link", { name: /Friday Demo/ })).toHaveCount(0);

  await page.goBack();
  await expect(page).toHaveURL(/\/$/);
  await page.goBack();
  await expect(page).toHaveURL(studioUrl);
  await expect(
    page.getByRole("heading", { level: 1, name: "Studio not found." }),
  ).toBeVisible();
  await expect(page.getByText("Friday Demo")).toHaveCount(0);

  await page.getByRole("button", { name: "Switch musician" }).click();

  await expect(page).toHaveURL(/\/$/);
  await page.getByRole("link", { name: "Continue as Maya" }).click();

  await expect(page).toHaveURL(/\/studios$/);
  await expect(page.getByText("1 studio")).toBeVisible();
  await page.getByRole("link", { name: /Friday Demo/ }).click();

  await expect(
    page.getByRole("heading", { level: 1, name: "Friday Demo" }),
  ).toBeVisible();
  await expect(
    page.getByRole("region", { name: "Members" }).getByText("Maya"),
  ).toBeVisible();

  const freshContext = await browser.newContext();
  const freshPage = await freshContext.newPage();

  await freshPage.goto(studioUrl);

  await expect(
    freshPage.getByRole("heading", { level: 1, name: "Choose a musician" }),
  ).toBeVisible();
  await expect(
    freshPage.getByRole("link", { name: "Continue as Maya" }),
  ).toBeVisible();
  await expect(
    freshPage.getByRole("link", { name: "Continue as Sam" }),
  ).toBeVisible();

  await freshPage.getByRole("link", { name: "Continue as Maya" }).click();

  await expect(
    freshPage.getByRole("heading", { level: 1, name: "Studio not found." }),
  ).toBeVisible();

  await freshContext.close();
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
