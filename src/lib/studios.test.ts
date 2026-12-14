import { describe, expect, it } from "vitest";

import {
  addStudioMember,
  canOpenStudio,
  isStudioMember,
  type Studio,
} from "./studios";

const fridayDemo: Studio = {
  id: "friday-demo",
  title: "Friday Demo",
  ownerId: "maya",
  memberIds: ["sam"],
};

describe("canOpenStudio", () => {
  it("lets the owner and accepted members open a studio", () => {
    expect(canOpenStudio(fridayDemo, "maya")).toBe(true);
    expect(canOpenStudio(fridayDemo, "sam")).toBe(true);
  });

  it("keeps musicians without a membership out", () => {
    expect(canOpenStudio(fridayDemo, "alex")).toBe(false);
    expect(canOpenStudio({ ...fridayDemo, memberIds: [] }, "sam")).toBe(false);
  });
});

describe("addStudioMember", () => {
  it("adds a musician who accepted an invitation", () => {
    const joined = addStudioMember({ ...fridayDemo, memberIds: [] }, "sam");

    expect(joined.memberIds).toEqual(["sam"]);
    expect(isStudioMember(joined, "sam")).toBe(true);
  });

  it("never creates duplicate membership", () => {
    const joined = addStudioMember(fridayDemo, "sam");

    expect(joined.memberIds).toEqual(["sam"]);
  });

  it("does not list the owner as a member", () => {
    const joined = addStudioMember({ ...fridayDemo, memberIds: [] }, "maya");

    expect(joined.memberIds).toEqual([]);
  });
});
