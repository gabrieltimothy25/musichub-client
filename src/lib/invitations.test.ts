import { describe, expect, it } from "vitest";

import {
  addPendingInvitation,
  ownedStudiosForInvitation,
} from "./invitations";
import { type Studio } from "./studios";

const fridayDemo: Studio = {
  id: "friday-demo",
  title: "Friday Demo",
  ownerId: "maya",
};

const saturdayJam: Studio = {
  id: "saturday-jam",
  title: "Saturday Jam",
  ownerId: "maya",
};

const samsStudio: Studio = {
  id: "sams-studio",
  title: "Sam's Song",
  ownerId: "sam",
};

describe("ownedStudiosForInvitation", () => {
  it("separates studios already pending for the recipient from eligible ones", () => {
    const { pending, invitable } = ownedStudiosForInvitation(
      [fridayDemo, saturdayJam, samsStudio],
      [
        { id: "invite-1", studioId: "friday-demo", recipientId: "sam" },
        { id: "invite-duplicate", studioId: "friday-demo", recipientId: "sam" },
        { id: "invite-other", studioId: "saturday-jam", recipientId: "maya" },
      ],
      { ownerId: "maya", recipientId: "sam" },
    );

    expect(pending.map((studio) => studio.title)).toEqual(["Friday Demo"]);
    expect(invitable.map((studio) => studio.title)).toEqual(["Saturday Jam"]);
  });

  it("offers nothing when the owner has no studios", () => {
    const { pending, invitable } = ownedStudiosForInvitation(
      [samsStudio],
      [],
      { ownerId: "maya", recipientId: "sam" },
    );

    expect(pending).toEqual([]);
    expect(invitable).toEqual([]);
  });
});

describe("addPendingInvitation", () => {
  it("creates the first invitation for a studio and recipient", () => {
    const result = addPendingInvitation(
      [],
      { studioId: "friday-demo", recipientId: "sam" },
      "invite-1",
    );

    expect(result).toEqual({
      ok: true,
      invitation: {
        id: "invite-1",
        studioId: "friday-demo",
        recipientId: "sam",
      },
    });
  });

  it("rejects a second invitation for the same studio and recipient", () => {
    const result = addPendingInvitation(
      [{ id: "invite-1", studioId: "friday-demo", recipientId: "sam" }],
      { studioId: "friday-demo", recipientId: "sam" },
      "invite-2",
    );

    expect(result).toEqual({ ok: false, reason: "already-pending" });
  });
});
