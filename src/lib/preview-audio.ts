export type PreviewSettings = {
  volume: number;
  muted: boolean;
  pan: number;
};

export const defaultPreviewSettings: PreviewSettings = {
  volume: 0.8,
  muted: false,
  pan: 0,
};

type TrackNode = {
  source: MediaElementAudioSourceNode;
  panner: StereoPannerNode;
};

/**
 * Routes each track's audio element through a stereo panner, so the preview's
 * volume, mute, and pan settings change what the listener hears. The context is
 * created on the first play to satisfy the browser's autoplay rules.
 */
export class PreviewAudioEngine {
  private context?: AudioContext;
  private elements = new Map<string, HTMLAudioElement>();
  private settings = new Map<string, PreviewSettings>();
  private nodes = new Map<string, TrackNode>();
  private durations = new Map<string, number>();
  private durationListeners = new Map<string, () => void>();
  private disposed = false;

  onDurationChange?: (durationSeconds: number) => void;

  register(
    trackId: string,
    element: HTMLAudioElement,
    settings: PreviewSettings,
  ) {
    this.elements.set(trackId, element);
    this.applySettings(trackId, settings);
    this.observeDuration(trackId, element);

    if (this.context) {
      this.connect(trackId, element);
    }
  }

  /**
   * Tears a removed track down without touching the tracks that remain.
   * Safe to call after the track is already gone or the engine is disposed.
   */
  unregister(trackId: string) {
    if (this.disposed) {
      return;
    }

    this.teardownTrack(trackId);
  }

  updateSettings(trackId: string, settings: PreviewSettings) {
    this.applySettings(trackId, settings);
  }

  getPositionMs() {
    const elements = this.getElements();

    if (elements.length === 0) {
      return 0;
    }

    return Math.max(...elements.map((element) => element.currentTime)) * 1000;
  }

  getDurationSeconds() {
    return Math.max(0, ...this.durations.values());
  }

  seek(seconds: number) {
    for (const element of this.elements.values()) {
      element.currentTime = seconds;
    }
  }

  async play() {
    const context = this.ensureContext();
    const resume =
      context.state === "suspended" ? context.resume() : Promise.resolve();
    const plays = [...this.elements].map(async ([trackId, element]) => {
      try {
        await element.play();
      } catch (error) {
        // A track removed while play() was pending rejects with AbortError.
        // That is not a playback failure for the tracks that remain.
        if (this.elements.get(trackId) !== element) {
          return;
        }

        throw error;
      }
    });

    await Promise.all([resume, ...plays]);
  }

  hasPlayingElements() {
    return this.getElements().some((element) => !element.paused);
  }

  pause() {
    for (const element of this.elements.values()) {
      element.pause();
    }
  }

  stop() {
    for (const element of this.elements.values()) {
      element.pause();
      element.currentTime = 0;
    }
  }

  /**
   * Starts a track that was added after playback began at the transport's
   * current position, so every available track shares one timeline.
   */
  async joinPlaybackAt(seconds: number, trackIds?: string[]) {
    const entries = (trackIds ?? [...this.elements.keys()])
      .map((trackId) => [trackId, this.elements.get(trackId)] as const)
      .filter(
        (entry): entry is readonly [string, HTMLAudioElement] =>
          entry[1]?.paused === true,
      );

    await Promise.all(
      entries.map(async ([trackId, element]) => {
        element.currentTime = seconds;

        try {
          await element.play();
        } catch (error) {
          if (this.elements.get(trackId) !== element) {
            return;
          }

          throw error;
        }
      }),
    );
  }

  async dispose() {
    if (this.disposed) {
      return;
    }

    this.disposed = true;
    this.onDurationChange = undefined;

    for (const trackId of [...this.elements.keys()]) {
      this.teardownTrack(trackId);
    }

    this.context?.close().catch(() => undefined);
    this.context = undefined;
    this.elements.clear();
    this.settings.clear();
    this.nodes.clear();
    this.durations.clear();
    this.durationListeners.clear();
  }

  private getElements() {
    return [...this.elements.values()];
  }

  private observeDuration(trackId: string, element: HTMLAudioElement) {
    this.clearDurationListener(trackId);

    const updateDuration = () => {
      if (!Number.isFinite(element.duration)) {
        return;
      }

      this.durations.set(trackId, element.duration);
      this.onDurationChange?.(this.getDurationSeconds());
    };

    element.addEventListener("loadedmetadata", updateDuration);
    this.durationListeners.set(trackId, () =>
      element.removeEventListener("loadedmetadata", updateDuration),
    );

    if (element.readyState >= element.HAVE_METADATA) {
      updateDuration();
    }
  }

  private clearDurationListener(trackId: string) {
    const removeListener = this.durationListeners.get(trackId);

    if (!removeListener) {
      return;
    }

    removeListener();
    this.durationListeners.delete(trackId);
  }

  private teardownTrack(trackId: string) {
    const element = this.elements.get(trackId);

    element?.pause();
    this.clearDurationListener(trackId);

    const node = this.nodes.get(trackId);

    if (node) {
      try {
        node.source.disconnect();
        node.panner.disconnect();
      } catch {
        // The audio context may already be closed.
      }

      this.nodes.delete(trackId);
    }

    this.elements.delete(trackId);
    this.settings.delete(trackId);
    this.durations.delete(trackId);
    this.onDurationChange?.(this.getDurationSeconds());
  }

  private applySettings(trackId: string, settings: PreviewSettings) {
    const element = this.elements.get(trackId);

    this.settings.set(trackId, settings);

    if (element) {
      element.volume = settings.volume;
      element.muted = settings.muted;
    }

    const node = this.nodes.get(trackId);

    if (node) {
      node.panner.pan.value = settings.pan;
    }
  }

  private ensureContext() {
    if (this.context) {
      return this.context;
    }

    const AudioContextConstructor =
      window.AudioContext ??
      (
        window as unknown as {
          webkitAudioContext?: typeof AudioContext;
        }
      ).webkitAudioContext;

    this.context = new AudioContextConstructor();

    for (const [trackId, element] of this.elements) {
      this.connect(trackId, element);
    }

    return this.context;
  }

  private connect(trackId: string, element: HTMLAudioElement) {
    if (!this.context || this.nodes.has(trackId)) {
      return;
    }

    const source = this.context.createMediaElementSource(element);
    const panner = this.context.createStereoPanner();
    const settings = this.settings.get(trackId) ?? defaultPreviewSettings;

    panner.pan.value = settings.pan;
    source.connect(panner).connect(this.context.destination);

    this.nodes.set(trackId, { source, panner });
  }
}
