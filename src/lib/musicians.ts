export type Musician = {
  id: string;
  name: string;
};

const maya: Musician = {
  id: "maya",
  name: "Maya",
};

const sam: Musician = {
  id: "sam",
  name: "Sam",
};

export const musicians: Musician[] = [maya, sam];

export function getMusician(id: string): Musician | undefined {
  return musicians.find((musician) => musician.id === id);
}
