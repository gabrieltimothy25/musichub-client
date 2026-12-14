import { type Instrument } from "~/lib/tracks";

export type Musician = {
  id: string;
  name: string;
  instruments: Instrument[];
  preferredGenre: string;
};

const maya: Musician = {
  id: "maya",
  name: "Maya",
  instruments: ["guitar"],
  preferredGenre: "Indie Rock",
};

const sam: Musician = {
  id: "sam",
  name: "Sam",
  instruments: ["bass"],
  preferredGenre: "Funk",
};

export const musicians: Musician[] = [maya, sam];

export type InstrumentFilter = Instrument | "all";

export function getMusician(id: string): Musician | undefined {
  return musicians.find((musician) => musician.id === id);
}

/**
 * The directory shows everyone except the active musician, optionally
 * narrowed to one instrument.
 */
export function directoryMusicians(
  allMusicians: Musician[],
  {
    activeMusicianId,
    instrument,
  }: { activeMusicianId?: string; instrument: InstrumentFilter },
) {
  return allMusicians.filter(
    (musician) =>
      musician.id !== activeMusicianId &&
      (instrument === "all" || musician.instruments.includes(instrument)),
  );
}
