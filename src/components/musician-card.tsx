import { InviteMusician } from "~/components/invite-musician";
import { getInstrumentLabel } from "~/lib/tracks";
import { type Musician } from "~/lib/musicians";

export function MusicianCard({ musician }: { musician: Musician }) {
  return (
    <li
      aria-label={`${musician.name} profile`}
      className="flex flex-col gap-4 rounded-2xl border border-neutral-800 bg-neutral-900 p-5"
    >
      <h2 className="text-lg font-semibold text-neutral-100">{musician.name}</h2>
      <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-2 text-sm">
        <dt className="text-neutral-500">Instruments</dt>
        <dd>{musician.instruments.map(getInstrumentLabel).join(", ")}</dd>
        <dt className="text-neutral-500">Preferred genre</dt>
        <dd>{musician.preferredGenre}</dd>
      </dl>
      <InviteMusician musician={musician} />
    </li>
  );
}
