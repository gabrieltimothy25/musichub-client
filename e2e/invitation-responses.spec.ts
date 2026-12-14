import { expect, test, type Page } from "@playwright/test";

async function enterAs(page: Page, musician: "Maya" | "Sam") {
  await page.goto("/");
  await page.getByRole("link", { name: `Continue as ${musician}` }).click();
  await expect(page).toHaveURL(/\/studios$/);
}

async function createStudio(page: Page, title: string) {
  await page.getByRole("button", { name: "New studio" }).click();
  await page.getByLabel("Song title").fill(title);
  await page.getByRole("button", { name: "Create studio" }).click();
  await expect(
    page.getByRole("link", { name: new RegExp(title) }),
  ).toBeVisible();
}

async function inviteSam(page: Page, studioTitle: string) {
  await page
    .getByRole("navigation", { name: "Main" })
    .getByRole("link", { name: "Musician directory" })
    .click();

  const sam = page.getByRole("listitem", { name: "Sam profile" });

  await sam.getByLabel("Studio").selectOption({ label: studioTitle });
  await sam.getByRole("button", { name: "Send invitation" }).click();
  await expect(
    page.getByText(`Invitation sent to Sam for ${studioTitle}.`),
  ).toBeVisible();
}

async function openNotifications(page: Page) {
  await page
    .getByRole("navigation", { name: "Main" })
    .getByRole("link", { name: "Notifications" })
    .click();
  await expect(
    page.getByRole("heading", { level: 1, name: "Notifications" }),
  ).toBeVisible();
}

async function openDirectory(page: Page) {
  await page
    .getByRole("navigation", { name: "Main" })
    .getByRole("link", { name: "Musician directory" })
    .click();
  await expect(
    page.getByRole("heading", { level: 1, name: "Musician directory" }),
  ).toBeVisible();
}

function invitationTo(page: Page, studioTitle: string) {
  return page.getByRole("listitem", { name: `Invitation to ${studioTitle}` });
}

test("a visitor without a musician is asked to choose one before notifications", async ({
  page,
}) => {
  await page.goto("/notifications");

  await expect(
    page.getByRole("heading", { level: 1, name: "Choose a musician" }),
  ).toBeVisible();

  await page.getByRole("link", { name: "Continue as Sam" }).click();

  await expect(page).toHaveURL(/\/notifications$/);
  await expect(
    page.getByRole("heading", { level: 1, name: "Notifications" }),
  ).toBeVisible();
});

test("Sam accepts Maya's invitation and joins Friday Demo", async ({
  page,
}) => {
  await enterAs(page, "Maya");

  await expect(
    page
      .getByRole("navigation", { name: "Main" })
      .getByRole("link", { name: "Notifications" }),
  ).toBeVisible();

  await createStudio(page, "Friday Demo");

  await page.getByRole("link", { name: /Friday Demo/ }).click();
  await expect(
    page.getByRole("heading", { level: 1, name: "Friday Demo" }),
  ).toBeVisible();

  const studioPath = new URL(page.url()).pathname;

  await inviteSam(page, "Friday Demo");

  await openNotifications(page);
  await expect(page.getByText("No pending invitations.")).toBeVisible();
  await expect(page.getByText(/invited you to Friday Demo/)).toHaveCount(0);

  await page.getByRole("button", { name: "Switch musician" }).click();
  await expect(page).toHaveURL(/\/$/);
  await page.getByRole("link", { name: "Continue as Sam" }).click();

  await openNotifications(page);

  const invitation = invitationTo(page, "Friday Demo");

  await expect(invitation).toHaveCount(1);
  await expect(
    invitation.getByText("Maya invited you to Friday Demo."),
  ).toBeVisible();

  await invitation.getByRole("button", { name: "Accept" }).click();

  await expect(invitationTo(page, "Friday Demo")).toHaveCount(0);
  await expect(page.getByRole("status")).toContainText(
    "You joined Friday Demo.",
  );

  const openStudio = page.getByRole("link", { name: "Open Friday Demo" });

  await expect(openStudio).toHaveAttribute("href", studioPath);
  await openStudio.click();

  await expect(
    page.getByRole("heading", { level: 1, name: "Friday Demo" }),
  ).toBeVisible();

  const members = page.getByRole("region", { name: "Members" });

  await expect(members.getByRole("listitem")).toHaveCount(2);
  await expect(
    members.getByRole("listitem").filter({ hasText: "Maya" }),
  ).toContainText("Owner");
  await expect(
    members.getByRole("listitem").filter({ hasText: "Sam" }),
  ).toContainText("Member");

  await page
    .getByRole("navigation", { name: "Main" })
    .getByRole("link", { name: "My Studios" })
    .click();

  await expect(page.getByText("1 studio")).toBeVisible();

  const joined = page.getByRole("region", { name: "Joined" });

  await expect(joined.getByRole("link", { name: /Friday Demo/ })).toBeVisible();
  await joined.getByRole("link", { name: /Friday Demo/ }).click();
  await expect(
    page.getByRole("heading", { level: 1, name: "Friday Demo" }),
  ).toBeVisible();

  await page.getByRole("button", { name: "Switch musician" }).click();
  await expect(page).toHaveURL(/\/$/);
  await page.getByRole("link", { name: "Continue as Maya" }).click();

  await expect(page.getByText("1 studio")).toBeVisible();

  const owned = page.getByRole("region", { name: "Owned" });

  await expect(owned.getByRole("link", { name: /Friday Demo/ })).toBeVisible();
  await expect(page.getByRole("region", { name: "Joined" })).toHaveCount(0);

  await owned.getByRole("link", { name: /Friday Demo/ }).click();
  await expect(page.getByRole("region", { name: "Members" })).toContainText(
    "Sam",
  );

  await openDirectory(page);
  await expect(
    page.getByRole("listitem", { name: "Sam profile" }),
  ).toContainText("Sam has already joined every studio you own.");
  await expect(
    page.getByRole("listitem", { name: "Sam profile" }).getByLabel("Studio"),
  ).toHaveCount(0);
});

