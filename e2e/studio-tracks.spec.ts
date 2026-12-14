import { readFile } from "node:fs/promises";

import { expect, test, type Page } from "@playwright/test";

import { getInstrumentLabel } from "../src/lib/tracks";

async function openFridayDemo(page: Page) {
  await page.goto("/");
  await page.getByRole("link", { name: "Continue as Maya" }).click();
  await page.getByRole("button", { name: "New studio" }).click();
  await page.getByLabel("Song title").fill("Friday Demo");
  await page.getByRole("button", { name: "Create studio" }).click();
  await page.getByRole("link", { name: /Friday Demo/ }).click();
  await expect(
    page.getByRole("heading", { level: 1, name: "Friday Demo" }),
  ).toBeVisible();
}

test("Maya adds guitar and bass parts to Friday Demo", async ({ page }) => {
  await openFridayDemo(page);

  const tracks = page.getByRole("region", { name: "Tracks" });

  await expect(tracks.getByText("No tracks yet.")).toBeVisible();
  await expect(tracks.getByRole("button", { name: "Play" })).toBeDisabled();

  await tracks.getByLabel("Instrument").selectOption("guitar");
  await tracks.getByRole("button", { name: "Add track" }).click();

  await expect(tracks.getByText("Adding Guitar…")).toBeVisible();

  const guitarTrack = tracks.getByRole("listitem", { name: "Guitar track" });
  await expect(guitarTrack).toBeVisible();
  await expect(guitarTrack).toContainText("Guitar");
  await expect(guitarTrack).toContainText("Maya");
  await expect(guitarTrack.locator("audio")).toHaveAttribute(
    "src",
    "/audio/guitar.mp3",
  );

  await tracks.getByLabel("Instrument").selectOption("bass");
  await tracks.getByRole("button", { name: "Add track" }).click();

  await expect(tracks.getByText("Adding Bass…")).toBeVisible();

  const bassTrack = tracks.getByRole("listitem", { name: "Bass track" });
  await expect(bassTrack).toBeVisible();
  await expect(bassTrack).toContainText("Bass");
  await expect(bassTrack).toContainText("Maya");
  await expect(bassTrack.locator("audio")).toHaveAttribute(
    "src",
    "/audio/bass.mp3",
  );

  await expect(tracks.getByRole("listitem")).toHaveCount(2);
  await expect(tracks.getByRole("button", { name: "Play" })).toBeEnabled();
});

test("a simulated upload failure can be retried without duplicating the track", async ({
  page,
}) => {
  await openFridayDemo(page);

  const tracks = page.getByRole("region", { name: "Tracks" });

  await tracks.getByLabel("Instrument").selectOption("bass");
  await tracks.getByLabel("Simulate a failed upload").check();
  await tracks.getByRole("button", { name: "Add track" }).click();

  await expect(tracks.getByText("Adding Bass…")).toBeVisible();
  await expect(tracks.getByRole("alert")).toContainText(
    "Upload failed. No track was added.",
  );
  await expect(tracks.getByRole("listitem")).toHaveCount(0);
  await expect(tracks.getByText("No tracks yet.")).toBeVisible();

  await tracks.getByRole("button", { name: "Retry" }).click();

  await expect(
    tracks.getByRole("listitem", { name: "Bass track" }),
  ).toBeVisible();
  await expect(tracks.getByRole("listitem")).toHaveCount(1);
  await expect(tracks.getByRole("alert")).toHaveCount(0);
});

async function enterAs(page: Page, musician: "Maya" | "Sam") {
  await page.goto("/");
  await page.getByRole("link", { name: `Continue as ${musician}` }).click();
}

async function createAndOpenStudio(page: Page, title: string) {
  await page.getByRole("button", { name: "New studio" }).click();
  await page.getByLabel("Song title").fill(title);
  await page.getByRole("button", { name: "Create studio" }).click();
  await page.getByRole("link", { name: new RegExp(title) }).click();
  await expect(
    page.getByRole("heading", { level: 1, name: title }),
  ).toBeVisible();
}

