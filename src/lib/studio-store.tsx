"use client";

import { createContext, useContext, useState, type ReactNode } from "react";

import {
  addPendingInvitation,
  hasPendingInvitation,
  respondToInvitation,
  type Invitation,
  type InvitationResponse,
  type SendInvitationResult,
} from "~/lib/invitations";
import { type Musician } from "~/lib/musicians";
import { addStudioMember, type Studio } from "~/lib/studios";
import { type Track } from "~/lib/tracks";

type NewStudio = {
  title: string;
  description?: string;
};

type StudioStore = {
  activeMusician?: Musician;
  studios: Studio[];
  tracks: Track[];
  invitations: Invitation[];
  chooseMusician: (musician: Musician) => void;
  clearActiveMusician: () => void;
  createStudio: (input: NewStudio, ownerId: string) => void;
  addTrack: (track: Track) => void;
  deleteTrack: (studioId: string, trackId: string) => void;
  inviteMusician: (invitation: Omit<Invitation, "id">) => SendInvitationResult;
  acceptInvitation: (invitationId: string) => InvitationResponse;
  declineInvitation: (invitationId: string) => InvitationResponse;
};

const StudioStoreContext = createContext<StudioStore | null>(null);

export function StudioStoreProvider({ children }: { children: ReactNode }) {
  const [activeMusician, setActiveMusician] = useState<Musician>();
  const [studios, setStudios] = useState<Studio[]>([]);
  const [tracks, setTracks] = useState<Track[]>([]);
  const [invitations, setInvitations] = useState<Invitation[]>([]);

  const chooseMusician = (musician: Musician) => {
    setActiveMusician(musician);
  };

  const clearActiveMusician = () => {
    setActiveMusician(undefined);
  };

  const createStudio = (input: NewStudio, ownerId: string) => {
    const description = input.description?.trim();
    const studio: Studio = {
      id: crypto.randomUUID(),
      title: input.title.trim(),
      description: description === "" ? undefined : description,
      ownerId,
      memberIds: [],
    };

    setStudios((current) => [studio, ...current]);
  };

  const addTrack = (track: Track) => {
    setTracks((current) => [...current, track]);
  };

  const deleteTrack = (studioId: string, trackId: string) => {
    if (!activeMusician) {
      return;
    }

    const contributorId = activeMusician.id;

    setTracks((current) =>
      current.filter(
        (track) =>
          !(
            track.studioId === studioId &&
            track.id === trackId &&
            track.contributorId === contributorId
          ),
      ),
    );
  };

  const inviteMusician = ({
    studioId,
    recipientId,
  }: Omit<Invitation, "id">): SendInvitationResult => {
    const result = addPendingInvitation(
      invitations,
      { studioId, recipientId },
      crypto.randomUUID(),
    );

    if (!result.ok) {
      return result;
    }

    setInvitations((current) =>
      hasPendingInvitation(current, studioId, recipientId)
        ? current
        : [...current, result.invitation],
    );

    return result;
  };

  function takePendingInvitation(invitationId: string, recipientId: string) {
    const result = respondToInvitation(invitations, invitationId, recipientId);

    if (!result.ok) {
      return result;
    }

    setInvitations((current) =>
      current.filter((invitation) => invitation.id !== result.invitation.id),
    );

    return result;
  }

  const acceptInvitation = (invitationId: string): InvitationResponse => {
    if (!activeMusician) {
      return { ok: false, reason: "not-pending" };
    }

    const recipientId = activeMusician.id;
    const result = takePendingInvitation(invitationId, recipientId);

    if (!result.ok) {
      return result;
    }

    setStudios((current) =>
      current.map((studio) =>
        studio.id === result.invitation.studioId
          ? addStudioMember(studio, recipientId)
          : studio,
      ),
    );

    return result;
  };

  const declineInvitation = (invitationId: string): InvitationResponse => {
    if (!activeMusician) {
      return { ok: false, reason: "not-pending" };
    }

    return takePendingInvitation(invitationId, activeMusician.id);
  };

  return (
    <StudioStoreContext.Provider
      value={{
        activeMusician,
        studios,
        tracks,
        invitations,
        chooseMusician,
        clearActiveMusician,
        createStudio,
        addTrack,
        deleteTrack,
        inviteMusician,
        acceptInvitation,
        declineInvitation,
      }}
    >
      {children}
    </StudioStoreContext.Provider>
  );
}

export function useStudioStore() {
  const store = useContext(StudioStoreContext);

  if (!store) {
    throw new Error("useStudioStore must be used inside StudioStoreProvider");
  }

  return store;
}
