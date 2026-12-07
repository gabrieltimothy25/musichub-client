"use client";

import { createContext, useContext, useState, type ReactNode } from "react";

import { maya } from "~/lib/musicians";
import { type Studio } from "~/lib/studios";
import { type Track } from "~/lib/tracks";

type NewStudio = {
  title: string;
  description?: string;
};

type StudioStore = {
  studios: Studio[];
  tracks: Track[];
  createStudio: (input: NewStudio) => void;
  addTrack: (track: Track) => void;
  deleteTrack: (studioId: string, trackId: string) => void;
};

const StudioStoreContext = createContext<StudioStore | null>(null);

export function StudioStoreProvider({ children }: { children: ReactNode }) {
  const [studios, setStudios] = useState<Studio[]>([]);
  const [tracks, setTracks] = useState<Track[]>([]);

  const createStudio = (input: NewStudio) => {
    const description = input.description?.trim();
    const studio: Studio = {
      id: crypto.randomUUID(),
      title: input.title.trim(),
      description: description === "" ? undefined : description,
      ownerId: maya.id,
    };

    setStudios((current) => [studio, ...current]);
  };

  const addTrack = (track: Track) => {
    setTracks((current) => [...current, track]);
  };

  const deleteTrack = (studioId: string, trackId: string) => {
    setTracks((current) =>
      current.filter(
        (track) =>
          !(
            track.studioId === studioId &&
            track.id === trackId &&
            track.contributorId === maya.id
          ),
      ),
    );
  };

  return (
    <StudioStoreContext.Provider
      value={{ studios, tracks, createStudio, addTrack, deleteTrack }}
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