test("Sam's contribution survives a musician switch with a fresh preview", async ({
  page,
}) => {
  await enterAs(page, "Sam");
  await createAndOpenStudio(page, "Sam Session");

  const tracks = page.getByRole("region", { name: "Tracks" });

  await tracks.getByLabel("Instrument").selectOption("bass");
  await tracks.getByRole("button", { name: "Add track" }).click();

  const bassTrack = tracks.getByRole("listitem", { name: "Bass track" });

  await expect(bassTrack).toBeVisible();
  await expect(bassTrack).toContainText("Sam");
  await expect(
    bassTrack.getByRole("button", { name: "Delete Bass track" }),
  ).toBeVisible();

  const bassAudio = tracks.locator('audio[data-track-instrument="bass"]');

  await tracks.getByRole("button", { name: "Play" }).click();

  await expect
    .poll(() => bassAudio.evaluate((audio: HTMLAudioElement) => audio.paused))
    .toBe(false);

  const playingBass = await bassAudio.elementHandle();

  expect(playingBass).not.toBeNull();

  const exportRegion = page.getByRole("region", { name: "Export mix" });

  await tracks.getByLabel("Bass volume").fill("35");
  await tracks.getByLabel("Bass pan").fill("-40");
  await exportRegion.getByRole("button", { name: "Export mix" }).click();

  await expect(
    exportRegion.getByRole("link", { name: "Download friday-demo-mix.mp3" }),
  ).toBeVisible();

  await tracks.getByRole("button", { name: "Mute Bass" }).click();

  await page.getByRole("button", { name: "Switch musician" }).click();

  await expect(page).toHaveURL(/\/$/);
  await expect
    .poll(() => playingBass?.evaluate((audio: HTMLAudioElement) => audio.paused))
    .toBe(true);

  await page.getByRole("link", { name: "Continue as Maya" }).click();

  await expect(page).toHaveURL(/\/studios$/);
  await expect(page.getByText("0 studios")).toBeVisible();
  await expect(page.getByText("No studios yet.")).toBeVisible();
  await expect(page.getByRole("link", { name: /Sam Session/ })).toHaveCount(0);

  await page.getByRole("button", { name: "Switch musician" }).click();

  await expect(page).toHaveURL(/\/$/);
  await page.getByRole("link", { name: "Continue as Sam" }).click();

  await expect(page.getByText("1 studio")).toBeVisible();
  await page.getByRole("link", { name: /Sam Session/ }).click();

  const reopened = page.getByRole("region", { name: "Tracks" });
  const reopenedBass = reopened.getByRole("listitem", { name: "Bass track" });

  await expect(reopenedBass).toBeVisible();
  await expect(reopenedBass).toContainText("Sam");
  await expect(reopened.getByTestId("transport-position")).toHaveText(
    "0:00 / 0:08",
  );
  await expect(reopened.getByLabel("Bass volume")).toHaveValue("80");
  await expect(reopened.getByLabel("Bass pan")).toHaveValue("0");
  await expect(reopened.getByRole("button", { name: "Mute Bass" })).toBeVisible();

  const reopenedExport = page.getByRole("region", { name: "Export mix" });

  await expect(
    reopenedExport.getByRole("link", { name: "Download friday-demo-mix.mp3" }),
  ).toHaveCount(0);
  await expect(
    reopenedExport.getByRole("button", { name: "Export mix" }),
  ).toBeEnabled();

  await reopened.getByRole("button", { name: "Delete Bass track" }).click();

  await expect(reopened.getByText("No tracks yet.")).toBeVisible();
});

