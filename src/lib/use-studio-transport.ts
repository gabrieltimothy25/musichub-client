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
  const trackKey = tracks.map((track) => track.id).join("|");

  const [engine] = useState(() => new PreviewAudioEngine());
  const [isPlaying, setIsPlaying] = useState(false);
  const [positionMs, setPositionMs] = useState(0);
  const [error, setError] = useState<string>();
  const [measuredDurationSeconds, setMeasuredDurationSeconds] = useState(0);
  const positionRef = useRef(0);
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
    if (!isPlaying) {
      return;
    }

    void engine.joinPlaybackAt(positionRef.current / 1000).catch(() => {
      engine.pause();
      setIsPlaying(false);
      setError(playbackFailureMessage);
    });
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
      setIsPlaying(true);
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
