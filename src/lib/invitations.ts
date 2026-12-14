import { isStudioMember, isStudioOwnedBy, type Studio } from "~/lib/studios";

export type Invitation = {
  id: string;
  studioId: string;
  recipientId: string;
};

export type SendInvitationResult =
  | { ok: true; invitation: Invitation }
  | { ok: false; reason: "already-pending" };

export type InvitationResponse =
  { ok: true; invitation: Invitation } | { ok: false; reason: "not-pending" };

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

export function pendingInvitationsFor(
  invitations: Invitation[],
  recipientId: string,
) {
  return invitations.filter(
    (invitation) => invitation.recipientId === recipientId,
  );
}

/**
 * Finds the invitation a musician is allowed to answer. Only the intended
 * recipient can respond, and only while the invitation is still pending.
 */
export function respondToInvitation(
  invitations: Invitation[],
  invitationId: string,
  recipientId: string,
): InvitationResponse {
  const invitation = invitations.find(
    (candidate) =>
      candidate.id === invitationId && candidate.recipientId === recipientId,
  );

  return invitation
    ? { ok: true, invitation }
    : { ok: false, reason: "not-pending" };
}

/**
 * Creates the pending invitation for a studio and recipient, unless one is
 * already pending for that pairing.
 */
export function addPendingInvitation(
  invitations: Invitation[],
  invitation: Omit<Invitation, "id">,
  id: string,
): SendInvitationResult {
  if (
    hasPendingInvitation(
      invitations,
      invitation.studioId,
      invitation.recipientId,
    )
  ) {
    return { ok: false, reason: "already-pending" };
  }

  return { ok: true, invitation: { id, ...invitation } };
}

/**
 * Splits the studios an owner can invite from into those already pending for
 * the recipient and those still eligible. Studios the recipient already
 * joined are offered by neither.
 */
export function ownedStudiosForInvitation(
  studios: Studio[],
  invitations: Invitation[],
  { ownerId, recipientId }: { ownerId: string; recipientId: string },
) {
  const owned = studios.filter(
    (studio) =>
      isStudioOwnedBy(studio, ownerId) && !isStudioMember(studio, recipientId),
  );

  return {
    pending: owned.filter((studio) =>
      hasPendingInvitation(invitations, studio.id, recipientId),
    ),
    invitable: owned.filter(
      (studio) => !hasPendingInvitation(invitations, studio.id, recipientId),
    ),
  };
}
