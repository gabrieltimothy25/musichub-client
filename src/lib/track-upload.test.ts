import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { simulateTrackUpload } from "./track-upload";

describe("simulateTrackUpload", () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("returns the track after the simulated upload delay", async () => {
    const upload = simulateTrackUpload({
      studioId: "studio-1",
      instrument: "guitar",
      contributorId: "maya",
      simulateFailure: false,
    });

    await vi.advanceTimersByTimeAsync(699);
    expect(vi.getTimerCount()).toBe(1);

    await vi.advanceTimersByTimeAsync(1);

    const result = await upload;

    expect(result.ok).toBe(true);

    if (result.ok) {
      expect(result.track).toMatchObject({
        studioId: "studio-1",
        instrument: "guitar",
        contributorId: "maya",
      });
      expect(result.track.id).not.toBe("");
    }
  });

  it("returns a retryable failure without a track", async () => {
    const upload = simulateTrackUpload({
      studioId: "studio-1",
      instrument: "bass",
      contributorId: "maya",
      simulateFailure: true,
    });

    await vi.advanceTimersByTimeAsync(700);

    await expect(upload).resolves.toEqual({
      ok: false,
      message: "Upload failed. No track was added.",
    });
  });
});
