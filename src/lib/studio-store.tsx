"use client";

import { createContext, useContext, useState, type ReactNode } from "react";

import {
  addPendingInvitation,
  hasPendingInvitation,
  type Invitation,
  type InviteResult,
} from "~/lib/invitations";
import { type Musician } from "~/lib/musicians";
import { type Studio } from "~/lib/studios";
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
  deleteTrack: (
    studioId: string,
    trackId: string,
    contributorId: string,
  ) => void;
  inviteMusician: (invitation: Omit<Invitation, "id">) => InviteResult;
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
    };

    setStudios((current) => [studio, ...current]);
  };

  const addTrack = (track: Track) => {
    setTracks((current) => [...current, track]);
  };

  const deleteTrack = (
    studioId: string,
    trackId: string,
    contributorId: string,
  ) => {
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
  }: Omit<Invitation, "id">): InviteResult => {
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
