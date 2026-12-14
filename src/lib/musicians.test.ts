import { describe, expect, it } from "vitest";

import { directoryMusicians, musicians } from "./musicians";

describe("directoryMusicians", () => {
  it("lists every other musician when no instrument is chosen", () => {
    expect(
      directoryMusicians(musicians, {
        activeMusicianId: "maya",
        instrument: "all",
      }).map((musician) => musician.name),
    ).toEqual(["Sam"]);
  });

  it("keeps only musicians who play the chosen instrument", () => {
    expect(
      directoryMusicians(musicians, {
        activeMusicianId: "maya",
        instrument: "bass",
      }).map((musician) => musician.name),
    ).toEqual(["Sam"]);

    expect(
      directoryMusicians(musicians, {
        activeMusicianId: "maya",
        instrument: "guitar",
      }),
    ).toEqual([]);
  });
});
