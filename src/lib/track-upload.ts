import { type Instrument, type Track } from "~/lib/tracks";

export type TrackUploadRequest = {
  studioId: string;
  instrument: Instrument;
  contributorId: string;
  simulateFailure: boolean;
};

export type TrackUploadResult =
  { ok: true; track: Track } | { ok: false; message: string };

const simulatedUploadDelayMs = 700;

/**
 * Stands in for a real upload while the prototype has no backend.
 * The failure is selected in the UI so testers can see the error state
 * without relying on a network failure.
 */
export async function simulateTrackUpload(
  request: TrackUploadRequest,
): Promise<TrackUploadResult> {
  await new Promise((resolve) => setTimeout(resolve, simulatedUploadDelayMs));

  if (request.simulateFailure) {
    return {
      ok: false,
      message: "Upload failed. No track was added.",
    };
  }

  return {
    ok: true,
    track: {
      id: crypto.randomUUID(),
      studioId: request.studioId,
      instrument: request.instrument,
      contributorId: request.contributorId,
    },
  };
}