async function goBackTo(page: Page, url: string) {
  for (let attempt = 0; attempt < 12; attempt += 1) {
    if (page.url() === url) {
      return;
    }

    const current = page.url();

    await page.evaluate(() => window.history.back());
    await expect.poll(() => page.url()).not.toBe(current);
  }

  expect(page.url()).toBe(url);
}

test("Sam declines the invitation and Friday Demo stays unavailable", async ({
  page,
}) => {
  await enterAs(page, "Maya");
  await createStudio(page, "Friday Demo");

  await page.getByRole("link", { name: /Friday Demo/ }).click();
  await expect(
    page.getByRole("heading", { level: 1, name: "Friday Demo" }),
  ).toBeVisible();

  const studioUrl = page.url();

  await inviteSam(page, "Friday Demo");

  await page.getByRole("button", { name: "Switch musician" }).click();
  await expect(page).toHaveURL(/\/$/);
  await page.getByRole("link", { name: "Continue as Sam" }).click();

  await openNotifications(page);

  const invitation = invitationTo(page, "Friday Demo");

  await expect(invitation).toBeVisible();
  await invitation.getByRole("button", { name: "Decline" }).click();

  await expect(invitationTo(page, "Friday Demo")).toHaveCount(0);
  await expect(page.getByRole("status")).toContainText(
    "You declined the invitation to Friday Demo.",
  );

  await page
    .getByRole("navigation", { name: "Main" })
    .getByRole("link", { name: "My Studios" })
    .click();

  await expect(page.getByText("0 studios")).toBeVisible();
  await expect(page.getByText("No studios yet.")).toBeVisible();
  await expect(page.getByRole("link", { name: /Friday Demo/ })).toHaveCount(0);

  await openNotifications(page);

  await expect(page.getByText("No pending invitations.")).toBeVisible();
  await expect(invitationTo(page, "Friday Demo")).toHaveCount(0);

  await goBackTo(page, studioUrl);

  await expect(
    page.getByRole("heading", { level: 1, name: "Studio not found." }),
  ).toBeVisible();
  await expect(page.getByText("Friday Demo")).toHaveCount(0);
});