test("switching musicians while an upload is pending keeps it with the original studio", async ({
  page,
}) => {
  await enterAs(page, "Sam");
  await createAndOpenStudio(page, "Pending Session");

  const tracks = page.getByRole("region", { name: "Tracks" });

  await tracks.getByLabel("Instrument").selectOption("bass");
  await tracks.getByRole("button", { name: "Add track" }).click();

  await expect(tracks.getByText("Adding Bass…")).toBeVisible();

  await page.getByRole("button", { name: "Switch musician" }).click();

  await expect(page).toHaveURL(/\/$/);
  await page.getByRole("link", { name: "Continue as Maya" }).click();

  await expect(page).toHaveURL(/\/studios$/);
  await expect(page.getByText("0 studios")).toBeVisible();
  await expect(page.getByRole("link", { name: /Pending Session/ })).toHaveCount(0);

  await page.getByRole("button", { name: "Switch musician" }).click();

  await expect(page).toHaveURL(/\/$/);
  await page.getByRole("link", { name: "Continue as Sam" }).click();

  await expect(page.getByText("1 studio")).toBeVisible();
  await page.getByRole("link", { name: /Pending Session/ }).click();

  const reopened = page.getByRole("region", { name: "Tracks" });
  const bassTrack = reopened.getByRole("listitem", { name: "Bass track" });

  await expect(bassTrack).toBeVisible();
  await expect(bassTrack).toContainText("Sam");
  await expect(
    bassTrack.getByRole("button", { name: "Delete Bass track" }),
  ).toBeVisible();
});

async function addTrack(page: Page, instrument: "guitar" | "bass") {
  const tracks = page.getByRole("region", { name: "Tracks" });
  const label = getInstrumentLabel(instrument);

  await tracks.getByLabel("Instrument").selectOption(instrument);
  await tracks.getByRole("button", { name: "Add track" }).click();
  await expect(
    tracks.getByRole("listitem", { name: `${label} track` }),
  ).toBeVisible();
}

test("Maya plays, pauses, resumes, and stops both tracks together", async ({
  page,
}) => {
  await openFridayDemo(page);
  await addTrack(page, "guitar");
  await addTrack(page, "bass");

  const tracks = page.getByRole("region", { name: "Tracks" });
  const guitar = tracks.locator('audio[data-track-instrument="guitar"]');
  const bass = tracks.locator('audio[data-track-instrument="bass"]');
  const play = tracks.getByRole("button", { name: "Play" });
  const pause = tracks.getByRole("button", { name: "Pause" });
  const stop = tracks.getByRole("button", { name: "Stop" });
  const position = tracks.getByTestId("transport-position");

  await expect(position).toHaveText("0:00 / 0:08");
  await expect(pause).toBeDisabled();
  await expect(stop).toBeDisabled();

  await play.click();

  await expect(play).toBeDisabled();
  await expect(pause).toBeEnabled();
  await expect
    .poll(() => guitar.evaluate((audio: HTMLAudioElement) => audio.paused))
    .toBe(false);
  await expect
    .poll(() => bass.evaluate((audio: HTMLAudioElement) => audio.paused))
    .toBe(false);
  await expect
    .poll(async () => {
      const guitarTime = await guitar.evaluate(
        (audio: HTMLAudioElement) => audio.currentTime,
      );
      const bassTime = await bass.evaluate(
        (audio: HTMLAudioElement) => audio.currentTime,
      );

      return Math.abs(guitarTime - bassTime);
    })
    .toBeLessThan(0.2);
  await expect
    .poll(() => guitar.evaluate((audio: HTMLAudioElement) => audio.currentTime))
    .toBeGreaterThan(0.2);
  await expect(position).toHaveText("0:01 / 0:08");

  await pause.click();

  const heldPosition = await guitar.evaluate(
    (audio: HTMLAudioElement) => audio.currentTime,
  );

  await expect(pause).toBeDisabled();
  await expect(stop).toBeEnabled();
  await page.waitForTimeout(300);
  await expect
    .poll(() => guitar.evaluate((audio: HTMLAudioElement) => audio.currentTime))
    .toBeCloseTo(heldPosition, 1);
  await expect(position).not.toHaveText("0:00 / 0:08");

  await play.click();

  await expect
    .poll(() => guitar.evaluate((audio: HTMLAudioElement) => audio.currentTime))
    .toBeGreaterThan(heldPosition);

  await stop.click();

  await expect
    .poll(() => guitar.evaluate((audio: HTMLAudioElement) => audio.currentTime))
    .toBe(0);
  await expect
    .poll(() => bass.evaluate((audio: HTMLAudioElement) => audio.currentTime))
    .toBe(0);
  await expect
    .poll(() => guitar.evaluate((audio: HTMLAudioElement) => audio.paused))
    .toBe(true);
  await expect(play).toBeEnabled();
  await expect(position).toHaveText("0:00 / 0:08");
});

