export const trackSamples = {
  guitar: {
    label: "Guitar",
    url: "/audio/guitar.mp3",
    durationSeconds: 8,
  },
  bass: {
    label: "Bass",
    url: "/audio/bass.mp3",
    durationSeconds: 8,
  },
} as const satisfies Record<
  string,
  { label: string; url: string; durationSeconds: number }
>;

export type Instrument = keyof typeof trackSamples;

export const instruments = Object.keys(trackSamples) as Instrument[];

export type Track = {
  id: string;
  studioId: string;
  instrument: Instrument;
  contributorId: string;
};

export function getTrackSample(instrument: Instrument) {
  return trackSamples[instrument];
}

export function getInstrumentLabel(instrument: Instrument) {
  return trackSamples[instrument].label;
}