test("Sam adds bass to Friday Demo and both musicians share the track", async ({
  page,
}) => {
  await enterAs(page, "Maya");
  await createStudio(page, "Friday Demo");
  await page.getByRole("link", { name: /Friday Demo/ }).click();

  const mayaTracks = page.getByRole("region", { name: "Tracks" });

  await mayaTracks.getByLabel("Instrument").selectOption("guitar");
  await mayaTracks.getByRole("button", { name: "Add track" }).click();

  const guitar = mayaTracks.getByRole("listitem", { name: "Guitar track" });

  await expect(guitar).toContainText("Contributed by Maya");

  await inviteSam(page, "Friday Demo");

  await page.getByRole("button", { name: "Switch musician" }).click();
  await page.getByRole("link", { name: "Continue as Sam" }).click();
  await openNotifications(page);
  await invitationTo(page, "Friday Demo")
    .getByRole("button", { name: "Accept" })
    .click();
  await page.getByRole("link", { name: "Open Friday Demo" }).click();

  const members = page.getByRole("region", { name: "Members" });

  await expect(members.getByRole("listitem")).toHaveCount(2);
  await expect(
    members.getByRole("listitem").filter({ hasText: "Maya" }),
  ).toContainText("Owner");
  await expect(
    members.getByRole("listitem").filter({ hasText: "Sam" }),
  ).toContainText("Member");

  const samTracks = page.getByRole("region", { name: "Tracks" });

  await expect(
    samTracks.getByRole("listitem", { name: "Guitar track" }),
  ).toContainText("Contributed by Maya");
  await expect(
    samTracks
      .getByRole("listitem", { name: "Guitar track" })
      .getByRole("button", { name: "Delete Guitar track" }),
  ).toHaveCount(0);

  await samTracks.getByLabel("Instrument").selectOption("bass");
  await samTracks.getByRole("button", { name: "Add track" }).click();
  await expect(samTracks.getByText("Adding Bass…")).toBeVisible();

  const samBass = samTracks.getByRole("listitem", { name: "Bass track" });

  await expect(samBass).toContainText("Contributed by Sam");
  await expect(
    samBass.getByRole("button", { name: "Delete Bass track" }),
  ).toBeVisible();

  await samTracks.getByRole("button", { name: "Play" }).click();
  await expect
    .poll(() =>
      samTracks
        .locator('audio[data-track-instrument="guitar"]')
        .evaluate((audio: HTMLAudioElement) => audio.paused),
    )
    .toBe(false);
  await expect
    .poll(() =>
      samTracks
        .locator('audio[data-track-instrument="bass"]')
        .evaluate((audio: HTMLAudioElement) => audio.paused),
    )
    .toBe(false);
  await samTracks.getByRole("button", { name: "Pause" }).click();

  await page.getByRole("button", { name: "Switch musician" }).click();
  await expect(page).toHaveURL(/\/$/);
  await page.getByRole("link", { name: "Continue as Maya" }).click();

  await page
    .getByRole("region", { name: "Owned" })
    .getByRole("link", { name: /Friday Demo/ })
    .click();

  const reopenedTracks = page.getByRole("region", { name: "Tracks" });
  const sharedBass = reopenedTracks.getByRole("listitem", {
    name: "Bass track",
  });
  const mayaGuitar = reopenedTracks.getByRole("listitem", {
    name: "Guitar track",
  });

  await expect(sharedBass).toContainText("Contributed by Sam");
  await expect(
    sharedBass.getByRole("button", { name: "Delete Bass track" }),
  ).toHaveCount(0);
  await expect(
    mayaGuitar.getByRole("button", { name: "Delete Guitar track" }),
  ).toBeVisible();

  await reopenedTracks.getByRole("button", { name: "Play" }).click();
  await expect
    .poll(() =>
      reopenedTracks
        .locator('audio[data-track-instrument="bass"]')
        .evaluate((audio: HTMLAudioElement) => audio.paused),
    )
    .toBe(false);
  await reopenedTracks.getByRole("button", { name: "Pause" }).click();

  await reopenedTracks
    .getByRole("button", { name: "Delete Guitar track" })
    .click();

  await expect(reopenedTracks.getByText("No tracks yet.")).toHaveCount(0);
  await expect(
    reopenedTracks.getByRole("listitem", { name: "Guitar track" }),
  ).toHaveCount(0);
  await expect(sharedBass).toBeVisible();

  await page.getByRole("button", { name: "Switch musician" }).click();
  await expect(page).toHaveURL(/\/$/);
  await page.getByRole("link", { name: "Continue as Sam" }).click();
  await expect(page).toHaveURL(/\/studios$/);
  await page
    .getByRole("region", { name: "Joined" })
    .getByRole("link", { name: /Friday Demo/ })
    .click();

  const samsReopenedTracks = page.getByRole("region", { name: "Tracks" });

  await expect(
    samsReopenedTracks.getByRole("button", { name: "Delete Bass track" }),
  ).toBeVisible();
  await samsReopenedTracks
    .getByRole("button", { name: "Delete Bass track" })
    .click();

  await expect(samsReopenedTracks.getByText("No tracks yet.")).toBeVisible();
});