test("mixer changes affect the audio that is playing", async ({ page }) => {
  await page.addInitScript(() => {
    const audioWindow = window as unknown as {
      AudioContext: typeof AudioContext;
      __panners?: StereoPannerNode[];
    };
    const OriginalAudioContext = audioWindow.AudioContext;
    const originalCreateStereoPanner =
      OriginalAudioContext.prototype.createStereoPanner;

    audioWindow.__panners = [];
    OriginalAudioContext.prototype.createStereoPanner = function (
      this: AudioContext,
    ) {
      const panner = originalCreateStereoPanner.call(this);
      audioWindow.__panners?.push(panner);
      return panner;
    };
  });

  await openFridayDemo(page);
  await addTrack(page, "guitar");

  const tracks = page.getByRole("region", { name: "Tracks" });
  const guitar = tracks.locator('audio[data-track-instrument="guitar"]');
  const play = tracks.getByRole("button", { name: "Play" });

  await play.click();
  await expect
    .poll(() => guitar.evaluate((audio: HTMLAudioElement) => audio.paused))
    .toBe(false);

  await tracks.getByLabel("Guitar volume").fill("30");

  await expect
    .poll(() => guitar.evaluate((audio: HTMLAudioElement) => audio.volume))
    .toBeCloseTo(0.3, 2);

  await tracks.getByRole("button", { name: "Mute Guitar" }).click();

  await expect
    .poll(() => guitar.evaluate((audio: HTMLAudioElement) => audio.muted))
    .toBe(true);

  await tracks.getByRole("button", { name: "Unmute Guitar" }).click();

  await expect
    .poll(() => guitar.evaluate((audio: HTMLAudioElement) => audio.muted))
    .toBe(false);
  await expect
    .poll(() => guitar.evaluate((audio: HTMLAudioElement) => audio.volume))
    .toBeCloseTo(0.3, 2);

  await tracks.getByLabel("Guitar pan").fill("-60");

  await expect
    .poll(() =>
      page.evaluate(() => {
        const audioWindow = window as unknown as {
          __panners?: StereoPannerNode[];
        };

        return audioWindow.__panners?.[0]?.pan.value ?? null;
      }),
    )
    .toBeCloseTo(-0.6, 2);

  await expect
    .poll(() => guitar.evaluate((audio: HTMLAudioElement) => audio.paused))
    .toBe(false);
});

test("returning to My Studios stops playback and the tracks survive reopening", async ({
  page,
}) => {
  await openFridayDemo(page);
  await addTrack(page, "guitar");
  await addTrack(page, "bass");

  const tracks = page.getByRole("region", { name: "Tracks" });
  const guitar = tracks.locator('audio[data-track-instrument="guitar"]');

  await tracks.getByRole("button", { name: "Play" }).click();
  await expect
    .poll(() => guitar.evaluate((audio: HTMLAudioElement) => audio.paused))
    .toBe(false);

  await page
    .getByRole("navigation", { name: "Main" })
    .getByRole("link", { name: "My Studios" })
    .click();

  await expect(page).toHaveURL(/\/studios$/);
  await expect(page.locator("audio")).toHaveCount(0);

  await page.getByRole("link", { name: /Friday Demo/ }).click();

  const reopened = page.getByRole("region", { name: "Tracks" });

  await expect(reopened.getByRole("listitem")).toHaveCount(2);
  await expect(
    reopened.getByRole("listitem", { name: "Guitar track" }),
  ).toBeVisible();
  await expect(
    reopened.getByRole("listitem", { name: "Bass track" }),
  ).toBeVisible();
  await expect(reopened.getByTestId("transport-position")).toHaveText(
    "0:00 / 0:08",
  );
  await expect
    .poll(() =>
      reopened
        .locator('audio[data-track-instrument="guitar"]')
        .evaluate((audio: HTMLAudioElement) => audio.paused),
    )
    .toBe(true);
});

