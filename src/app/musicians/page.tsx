"use client";

import { useState } from "react";

import { AppShell } from "~/components/app-shell";
import { MusicianCard } from "~/components/musician-card";
import { ChooseMusician } from "~/components/musician-choices";
import { secondaryButtonClass } from "~/lib/button-styles";
import { fieldClass } from "~/lib/field-styles";
import {
  directoryMusicians,
  musicians,
  type InstrumentFilter,
} from "~/lib/musicians";
import { useStudioStore } from "~/lib/studio-store";
import { getInstrumentLabel, instruments } from "~/lib/tracks";

export default function MusicianDirectoryPage() {
  const { activeMusician } = useStudioStore();
  const [instrument, setInstrument] = useState<InstrumentFilter>("all");

  if (!activeMusician) {
    return (
      <AppShell>
        <ChooseMusician
          message="Choose who is using MusicHub to browse the musician directory."
          href="/musicians"
        />
      </AppShell>
    );
  }

  const shownMusicians = directoryMusicians(musicians, {
    activeMusicianId: activeMusician.id,
    instrument,
  });

  return (
    <AppShell>
      <div className="mx-auto flex w-full max-w-5xl flex-col gap-8">
        <header className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold tracking-tight">
              Musician directory
            </h1>
            <p className="text-sm text-neutral-400">
              {shownMusicians.length}{" "}
              {shownMusicians.length === 1 ? "musician" : "musicians"}
            </p>
          </div>
          <div className="flex flex-col gap-1">
            <label htmlFor="instrument-filter" className="text-sm font-medium">
              Instrument
            </label>
            <select
              id="instrument-filter"
              value={instrument}
              onChange={(event) =>
                setInstrument(event.target.value as InstrumentFilter)
              }
              className={fieldClass}
            >
              <option value="all">All instruments</option>
              {instruments.map((option) => (
                <option key={option} value={option}>
                  {getInstrumentLabel(option)}
                </option>
              ))}
            </select>
          </div>
        </header>

        {shownMusicians.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-neutral-800 p-10 text-center">
            {instrument === "all" ? (
              <p className="font-medium">No other musicians have joined yet.</p>
            ) : (
              <>
                <p className="font-medium">
                  No musicians play {getInstrumentLabel(instrument)}.
                </p>
                <button
                  type="button"
                  onClick={() => setInstrument("all")}
                  className={`mt-4 ${secondaryButtonClass}`}
                >
                  Clear filter
                </button>
              </>
            )}
          </div>
        ) : (
          <ul className="grid gap-5 sm:grid-cols-2">
            {shownMusicians.map((musician) => (
              <MusicianCard key={musician.id} musician={musician} />
            ))}
          </ul>
        )}
      </div>
    </AppShell>
  );
}
