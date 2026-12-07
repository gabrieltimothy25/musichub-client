"use client";

import { useState, type FormEvent } from "react";

import { AppShell } from "~/components/app-shell";
import { StudioCard } from "~/components/studio-card";
import { useStudioStore } from "~/lib/studio-store";

export default function MyStudiosPage() {
  const { studios, createStudio } = useStudioStore();
  const [isCreating, setIsCreating] = useState(false);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [error, setError] = useState<string>();

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const trimmedTitle = title.trim();
    if (!trimmedTitle) {
      setError("A song title is required.");
      return;
    }

    createStudio({ title: trimmedTitle, description });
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
              {studios.length} {studios.length === 1 ? "studio" : "studios"}
            </p>
          </div>
          {isCreating ? null : (
            <button
              type="button"
              onClick={() => setIsCreating(true)}
              className="rounded-full bg-neutral-100 px-5 py-2 text-sm font-semibold text-neutral-950 transition hover:bg-white"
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
                onChange={(event) => setTitle(event.target.value)}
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
              <button
                type="submit"
                className="rounded-full bg-neutral-100 px-5 py-2 text-sm font-semibold text-neutral-950 transition hover:bg-white"
              >
                Create studio
              </button>
              <button
                type="button"
                onClick={cancelCreate}
                className="rounded-full border border-neutral-700 px-5 py-2 text-sm font-medium text-neutral-300 transition hover:border-neutral-500"
              >
                Cancel
              </button>
            </div>
          </form>
        ) : null}

        {studios.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-neutral-800 p-10 text-center">
            <p className="font-medium">No studios yet.</p>
            <p className="mt-1 text-sm text-neutral-400">
              Create your first studio to start collecting parts.
            </p>
          </div>
        ) : (
          <ul className="grid grid-cols-2 gap-5 md:grid-cols-3">
            {studios.map((studio) => (
              <li key={studio.id}>
                <StudioCard studio={studio} />
              </li>
            ))}
          </ul>
        )}
      </div>
    </AppShell>
  );
}