test("deleting a playing track silences it and leaves the other track playing", async ({
  page,
}) => {
  await openFridayDemo(page);
  await addTrack(page, "guitar");
  await addTrack(page, "bass");

  const tracks = page.getByRole("region", { name: "Tracks" });
  const guitar = tracks.locator('audio[data-track-instrument="guitar"]');
  const bass = tracks.locator('audio[data-track-instrument="bass"]');
  const play = tracks.getByRole("button", { name: "Play" });
  const pause = tracks.getByRole("button", { name: "Pause" });

  await play.click();

  await expect
    .poll(() => bass.evaluate((audio: HTMLAudioElement) => audio.paused))
    .toBe(false);
  await expect
    .poll(() => bass.evaluate((audio: HTMLAudioElement) => audio.currentTime))
    .toBeGreaterThan(0.2);

  const removedGuitar = await guitar.elementHandle();
  expect(removedGuitar).not.toBeNull();

  const bassTimeBeforeDelete = await bass.evaluate(
    (audio: HTMLAudioElement) => audio.currentTime,
  );

  await tracks.getByRole("button", { name: "Delete Guitar track" }).click();

  await expect(
    tracks.getByRole("listitem", { name: "Guitar track" }),
  ).toHaveCount(0);
  await expect(
    tracks.getByRole("listitem", { name: "Bass track" }),
  ).toBeVisible();

  await expect
    .poll(() => removedGuitar?.evaluate((audio: HTMLAudioElement) => audio.paused))
    .toBe(true);
  await expect
    .poll(() => bass.evaluate((audio: HTMLAudioElement) => audio.paused))
    .toBe(false);
  await expect
    .poll(() => bass.evaluate((audio: HTMLAudioElement) => audio.currentTime))
    .toBeGreaterThan(bassTimeBeforeDelete);

  await expect(play).toBeDisabled();
  await expect(pause).toBeEnabled();

  await page
    .getByRole("navigation", { name: "Main" })
    .getByRole("link", { name: "My Studios" })
    .click();

  await expect(page).toHaveURL(/\/studios$/);
  await page.getByRole("link", { name: /Friday Demo/ }).click();

  const reopened = page.getByRole("region", { name: "Tracks" });

  await expect(reopened.getByRole("listitem")).toHaveCount(1);
  await expect(
    reopened.getByRole("listitem", { name: "Bass track" }),
  ).toBeVisible();
  await expect(
    reopened.getByRole("listitem", { name: "Guitar track" }),
  ).toHaveCount(0);
  await expect(reopened.getByTestId("transport-position")).toHaveText(
    "0:00 / 0:08",
  );
});

test("deleting the last track resets the transport and a new track starts from zero", async ({
  page,
}) => {
  await openFridayDemo(page);
  await addTrack(page, "guitar");

  const tracks = page.getByRole("region", { name: "Tracks" });
  const guitar = tracks.locator('audio[data-track-instrument="guitar"]');
  const play = tracks.getByRole("button", { name: "Play" });
  const pause = tracks.getByRole("button", { name: "Pause" });
  const stop = tracks.getByRole("button", { name: "Stop" });
  const position = tracks.getByTestId("transport-position");

  await play.click();
  await expect
    .poll(() => guitar.evaluate((audio: HTMLAudioElement) => audio.currentTime))
    .toBeGreaterThan(1.5);

  await tracks.getByRole("button", { name: "Delete Guitar track" }).click();

  await expect(tracks.getByText("No tracks yet.")).toBeVisible();
  await expect(position).toHaveText("0:00 / 0:00");
  await expect(play).toBeDisabled();
  await expect(pause).toBeDisabled();
  await expect(stop).toBeDisabled();

  await addTrack(page, "bass");

  const bass = tracks.locator('audio[data-track-instrument="bass"]');

  await expect(position).toHaveText("0:00 / 0:08");
  await expect(play).toBeEnabled();

  await play.click();
  await expect
    .poll(() => bass.evaluate((audio: HTMLAudioElement) => audio.paused))
    .toBe(false);

  const startedAt = await bass.evaluate(
    (audio: HTMLAudioElement) => audio.currentTime,
  );

  expect(startedAt).toBeLessThan(1);
});

