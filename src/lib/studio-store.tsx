"use client";

import { createContext, useContext, useState, type ReactNode } from "react";

import { maya } from "~/lib/musicians";
import { type Studio } from "~/lib/studios";

type NewStudio = {
  title: string;
  description?: string;
};

type StudioStore = {
  studios: Studio[];
  createStudio: (input: NewStudio) => Studio;
};

const StudioStoreContext = createContext<StudioStore | null>(null);

export function StudioStoreProvider({ children }: { children: ReactNode }) {
  const [studios, setStudios] = useState<Studio[]>([]);

  const createStudio = (input: NewStudio) => {
    const description = input.description?.trim();
    const studio: Studio = {
      id: crypto.randomUUID(),
      title: input.title.trim(),
      description: description === "" ? undefined : description,
      ownerId: maya.id,
    };

    setStudios((current) => [studio, ...current]);

    return studio;
  };

  return (
    <StudioStoreContext.Provider value={{ studios, createStudio }}>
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
