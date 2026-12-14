import { expect, test, type Page } from "@playwright/test";

async function openDirectory(page: Page) {
  await page
    .getByRole("navigation", { name: "Main" })
    .getByRole("link", { name: "Musician directory" })
    .click();
  await expect(
    page.getByRole("heading", { level: 1, name: "Musician directory" }),
  ).toBeVisible();
}

async function createStudio(page: Page, title: string) {
  await page.getByRole("button", { name: "New studio" }).click();
  await page.getByLabel("Song title").fill(title);
  await page.getByRole("button", { name: "Create studio" }).click();

  await expect(page.getByRole("link", { name: new RegExp(title) })).toBeVisible();
}

test("Maya is asked to create a studio before inviting Sam", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("link", { name: "Continue as Maya" }).click();

  await openDirectory(page);

  const sam = page.getByRole("listitem", { name: "Sam profile" });

  await expect(sam.getByText("Create a studio before inviting Sam.")).toBeVisible();
  await expect(
    sam.getByRole("link", { name: "Go to My Studios" }),
  ).toHaveAttribute("href", "/studios");
  await expect(
    sam.getByRole("button", { name: "Send invitation" }),
  ).toHaveCount(0);
});

test("Maya invites Sam to Friday Demo and the invitation stays pending", async ({
  page,
}) => {
  await page.goto("/");
  await page.getByRole("link", { name: "Continue as Maya" }).click();

  await createStudio(page, "Friday Demo");
  await createStudio(page, "Saturday Jam");

  await openDirectory(page);

  const sam = page.getByRole("listitem", { name: "Sam profile" });
  const studioSelect = sam.getByLabel("Studio");

  await expect(
    studioSelect.getByRole("option", { name: "Friday Demo" }),
  ).toHaveCount(1);

  await studioSelect.selectOption({ label: "Friday Demo" });
  await sam.getByRole("button", { name: "Send invitation" }).click();

  await expect(
    page.getByText("Invitation sent to Sam for Friday Demo."),
  ).toBeVisible();
  await expect(
    sam.getByText("Invitation pending for Friday Demo"),
  ).toBeVisible();
  await expect(
    studioSelect.getByRole("option", { name: "Friday Demo" }),
  ).toHaveCount(0);
  await expect(
    studioSelect.getByRole("option", { name: "Saturday Jam" }),
  ).toHaveCount(1);

  await page
    .getByRole("navigation", { name: "Main" })
    .getByRole("link", { name: "My Studios" })
    .click();
  await openDirectory(page);

  const reopenedSam = page.getByRole("listitem", { name: "Sam profile" });

  await expect(
    reopenedSam.getByText("Invitation pending for Friday Demo"),
  ).toBeVisible();
  await expect(
    reopenedSam.getByLabel("Studio").getByRole("option", { name: "Friday Demo" }),
  ).toHaveCount(0);
  await expect(
    reopenedSam.getByLabel("Studio").getByRole("option", { name: "Saturday Jam" }),
  ).toHaveCount(1);

  await reopenedSam
    .getByLabel("Studio")
    .selectOption({ label: "Saturday Jam" });
  await reopenedSam.getByRole("button", { name: "Send invitation" }).click();

  await expect(
    page.getByText("Invitation sent to Sam for Saturday Jam."),
  ).toBeVisible();
  await expect(
    reopenedSam.getByText("Invitation pending for Friday Demo"),
  ).toBeVisible();
  await expect(
    reopenedSam.getByText("Invitation pending for Saturday Jam"),
  ).toBeVisible();
  await expect(
    reopenedSam.getByRole("button", { name: "Send invitation" }),
  ).toHaveCount(0);
  await expect(
    page.getByText("Create a studio before inviting Sam."),
  ).toHaveCount(0);
});

test("a pending invitation does not grant Sam access to Friday Demo", async ({
  page,
}) => {
  await page.goto("/");
  await page.getByRole("link", { name: "Continue as Maya" }).click();

  await createStudio(page, "Friday Demo");
  await page.getByRole("link", { name: /Friday Demo/ }).click();
  await expect(
    page.getByRole("heading", { level: 1, name: "Friday Demo" }),
  ).toBeVisible();

  const studioUrl = page.url();

  await openDirectory(page);
  await page
    .getByRole("listitem", { name: "Sam profile" })
    .getByRole("button", { name: "Send invitation" })
    .click();
  await expect(
    page.getByText("Invitation sent to Sam for Friday Demo."),
  ).toBeVisible();

  await page.getByRole("button", { name: "Switch musician" }).click();
  await expect(page).toHaveURL(/\/$/);
  await page.getByRole("link", { name: "Continue as Sam" }).click();

  await expect(page).toHaveURL(/\/studios$/);
  await expect(page.getByText("0 studios")).toBeVisible();
  await expect(page.getByRole("link", { name: /Friday Demo/ })).toHaveCount(0);

  await page.goBack();
  await expect(page).toHaveURL(/\/$/);
  await page.goBack();
  await expect(page).toHaveURL(/\/musicians$/);
  await page.goBack();
  await expect(page).toHaveURL(studioUrl);
  await expect(
    page.getByRole("heading", { level: 1, name: "Studio not found." }),
  ).toBeVisible();
  await expect(page.getByText("Friday Demo")).toHaveCount(0);

  await page.getByRole("button", { name: "Switch musician" }).click();
  await expect(page).toHaveURL(/\/$/);
  await page.getByRole("link", { name: "Continue as Maya" }).click();

  await openDirectory(page);
  await expect(
    page
      .getByRole("listitem", { name: "Sam profile" })
      .getByText("Invitation pending for Friday Demo"),
  ).toBeVisible();
});
