import { isStudioOwnedBy, type Studio } from "~/lib/studios";

export type Invitation = {
  id: string;
  studioId: string;
  recipientId: string;
};

export type InviteResult =
  | { ok: true; invitation: Invitation }
  | { ok: false; reason: "already-pending" };

export function hasPendingInvitation(
  invitations: Invitation[],
  studioId: string,
  recipientId: string,
) {
  return invitations.some(
    (invitation) =>
      invitation.studioId === studioId &&
      invitation.recipientId === recipientId,
  );
}

/**
 * Creates the pending invitation for a studio and recipient, unless one is
 * already pending for that pairing.
 */
export function addPendingInvitation(
  invitations: Invitation[],
  invitation: Omit<Invitation, "id">,
  id: string,
): InviteResult {
  if (
    hasPendingInvitation(invitations, invitation.studioId, invitation.recipientId)
  ) {
    return { ok: false, reason: "already-pending" };
  }

  return { ok: true, invitation: { id, ...invitation } };
}

/**
 * Splits the studios an owner can invite from into those already pending for
 * the recipient and those still eligible.
 */
export function ownedStudiosForInvitation(
  studios: Studio[],
  invitations: Invitation[],
  { ownerId, recipientId }: { ownerId: string; recipientId: string },
) {
  const owned = studios.filter((studio) => isStudioOwnedBy(studio, ownerId));

  return {
    pending: owned.filter((studio) =>
      hasPendingInvitation(invitations, studio.id, recipientId),
    ),
    invitable: owned.filter(
      (studio) => !hasPendingInvitation(invitations, studio.id, recipientId),
    ),
  };
}
