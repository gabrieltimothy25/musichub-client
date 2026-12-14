import { expect, test } from "@playwright/test";

test("a visitor without a musician is asked to choose one before browsing", async ({
  page,
}) => {
  await page.goto("/musicians");

  await expect(
    page.getByRole("heading", { level: 1, name: "Choose a musician" }),
  ).toBeVisible();

  await page.getByRole("link", { name: "Continue as Maya" }).click();

  await expect(page).toHaveURL(/\/musicians$/);
  await expect(
    page.getByRole("heading", { level: 1, name: "Musician directory" }),
  ).toBeVisible();
});

test("Maya browses Sam's profile and filters the directory by instrument", async ({
  page,
}) => {
  await page.goto("/");
  await page.getByRole("link", { name: "Continue as Maya" }).click();

  await page
    .getByRole("navigation", { name: "Main" })
    .getByRole("link", { name: "Musician directory" })
    .click();

  await expect(page).toHaveURL(/\/musicians$/);
  await expect(page.getByRole("banner").getByText("Maya")).toBeVisible();

  const sam = page.getByRole("listitem", { name: "Sam profile" });

  await expect(sam.getByRole("heading", { name: "Sam" })).toBeVisible();
  await expect(sam.getByText("Bass")).toBeVisible();
  await expect(sam.getByText("Funk")).toBeVisible();
  await expect(page.getByRole("listitem", { name: "Maya profile" })).toHaveCount(
    0,
  );

  const instrumentFilter = page.getByLabel("Instrument");

  await expect(instrumentFilter).toHaveValue("all");
  await expect(
    instrumentFilter.getByRole("option", { name: "All instruments" }),
  ).toHaveCount(1);

  await instrumentFilter.selectOption("bass");
  await expect(sam).toBeVisible();

  await instrumentFilter.selectOption("guitar");
  await expect(sam).toHaveCount(0);
  await expect(page.getByText("No musicians play Guitar.")).toBeVisible();

  await page.getByRole("button", { name: "Clear filter" }).click();

  await expect(instrumentFilter).toHaveValue("all");
  await expect(sam).toBeVisible();
});
