export type MixExportRequest = {
  simulateFailure: boolean;
};

export type MixExportResult =
  | { ok: true; downloadUrl: string; fileName: string }
  | { ok: false; message: string };

const simulatedExportDelayMs = 1000;
const demoMixUrl = "/audio/friday-demo-mix.mp3";
const demoMixFileName = "friday-demo-mix.mp3";

/**
 * Stands in for rendering the listener's preview while the prototype has no
 * backend. The demo download is a bundled sample mix; the preview settings
 * only decide whether an export can start.
 */
export async function simulateMixExport(
  request: MixExportRequest,
): Promise<MixExportResult> {
  await new Promise((resolve) =>
    setTimeout(resolve, simulatedExportDelayMs),
  );

  if (request.simulateFailure) {
    return {
      ok: false,
      message: "Export failed. Nothing was downloaded.",
    };
  }

  return {
    ok: true,
    downloadUrl: demoMixUrl,
    fileName: demoMixFileName,
  };
}
