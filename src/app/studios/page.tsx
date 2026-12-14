"use client";

import { useState, type FormEvent } from "react";

import { AppShell } from "~/components/app-shell";
import { ChooseMusician } from "~/components/musician-choices";
import { StudioCard } from "~/components/studio-card";
import { primaryButtonClass, secondaryButtonClass } from "~/lib/button-styles";
import { useStudioStore } from "~/lib/studio-store";
import { isStudioMember, isStudioOwnedBy, type Studio } from "~/lib/studios";

export default function MyStudiosPage() {
  const { activeMusician, studios, createStudio } = useStudioStore();
  const ownedStudios = activeMusician
    ? studios.filter((studio) => isStudioOwnedBy(studio, activeMusician.id))
    : [];
  const joinedStudios = activeMusician
    ? studios.filter((studio) => isStudioMember(studio, activeMusician.id))
    : [];
  const studioCount = ownedStudios.length + joinedStudios.length;
  const [isCreating, setIsCreating] = useState(false);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [error, setError] = useState<string>();

  if (!activeMusician) {
    return (
      <AppShell>
        <ChooseMusician message="Choose who is using MusicHub to see their studios." />
      </AppShell>
    );
  }

  const ownerId = activeMusician.id;

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const trimmedTitle = title.trim();
    if (!trimmedTitle) {
      setError("A song title is required.");
      return;
    }

    createStudio({ title: trimmedTitle, description }, ownerId);
    setTitle("");
    setDescription("");
    setError(undefined);
    setIsCreating(false);
  }

  function cancelCreate() {
    setTitle("");
    setDescription("");
    setError(undefined);
    setIsCreating(false);
  }

  return (
    <AppShell>
      <div className="mx-auto flex w-full max-w-5xl flex-col gap-8">
        <header className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold tracking-tight">My Studios</h1>
            <p className="text-sm text-neutral-400">
              {studioCount} {studioCount === 1 ? "studio" : "studios"}
            </p>
          </div>
          {isCreating ? null : (
            <button
              type="button"
              onClick={() => setIsCreating(true)}
              className={primaryButtonClass}
            >
              New studio
            </button>
          )}
        </header>

        {isCreating ? (
          <form
            aria-label="New studio"
            noValidate
            onSubmit={handleSubmit}
            className="flex max-w-lg flex-col gap-4 rounded-2xl border border-neutral-800 bg-neutral-900 p-6"
          >
            <div className="flex flex-col gap-1">
              <label htmlFor="song-title" className="text-sm font-medium">
                Song title
              </label>
              <input
                id="song-title"
                name="title"
                required
                value={title}
                onChange={(event) => {
                  setTitle(event.target.value);
                  setError(undefined);
                }}
                aria-invalid={Boolean(error)}
                aria-describedby={error ? "song-title-error" : undefined}
                className="rounded-lg border border-neutral-700 bg-neutral-950 px-3 py-2 text-sm outline-none focus:border-neutral-400"
              />
              {error ? (
                <p
                  id="song-title-error"
                  role="alert"
                  className="text-sm text-red-400"
                >
                  {error}
                </p>
              ) : null}
            </div>

            <div className="flex flex-col gap-1">
              <label htmlFor="description" className="text-sm font-medium">
                Description
              </label>
              <textarea
                id="description"
                name="description"
                rows={3}
                value={description}
                onChange={(event) => setDescription(event.target.value)}
                className="rounded-lg border border-neutral-700 bg-neutral-950 px-3 py-2 text-sm outline-none focus:border-neutral-400"
              />
            </div>

            <div className="flex gap-3">
              <button type="submit" className={primaryButtonClass}>
                Create studio
              </button>
              <button
                type="button"
                onClick={cancelCreate}
                className={secondaryButtonClass}
              >
                Cancel
              </button>
            </div>
          </form>
        ) : null}

        {studioCount === 0 ? (
          <div className="rounded-2xl border border-dashed border-neutral-800 p-10 text-center">
            <p className="font-medium">No studios yet.</p>
            <p className="mt-1 text-sm text-neutral-400">
              Create your first studio to start collecting parts.
            </p>
          </div>
        ) : (
          <div className="flex flex-col gap-8">
            {ownedStudios.length > 0 ? (
              <StudioList id="owned" title="Owned" studios={ownedStudios} />
            ) : null}
            {joinedStudios.length > 0 ? (
              <StudioList id="joined" title="Joined" studios={joinedStudios} />
            ) : null}
          </div>
        )}
      </div>
    </AppShell>
  );
}

function StudioList({
  id,
  title,
  studios,
}: {
  id: string;
  title: string;
  studios: Studio[];
}) {
  return (
    <section aria-labelledby={`${id}-heading`} className="space-y-3">
      <h2
        id={`${id}-heading`}
        className="text-sm font-semibold tracking-wide text-neutral-500 uppercase"
      >
        {title}
      </h2>
      <ul className="grid grid-cols-2 gap-5 md:grid-cols-3">
        {studios.map((studio) => (
          <li key={studio.id}>
            <StudioCard studio={studio} />
          </li>
        ))}
      </ul>
    </section>
  );
}
