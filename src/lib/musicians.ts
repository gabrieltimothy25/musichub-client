export type Musician = {
  id: string;
  name: string;
};

export const maya: Musician = {
  id: "maya",
  name: "Maya",
};

const musicians: Musician[] = [maya];

export function getMusician(id: string): Musician | undefined {
  return musicians.find((musician) => musician.id === id);
}
