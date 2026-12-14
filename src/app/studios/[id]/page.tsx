"use client";

import Link from "next/link";
import { useParams, usePathname } from "next/navigation";

import { AppShell } from "~/components/app-shell";
import { MusicianChoices } from "~/components/musician-choices";
import { StudioTracks } from "~/components/studio-tracks";
import { secondaryButtonClass } from "~/lib/button-styles";
import { getMusician } from "~/lib/musicians";
import { useStudioStore } from "~/lib/studio-store";

export default function StudioPage() {
  const params = useParams<{ id: string }>();
  const pathname = usePathname();
  const { activeMusician, studios } = useStudioStore();

  if (!activeMusician) {
    return (
      <AppShell>
        <div className="mx-auto flex w-full max-w-5xl flex-col gap-4">
          <h1 className="text-3xl font-bold tracking-tight">
            Choose a musician
          </h1>
          <p className="text-sm text-neutral-400">
            Choose who is using MusicHub before opening this studio.
          </p>
          <MusicianChoices href={pathname} />
        </div>
      </AppShell>
    );
  }

  const studio = studios.find(
    (candidate) =>
      candidate.id === params.id && candidate.ownerId === activeMusician.id,
  );

  if (!studio) {
    return (
      <AppShell>
        <div className="mx-auto flex w-full max-w-5xl flex-col gap-4">
          <h1 className="text-3xl font-bold tracking-tight">
            Studio not found.
          </h1>
          <p className="text-sm text-neutral-400">
            This studio isn’t in the current demo session. Studios reset when
            the page reloads.
          </p>
          <Link href="/studios" className={`w-fit ${secondaryButtonClass}`}>
            Back to My Studios
          </Link>
        </div>
      </AppShell>
    );
  }

  const owner = getMusician(studio.ownerId);

  return (
    <AppShell>
      <div className="mx-auto flex w-full max-w-5xl flex-col gap-8">
        <header className="flex flex-col gap-2">
          <h1 className="text-3xl font-bold tracking-tight">{studio.title}</h1>
          {studio.description ? (
            <p className="max-w-2xl text-neutral-400">{studio.description}</p>
          ) : null}
        </header>

        <section aria-labelledby="members-heading" className="space-y-3">
          <h2
            id="members-heading"
            className="text-sm font-semibold tracking-wide text-neutral-500 uppercase"
          >
            Members
          </h2>
          <ul className="flex flex-wrap gap-3">
            <li className="flex items-center gap-2 rounded-full border border-neutral-800 bg-neutral-900 px-4 py-2 text-sm">
              <span className="font-medium">
                {owner?.name ?? "Unknown musician"}
              </span>
              <span className="rounded-full bg-neutral-800 px-2 py-0.5 text-xs text-neutral-300">
                Owner
              </span>
            </li>
          </ul>
        </section>

        <section aria-labelledby="tracks-heading" className="space-y-3">
          <h2
            id="tracks-heading"
            className="text-sm font-semibold tracking-wide text-neutral-500 uppercase"
          >
            Tracks
          </h2>
          <StudioTracks studioId={studio.id} />
        </section>
      </div>
    </AppShell>
  );
}
