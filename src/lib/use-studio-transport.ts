"use client";

import { useEffect, useRef, useState } from "react";

import { PreviewAudioEngine } from "~/lib/preview-audio";
import { getTrackSample, type Track } from "~/lib/tracks";

const playbackFailureMessage = "Playback couldn’t start. Try again.";

/**
 * Owns the shared transport for a studio preview. Individual tracks register
 * their audio elements with the engine as they mount.
 */
export function useStudioTransport(tracks: Track[]) {
  const hasTracks = tracks.length > 0;
  const fallbackDurationSeconds = hasTracks
    ? Math.max(
        ...tracks.map(
          (track) => getTrackSample(track.instrument).durationSeconds,
        ),
      )
    : 0;
  const trackIds = tracks.map((track) => track.id);
  const trackKey = trackIds.join("|");

  const [engine] = useState(() => new PreviewAudioEngine());
  const [isPlaying, setIsPlaying] = useState(false);
  const [positionMs, setPositionMs] = useState(0);
  const [error, setError] = useState<string>();
  const [measuredDurationSeconds, setMeasuredDurationSeconds] = useState(0);
  const positionRef = useRef(0);
  const previousTrackIdsRef = useRef(trackIds);
  const durationSeconds =
    measuredDurationSeconds > 0
      ? measuredDurationSeconds
      : fallbackDurationSeconds;

  useEffect(() => {
    return () => {
      void engine.dispose();
    };
  }, [engine]);

  useEffect(() => {
    engine.onDurationChange = setMeasuredDurationSeconds;
    setMeasuredDurationSeconds(engine.getDurationSeconds());

    return () => {
      engine.onDurationChange = undefined;
    };
  }, [engine]);

  useEffect(() => {
    if (!isPlaying) {
      return;
    }

    const updatePosition = () => {
      const nextPositionMs = Math.min(
        engine.getPositionMs(),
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
    if (hasTracks) {
      return;
    }

    positionRef.current = 0;
    setPositionMs(0);
    setMeasuredDurationSeconds(0);
    setIsPlaying(false);
    setError(undefined);
  }, [hasTracks]);

  useEffect(() => {
    const currentTrackIds = trackKey === "" ? [] : trackKey.split("|");
    const previousTrackIds = previousTrackIdsRef.current;

    previousTrackIdsRef.current = currentTrackIds;

    if (!isPlaying) {
      return;
    }

    const addedTrackIds = currentTrackIds.filter(
      (trackId) => !previousTrackIds.includes(trackId),
    );

    if (addedTrackIds.length === 0) {
      return;
    }

    let cancelled = false;

    void engine
      .joinPlaybackAt(positionRef.current / 1000, addedTrackIds)
      .catch(() => {
        if (cancelled) {
          return;
        }

        engine.pause();
        setIsPlaying(false);
        setError(playbackFailureMessage);
      });

    return () => {
      cancelled = true;
    };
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

    setError(undefined);
    engine.seek(startSeconds);

    try {
      await engine.play();
      setIsPlaying(engine.hasPlayingElements());
    } catch {
      engine.pause();
      setIsPlaying(false);
      setError(playbackFailureMessage);
    }
  }

  function pause() {
    engine.pause();

    const nextPositionMs = Math.min(
      engine.getPositionMs(),
      durationSeconds * 1000,
    );

    positionRef.current = nextPositionMs;
    setPositionMs(nextPositionMs);
    setIsPlaying(false);
    setError(undefined);
  }

  function stop() {
    engine.stop();
    positionRef.current = 0;
    setPositionMs(0);
    setIsPlaying(false);
    setError(undefined);
  }

  return {
    engine,
    error,
    hasTracks,
    isPlaying,
    positionMs,
    durationSeconds,
    play,
    pause,
    stop,
  };
}
