"use client";

import { useState } from "react";

import { MixExport } from "~/components/mix-export";
import { TrackRow } from "~/components/track-row";
import { TrackUploadForm } from "~/components/track-upload-form";
import { primaryButtonClass, secondaryButtonClass } from "~/lib/button-styles";
import {
  defaultPreviewSettings,
  type PreviewSettings,
} from "~/lib/preview-audio";
import { formatTime } from "~/lib/preview-format";
import { useStudioStore } from "~/lib/studio-store";
import { useStudioTransport } from "~/lib/use-studio-transport";

export function StudioTracks({
  studioId,
  musicianId,
}: {
  studioId: string;
  musicianId: string;
}) {
  const { tracks, addTrack, deleteTrack } = useStudioStore();
  const studioTracks = tracks.filter((track) => track.studioId === studioId);
  const transport = useStudioTransport(studioTracks);
  const [previewByTrack, setPreviewByTrack] = useState<
    Record<string, PreviewSettings>
  >({});

  function previewFor(trackId: string) {
    return previewByTrack[trackId] ?? defaultPreviewSettings;
  }

  function updatePreview(trackId: string, patch: Partial<PreviewSettings>) {
    setPreviewByTrack((current) => ({
      ...current,
      [trackId]: {
        ...(current[trackId] ?? defaultPreviewSettings),
        ...patch,
      },
    }));
  }

  function deleteTrackFromStudio(trackId: string) {
    setPreviewByTrack((current) => {
      if (!(trackId in current)) {
        return current;
      }

      const next = { ...current };

      delete next[trackId];

      return next;
    });

    deleteTrack(studioId, trackId, musicianId);
  }

  const hasAudibleTrack = studioTracks.some((track) => {
    const settings = previewFor(track.id);

    return !settings.muted && settings.volume > 0;
  });

  return (
    <div className="space-y-6">
      <TrackUploadForm
        studioId={studioId}
        contributorId={musicianId}
        onUploaded={addTrack}
      />

      {studioTracks.length > 0 ? (
        <ul aria-label="Studio tracks" className="space-y-3">
          {studioTracks.map((track) => (
            <TrackRow
              key={track.id}
              track={track}
              settings={previewFor(track.id)}
              onSettingsChange={(patch) => updatePreview(track.id, patch)}
              onDelete={
                track.contributorId === musicianId
                  ? () => deleteTrackFromStudio(track.id)
                  : undefined
              }
              engine={transport.engine}
            />
          ))}
        </ul>
      ) : (
        <div className="rounded-2xl border border-dashed border-neutral-800 p-10 text-center">
          <p className="font-medium">No tracks yet.</p>
          <p className="mt-1 text-sm text-neutral-400">
            Add your recorded parts to start building the mix.
          </p>
        </div>
      )}

      {transport.error ? (
        <p
          role="alert"
          className="rounded-2xl border border-red-900 bg-red-950/40 p-4 text-sm text-red-200"
        >
          {transport.error}
        </p>
      ) : null}

      <div className="flex flex-wrap items-center gap-3 rounded-2xl border border-neutral-800 bg-neutral-900 p-4">
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => void transport.play()}
            disabled={!transport.hasTracks || transport.isPlaying}
            className={primaryButtonClass}
          >
            Play
          </button>
          <button
            type="button"
            onClick={transport.pause}
            disabled={!transport.isPlaying}
            className={secondaryButtonClass}
          >
            Pause
          </button>
          <button
            type="button"
            onClick={transport.stop}
            disabled={
              !transport.hasTracks ||
              (!transport.isPlaying && transport.positionMs === 0)
            }
            className={secondaryButtonClass}
          >
            Stop
          </button>
        </div>
        <p
          data-testid="transport-position"
          className="ml-auto font-mono text-sm text-neutral-400"
        >
          {formatTime(transport.positionMs / 1000)} /{" "}
          {formatTime(transport.durationSeconds)}
        </p>
      </div>

      <MixExport hasAudibleTrack={hasAudibleTrack} />
    </div>
  );
}