test("Maya exports a demo mix and downloads a nonempty MP3", async ({
  page,
}) => {
  await openFridayDemo(page);
  await addTrack(page, "guitar");
  await addTrack(page, "bass");

  const tracks = page.getByRole("region", { name: "Tracks" });
  const exportRegion = page.getByRole("region", { name: "Export mix" });
  const exportButton = exportRegion.getByRole("button", { name: "Export mix" });
  const unavailable = exportRegion.getByText(
    "Export needs at least one unmuted track with volume above zero.",
  );
  const downloadLink = exportRegion.getByRole("link", {
    name: "Download friday-demo-mix.mp3",
  });

  await expect(exportButton).toBeEnabled();
  await exportButton.click();

  await expect(exportRegion.getByRole("status")).toHaveText(
    "Exporting mix…",
  );
  await expect(exportButton).toBeDisabled();

  await tracks.getByRole("button", { name: "Mute Guitar" }).click();
  await tracks.getByRole("button", { name: "Mute Bass" }).click();

  await expect(exportButton).toBeDisabled();
  await expect(unavailable).toBeVisible();

  await expect(downloadLink).toBeVisible();

  const [download] = await Promise.all([
    page.waitForEvent("download"),
    downloadLink.click(),
  ]);

  expect(download.suggestedFilename()).toBe("friday-demo-mix.mp3");
  expect(await download.failure()).toBeNull();

  const downloadPath = await download.path();

  expect(downloadPath).not.toBeNull();

  const contents = await readFile(downloadPath!);

  expect(contents.byteLength).toBeGreaterThan(1000);
  expect(contents.subarray(0, 3).toString("latin1")).toBe("ID3");

  await page
    .getByRole("navigation", { name: "Main" })
    .getByRole("link", { name: "My Studios" })
    .click();

  await expect(page).toHaveURL(/\/studios$/);
  await page.getByRole("link", { name: /Friday Demo/ }).click();

  const reopenedExport = page.getByRole("region", { name: "Export mix" });

  await expect(
    reopenedExport.getByRole("link", { name: "Download friday-demo-mix.mp3" }),
  ).toHaveCount(0);
  await expect(
    reopenedExport.getByRole("button", { name: "Export mix" }),
  ).toBeEnabled();
});

test("a simulated export failure can be retried after unmuting an audible track", async ({
  page,
}) => {
  await openFridayDemo(page);
  await addTrack(page, "guitar");

  const tracks = page.getByRole("region", { name: "Tracks" });
  const exportRegion = page.getByRole("region", { name: "Export mix" });
  const unavailable = exportRegion.getByText(
    "Export needs at least one unmuted track with volume above zero.",
  );
  const retry = exportRegion.getByRole("button", { name: "Retry" });

  await exportRegion.getByLabel("Simulate an export failure").check();
  await exportRegion.getByRole("button", { name: "Export mix" }).click();

  await expect(exportRegion.getByRole("status")).toHaveText(
    "Exporting mix…",
  );
  await expect(exportRegion.getByRole("alert")).toContainText(
    "Export failed. Nothing was downloaded.",
  );
  await expect(exportRegion.getByRole("link")).toHaveCount(0);
  await expect(retry).toBeEnabled();

  await tracks.getByRole("button", { name: "Mute Guitar" }).click();

  await expect(unavailable).toBeVisible();
  await expect(
    exportRegion.getByRole("button", { name: "Export mix" }),
  ).toBeDisabled();
  await expect(retry).toBeDisabled();

  await tracks.getByRole("button", { name: "Unmute Guitar" }).click();

  await expect(retry).toBeEnabled();
  await retry.click();

  await expect(exportRegion.getByRole("status")).toHaveText(
    "Exporting mix…",
  );
  await expect(
    exportRegion.getByRole("link", { name: "Download friday-demo-mix.mp3" }),
  ).toBeVisible();

  await expect(
    exportRegion.getByLabel("Simulate an export failure"),
  ).not.toBeChecked();
  await expect(exportRegion.getByRole("alert")).toHaveCount(0);
});

