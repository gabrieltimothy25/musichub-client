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
