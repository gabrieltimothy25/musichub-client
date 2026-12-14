"use client";

import { createContext, useContext, useState, type ReactNode } from "react";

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
  chooseMusician: (musician: Musician) => void;
  clearActiveMusician: () => void;
  createStudio: (input: NewStudio) => void;
  addTrack: (track: Track) => void;
  deleteTrack: (studioId: string, trackId: string) => void;
};

const StudioStoreContext = createContext<StudioStore | null>(null);

export function StudioStoreProvider({ children }: { children: ReactNode }) {
  const [activeMusician, setActiveMusician] = useState<Musician>();
  const [studios, setStudios] = useState<Studio[]>([]);
  const [tracks, setTracks] = useState<Track[]>([]);

  const chooseMusician = (musician: Musician) => {
    setActiveMusician(musician);
  };

  const clearActiveMusician = () => {
    setActiveMusician(undefined);
  };

  const createStudio = (input: NewStudio) => {
    if (!activeMusician) {
      return;
    }

    const description = input.description?.trim();
    const studio: Studio = {
      id: crypto.randomUUID(),
      title: input.title.trim(),
      description: description === "" ? undefined : description,
      ownerId: activeMusician.id,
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

    setTracks((current) =>
      current.filter(
        (track) =>
          !(
            track.studioId === studioId &&
            track.id === trackId &&
            track.contributorId === activeMusician.id
          ),
      ),
    );
  };

  return (
    <StudioStoreContext.Provider
      value={{
        activeMusician,
        studios,
        tracks,
        chooseMusician,
        clearActiveMusician,
        createStudio,
        addTrack,
        deleteTrack,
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