test("export availability follows the current volume and mute settings", async ({
  page,
}) => {
  await openFridayDemo(page);
  await addTrack(page, "guitar");

  const tracks = page.getByRole("region", { name: "Tracks" });
  const exportRegion = page.getByRole("region", { name: "Export mix" });
  const exportButton = exportRegion.getByRole("button", { name: "Export mix" });
  const unavailable = exportRegion.getByText(
    "Export needs at least one unmuted track with volume above zero.",
  );
  const volume = tracks.getByLabel("Guitar volume");

  await expect(exportButton).toBeEnabled();

  await volume.fill("0");

  await expect(exportButton).toBeDisabled();
  await expect(unavailable).toBeVisible();

  await volume.fill("40");

  await expect(exportButton).toBeEnabled();
  await expect(unavailable).toHaveCount(0);

  await tracks.getByRole("button", { name: "Mute Guitar" }).click();

  await expect(exportButton).toBeDisabled();
  await expect(unavailable).toBeVisible();

  await tracks.getByRole("button", { name: "Unmute Guitar" }).click();

  await expect(exportButton).toBeEnabled();
});

test("deleting the last audible track disables export until another track is audible", async ({
  page,
}) => {
  await openFridayDemo(page);
  await addTrack(page, "guitar");
  await addTrack(page, "bass");

  const tracks = page.getByRole("region", { name: "Tracks" });
  const exportRegion = page.getByRole("region", { name: "Export mix" });
  const exportButton = exportRegion.getByRole("button", { name: "Export mix" });
  const unavailable = exportRegion.getByText(
    "Export needs at least one unmuted track with volume above zero.",
  );

  await tracks.getByRole("button", { name: "Mute Guitar" }).click();

  await expect(exportButton).toBeEnabled();

  await tracks.getByRole("button", { name: "Delete Bass track" }).click();

  await expect(exportButton).toBeDisabled();
  await expect(unavailable).toBeVisible();

  await tracks.getByRole("button", { name: "Unmute Guitar" }).click();

  await expect(exportButton).toBeEnabled();
  await expect(unavailable).toHaveCount(0);

  await tracks.getByRole("button", { name: "Delete Guitar track" }).click();

  await expect(tracks.getByText("No tracks yet.")).toBeVisible();
  await expect(exportButton).toBeDisabled();
  await expect(unavailable).toBeVisible();
});

test("a playback failure shows an actionable error instead of appearing to play", async ({
  page,
}) => {
  await page.addInitScript(() => {
    HTMLMediaElement.prototype.play = () =>
      Promise.reject(new DOMException("Playback blocked", "NotAllowedError"));
  });

  await openFridayDemo(page);
  await addTrack(page, "guitar");

  const tracks = page.getByRole("region", { name: "Tracks" });
  const play = tracks.getByRole("button", { name: "Play" });

  await play.click();

  await expect(tracks.getByRole("alert")).toContainText(
    "Playback couldn’t start. Try again.",
  );
  await expect(play).toBeEnabled();
  await expect(tracks.getByRole("button", { name: "Pause" })).toBeDisabled();
  await expect(tracks.getByTestId("transport-position")).toHaveText(
    "0:00 / 0:08",
  );
});
