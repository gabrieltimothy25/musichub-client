"use client";

import { useEffect, useRef } from "react";

import { secondaryButtonClass } from "~/lib/button-styles";
import { getMusician } from "~/lib/musicians";
import {
  type PreviewAudioEngine,
  type PreviewSettings,
} from "~/lib/preview-audio";
import { formatPan } from "~/lib/preview-format";
import { getTrackSample, type Track } from "~/lib/tracks";

export function TrackRow({
  track,
  settings,
  onSettingsChange,
  onDelete,
  engine,
}: {
  track: Track;
  settings: PreviewSettings;
  onSettingsChange: (patch: Partial<PreviewSettings>) => void;
  onDelete?: () => void;
  engine: PreviewAudioEngine;
}) {
  const sample = getTrackSample(track.instrument);
  const contributor = getMusician(track.contributorId);

  return (
    <li
      aria-label={`${sample.label} track`}
      className="rounded-2xl border border-neutral-800 bg-neutral-900 p-4"
    >
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="font-medium">{sample.label}</p>
          <p className="text-sm text-neutral-400">
            Contributed by {contributor?.name ?? "Unknown musician"}
          </p>
        </div>
        {onDelete ? (
          <button
            type="button"
            onClick={onDelete}
            aria-label={`Delete ${sample.label} track`}
            className={secondaryButtonClass}
          >
            Delete
          </button>
        ) : null}
      </div>

      <div className="mt-4 grid gap-4 border-t border-neutral-800 pt-4 sm:grid-cols-3">
        <div className="flex flex-col gap-1">
          <div className="flex items-center justify-between text-xs text-neutral-400">
            <label htmlFor={`volume-${track.id}`}>Volume</label>
            <span>{Math.round(settings.volume * 100)}%</span>
          </div>
          <input
            id={`volume-${track.id}`}
            type="range"
            min="0"
            max="100"
            step="1"
            value={Math.round(settings.volume * 100)}
            aria-label={`${sample.label} volume`}
            onChange={(event) =>
              onSettingsChange({ volume: Number(event.target.value) / 100 })
            }
            className="accent-neutral-100"
          />
        </div>

        <div className="flex flex-col gap-1">
          <div className="flex items-center justify-between text-xs text-neutral-400">
            <label htmlFor={`pan-${track.id}`}>Pan</label>
            <span>{formatPan(settings.pan)}</span>
          </div>
          <input
            id={`pan-${track.id}`}
            type="range"
            min="-100"
            max="100"
            step="1"
            value={Math.round(settings.pan * 100)}
            aria-label={`${sample.label} pan`}
            onChange={(event) =>
              onSettingsChange({ pan: Number(event.target.value) / 100 })
            }
            className="accent-neutral-100"
          />
        </div>

        <div className="flex items-end">
          <button
            type="button"
            aria-pressed={settings.muted}
            onClick={() => onSettingsChange({ muted: !settings.muted })}
            className={secondaryButtonClass}
          >
            {settings.muted ? `Unmute ${sample.label}` : `Mute ${sample.label}`}
          </button>
        </div>
      </div>

      <TrackAudio
        trackId={track.id}
        instrument={track.instrument}
        src={sample.url}
        settings={settings}
        engine={engine}
      />
    </li>
  );
}

function TrackAudio({
  trackId,
  instrument,
  src,
  settings,
  engine,
}: {
  trackId: string;
  instrument: Track["instrument"];
  src: string;
  settings: PreviewSettings;
  engine: PreviewAudioEngine;
}) {
  const elementRef = useRef<HTMLAudioElement>(null);
  const settingsRef = useRef(settings);
  settingsRef.current = settings;

  useEffect(() => {
    const element = elementRef.current;

    if (!element) {
      return;
    }

    engine.register(trackId, element, settingsRef.current);

    return () => {
      engine.unregister(trackId);
    };
  }, [engine, trackId]);

  useEffect(() => {
    engine.updateSettings(trackId, settings);
  }, [engine, settings, trackId]);

  return (
    <audio
      ref={elementRef}
      data-track-instrument={instrument}
      src={src}
      preload="auto"
      className="hidden"
    />
  );
}
