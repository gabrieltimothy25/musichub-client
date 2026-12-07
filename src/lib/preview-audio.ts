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

  register(
    trackId: string,
    element: HTMLAudioElement,
    settings: PreviewSettings,
  ) {
    this.elements.set(trackId, element);
    this.applySettings(trackId, settings);

    if (this.context) {
      this.connect(trackId, element);
    }
  }

  unregister(trackId: string) {
    const node = this.nodes.get(trackId);

    node?.source.disconnect();
    node?.panner.disconnect();

    this.elements.delete(trackId);
    this.settings.delete(trackId);
    this.nodes.delete(trackId);
  }

  updateSettings(trackId: string, settings: PreviewSettings) {
    this.applySettings(trackId, settings);
  }

  getElements() {
    return [...this.elements.values()];
  }

  async play() {
    const context = this.ensureContext();

    if (context.state === "suspended") {
      await context.resume();
    }

    await Promise.all(this.getElements().map((element) => element.play()));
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

  async dispose() {
    this.pause();
    this.context?.close().catch(() => undefined);
    this.context = undefined;
    this.elements.clear();
    this.settings.clear();
    this.nodes.clear();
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
