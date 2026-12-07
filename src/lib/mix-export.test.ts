import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { simulateMixExport } from "./mix-export";

describe("simulateMixExport", () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("returns the demo download after the simulated export delay", async () => {
    const mixExport = simulateMixExport({ simulateFailure: false });

    await vi.advanceTimersByTimeAsync(999);
    expect(vi.getTimerCount()).toBe(1);

    await vi.advanceTimersByTimeAsync(1);

    await expect(mixExport).resolves.toEqual({
      ok: true,
      downloadUrl: "/audio/friday-demo-mix.mp3",
      fileName: "friday-demo-mix.mp3",
    });
  });

  it("returns a retryable failure without a download", async () => {
    const mixExport = simulateMixExport({ simulateFailure: true });

    await vi.advanceTimersByTimeAsync(1000);

    await expect(mixExport).resolves.toEqual({
      ok: false,
      message: "Export failed. Nothing was downloaded.",
    });
  });
});
