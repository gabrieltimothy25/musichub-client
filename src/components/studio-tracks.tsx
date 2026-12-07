"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";

import { primaryButtonClass, secondaryButtonClass } from "~/lib/button-styles";
import { getMusician, maya } from "~/lib/musicians";
import {
  defaultPreviewSettings,
  PreviewAudioEngine,
  type PreviewSettings,
} from "~/lib/preview-audio";
import { useStudioStore } from "~/lib/studio-store";
import { simulateTrackUpload } from "~/lib/track-upload";
import {
  getInstrumentLabel,
  getTrackSample,
  instruments,
  type Instrument,
} from "~/lib/tracks";

type PendingUpload = {
  instrument: Instrument;
  fail: boolean;
};

function formatTime(seconds: number) {
  const wholeSeconds = Math.max(0, Math.floor(seconds));
  const minutes = Math.floor(wholeSeconds / 60);
  const remainder = wholeSeconds % 60;

  return `${minutes}:${remainder.toString().padStart(2, "0")}`;
}

function formatPan(pan: number) {
  if (pan === 0) {
    return "Center";
  }

  const amount = Math.round(Math.abs(pan) * 100);

  return `${amount}% ${pan < 0 ? "left" : "right"}`;
}

function TrackAudio({
  trackId,
  instrument,
  src,
  settings,
  engine,
}: {
  trackId: string;
  instrument: Instrument;
  src: string;
  settings: PreviewSettings;
  engine: PreviewAudioEngine;
}) {
  const elementRef = useRef<HTMLAudioElement>(null);
  const settingsRef = useRef(settings);
  settingsRef.current = settings;

  useEffect(() => {
    const element = elementRef.current;

    if (element) {
      engine.register(trackId, element, settingsRef.current);
    }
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

export function StudioTracks({ studioId }: { studioId: string }) {
  const { tracks, addTrack } = useStudioStore();
  const studioTracks = tracks.filter((track) => track.studioId === studioId);
  const hasTracks = studioTracks.length > 0;
  const durationSeconds = hasTracks
    ? Math.max(
        ...studioTracks.map(
          (track) => getTrackSample(track.instrument).durationSeconds,
        ),
      )
    : 0;
  const trackKey = studioTracks.map((track) => track.id).join("|");

  const [engine] = useState(() => new PreviewAudioEngine());
  const [isPlaying, setIsPlaying] = useState(false);
  const [positionMs, setPositionMs] = useState(0);
  const [previewByTrack, setPreviewByTrack] = useState<
    Record<string, PreviewSettings>
  >({});
  const positionRef = useRef(0);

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

  const [instrument, setInstrument] = useState<Instrument>("guitar");
  const [simulateFailure, setSimulateFailure] = useState(false);
  const [pendingUpload, setPendingUpload] = useState<PendingUpload>();
  const [error, setError] = useState<string>();
  const [retryInstrument, setRetryInstrument] = useState<Instrument>();

  useEffect(() => {
    return () => {
      void engine.dispose();
    };
  }, [engine]);

  useEffect(() => {
    if (!isPlaying) {
      return;
    }

    const updatePosition = () => {
      const elements = engine.getElements();
      const currentSeconds =
        elements.length === 0
          ? 0
          : Math.max(...elements.map((element) => element.currentTime));

      const nextPositionMs = Math.min(
        currentSeconds * 1000,
        durationSeconds * 1000,
      );

      positionRef.current = nextPositionMs;
      setPositionMs(nextPositionMs);

      if (nextPositionMs >= durationSeconds * 1000) {
        engine.pause();
        setIsPlaying(false);
      }
    };

    const interval = window.setInterval(updatePosition, 100);

    return () => window.clearInterval(interval);
  }, [durationSeconds, engine, isPlaying]);

  useEffect(() => {
    if (!isPlaying) {
      return;
    }

    const startSeconds = positionRef.current / 1000;

    for (const element of engine.getElements()) {
      if (element.paused) {
        element.currentTime = startSeconds;
        void element.play().catch(() => undefined);
      }
    }
  }, [engine, isPlaying, trackKey]);

  async function play() {
    if (!hasTracks) {
      return;
    }

    const atEnd = positionRef.current >= durationSeconds * 1000;
    const startSeconds = atEnd ? 0 : positionRef.current / 1000;

    if (atEnd) {
      positionRef.current = 0;
      setPositionMs(0);
    }

    for (const element of engine.getElements()) {
      element.currentTime = startSeconds;
    }

    try {
      await engine.play();
      setIsPlaying(true);
    } catch {
      setIsPlaying(false);
    }
  }

  function pause() {
    engine.pause();

    const elements = engine.getElements();
    const currentSeconds =
      elements.length === 0
        ? 0
        : Math.max(...elements.map((element) => element.currentTime));
    const nextPositionMs = Math.min(
      currentSeconds * 1000,
      durationSeconds * 1000,
    );

    positionRef.current = nextPositionMs;
    setPositionMs(nextPositionMs);
    setIsPlaying(false);
  }

  function stop() {
    engine.stop();
    positionRef.current = 0;
    setPositionMs(0);
    setIsPlaying(false);
  }

  async function runUpload(request: PendingUpload) {
    setPendingUpload(request);
    setError(undefined);
    setRetryInstrument(undefined);

    const result = await simulateTrackUpload({
      studioId,
      instrument: request.instrument,
      contributorId: maya.id,
      fail: request.fail,
    });

    setPendingUpload(undefined);

    if (!result.ok) {
      setError(result.message);
      setRetryInstrument(request.instrument);
      return;
    }

    addTrack(result.track);
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    void runUpload({ instrument, fail: simulateFailure });
  }

  function retryUpload() {
    if (!retryInstrument) {
      return;
    }

    setSimulateFailure(false);
    void runUpload({ instrument: retryInstrument, fail: false });
  }

  return (
    <div className="space-y-6">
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

      {error ? (
        <div
          role="alert"
          className="flex max-w-2xl flex-wrap items-center gap-3 rounded-2xl border border-red-900 bg-red-950/40 p-4 text-sm text-red-200"
        >
          <p>{error}</p>
          <button
            type="button"
            onClick={retryUpload}
            className={secondaryButtonClass}
          >
            Retry
          </button>
        </div>
      ) : null}

      {hasTracks ? (
        <ul aria-label="Studio tracks" className="space-y-3">
          {studioTracks.map((track) => {
            const sample = getTrackSample(track.instrument);
            const contributor = getMusician(track.contributorId);
            const settings = previewFor(track.id);

            return (
              <li
                key={track.id}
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
                        updatePreview(track.id, {
                          volume: Number(event.target.value) / 100,
                        })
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
                        updatePreview(track.id, {
                          pan: Number(event.target.value) / 100,
                        })
                      }
                      className="accent-neutral-100"
                    />
                  </div>

                  <div className="flex items-end">
                    <button
                      type="button"
                      aria-pressed={settings.muted}
                      onClick={() =>
                        updatePreview(track.id, { muted: !settings.muted })
                      }
                      className={secondaryButtonClass}
                    >
                      {settings.muted
                        ? `Unmute ${sample.label}`
                        : `Mute ${sample.label}`}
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
          })}
        </ul>
      ) : (
        <div className="rounded-2xl border border-dashed border-neutral-800 p-10 text-center">
          <p className="font-medium">No tracks yet.</p>
          <p className="mt-1 text-sm text-neutral-400">
            Add your recorded parts to start building the mix.
          </p>
        </div>
      )}

      <div className="flex flex-wrap items-center gap-3 rounded-2xl border border-neutral-800 bg-neutral-900 p-4">
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => void play()}
            disabled={!hasTracks || isPlaying}
            className={primaryButtonClass}
          >
            Play
          </button>
          <button
            type="button"
            onClick={pause}
            disabled={!isPlaying}
            className={secondaryButtonClass}
          >
            Pause
          </button>
          <button
            type="button"
            onClick={stop}
            disabled={!hasTracks || (!isPlaying && positionMs === 0)}
            className={secondaryButtonClass}
          >
            Stop
          </button>
        </div>
        <p
          data-testid="transport-position"
          className="ml-auto font-mono text-sm text-neutral-400"
        >
          {formatTime(positionMs / 1000)} / {formatTime(durationSeconds)}
        </p>
      </div>
    </div>
  );
}
