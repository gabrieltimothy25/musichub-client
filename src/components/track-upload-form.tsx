"use client";

import { useRef, useState, type FormEvent } from "react";

import { primaryButtonClass, secondaryButtonClass } from "~/lib/button-styles";
import { useStudioStore } from "~/lib/studio-store";
import { simulateTrackUpload } from "~/lib/track-upload";
import {
  getInstrumentLabel,
  instruments,
  type Instrument,
  type Track,
} from "~/lib/tracks";

type PendingUpload = {
  instrument: Instrument;
  simulateFailure: boolean;
};

type UploadFailure = {
  message: string;
  instrument: Instrument;
};

export function TrackUploadForm({
  studioId,
  onUploaded,
}: {
  studioId: string;
  onUploaded: (track: Track) => void;
}) {
  const { activeMusician } = useStudioStore();
  const [instrument, setInstrument] = useState<Instrument>("guitar");
  const [simulateFailure, setSimulateFailure] = useState(false);
  const [pendingUpload, setPendingUpload] = useState<PendingUpload>();
  const [failure, setFailure] = useState<UploadFailure>();
  const uploadInFlight = useRef(false);

  async function runUpload(request: PendingUpload) {
    if (uploadInFlight.current) {
      return;
    }

    const contributorId = activeMusician?.id;

    if (!contributorId) {
      return;
    }

    uploadInFlight.current = true;
    setPendingUpload(request);
    setFailure(undefined);

    try {
      const result = await simulateTrackUpload({
        studioId,
        instrument: request.instrument,
        contributorId,
        simulateFailure: request.simulateFailure,
      });

      if (!result.ok) {
        setFailure({ message: result.message, instrument: request.instrument });
        return;
      }

      onUploaded(result.track);
    } finally {
      uploadInFlight.current = false;
      setPendingUpload(undefined);
    }
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    await runUpload({ instrument, simulateFailure });
  }

  async function retryUpload() {
    if (!failure) {
      return;
    }

    setSimulateFailure(false);
    await runUpload({
      instrument: failure.instrument,
      simulateFailure: false,
    });
  }

  return (
    <div className="space-y-4">
      <form
        aria-label="Add a track"
        onSubmit={handleSubmit}
        className="flex max-w-2xl flex-wrap items-end gap-4 rounded-2xl border border-neutral-800 bg-neutral-900 p-4"
      >
        <div className="flex flex-col gap-1">
          <label htmlFor="instrument" className="text-sm font-medium">
            Instrument
          </label>
          <select
            id="instrument"
            name="instrument"
            value={instrument}
            disabled={Boolean(pendingUpload)}
            onChange={(event) =>
              setInstrument(event.target.value as Instrument)
            }
            className="rounded-lg border border-neutral-700 bg-neutral-950 px-3 py-2 text-sm outline-none focus:border-neutral-400"
          >
            {instruments.map((option) => (
              <option key={option} value={option}>
                {getInstrumentLabel(option)}
              </option>
            ))}
          </select>
        </div>

        <label className="flex items-center gap-2 pb-2 text-sm text-neutral-300">
          <input
            type="checkbox"
            checked={simulateFailure}
            disabled={Boolean(pendingUpload)}
            onChange={(event) => setSimulateFailure(event.target.checked)}
            className="h-4 w-4 rounded border-neutral-700 bg-neutral-950"
          />
          Simulate a failed upload
        </label>

        <button
          type="submit"
          disabled={Boolean(pendingUpload)}
          aria-busy={Boolean(pendingUpload)}
          className={primaryButtonClass}
        >
          {pendingUpload
            ? `Adding ${getInstrumentLabel(pendingUpload.instrument)}…`
            : "Add track"}
        </button>
      </form>

      {failure ? (
        <div
          role="alert"
          className="flex max-w-2xl flex-wrap items-center gap-3 rounded-2xl border border-red-900 bg-red-950/40 p-4 text-sm text-red-200"
        >
          <p>{failure.message}</p>
          <button
            type="button"
            onClick={retryUpload}
            className={secondaryButtonClass}
          >
            Retry
          </button>
        </div>
      ) : null}
    </div>
  );
}
