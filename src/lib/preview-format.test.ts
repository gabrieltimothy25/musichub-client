import { describe, expect, it } from "vitest";

import { formatPan, formatTime } from "./preview-format";

describe("formatTime", () => {
  it("formats whole seconds as minutes and padded seconds", () => {
    expect(formatTime(0)).toBe("0:00");
    expect(formatTime(65)).toBe("1:05");
  });

  it("floors partial seconds and never shows a negative time", () => {
    expect(formatTime(59.9)).toBe("0:59");
    expect(formatTime(-1)).toBe("0:00");
  });
});

describe("formatPan", () => {
  it("describes the centre and both sides", () => {
    expect(formatPan(0)).toBe("Center");
    expect(formatPan(-0.6)).toBe("60% left");
    expect(formatPan(0.5)).toBe("50% right");
  });
});
