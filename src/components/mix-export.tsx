"use client";

import { useRef, useState } from "react";

import { primaryButtonClass, secondaryButtonClass } from "~/lib/button-styles";
import { simulateMixExport } from "~/lib/mix-export";

const unavailableMessage =
  "Export needs at least one unmuted track with volume above zero.";

type ExportState =
  | { status: "idle" }
  | { status: "exporting" }
  | { status: "ready"; downloadUrl: string; fileName: string }
  | { status: "failed"; message: string };

export function MixExport({ hasAudibleTrack }: { hasAudibleTrack: boolean }) {
  const [simulateFailure, setSimulateFailure] = useState(false);
  const [exportState, setExportState] = useState<ExportState>({
    status: "idle",
  });
  const exportInFlight = useRef(false);
  const isExporting = exportState.status === "exporting";

  async function runExport(requestedFailure: boolean) {
    if (exportInFlight.current || !hasAudibleTrack) {
      return;
    }

    exportInFlight.current = true;
    setExportState({ status: "exporting" });

    try {
      const result = await simulateMixExport({
        simulateFailure: requestedFailure,
      });

      if (!result.ok) {
        setExportState({ status: "failed", message: result.message });
        return;
      }

      setExportState({
        status: "ready",
        downloadUrl: result.downloadUrl,
        fileName: result.fileName,
      });
    } finally {
      exportInFlight.current = false;
    }
  }

  async function retryExport() {
    setSimulateFailure(false);
    await runExport(false);
  }

  return (
    <section
      aria-labelledby="mix-export-heading"
      aria-busy={isExporting}
      className="space-y-4 rounded-2xl border border-neutral-800 bg-neutral-900 p-4"
    >
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h3 id="mix-export-heading" className="font-semibold">
            Export mix
          </h3>
          <p className="mt-1 text-sm text-neutral-400">
            Download a sample MP3 of the current preview.
          </p>
        </div>

        <label className="flex items-center gap-2 text-sm text-neutral-300">
          <input
            type="checkbox"
            checked={simulateFailure}
            disabled={isExporting}
            onChange={(event) => setSimulateFailure(event.target.checked)}
            className="h-4 w-4 rounded border-neutral-700 bg-neutral-950"
          />
          Simulate an export failure
        </label>
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <button
          type="button"
          onClick={() => void runExport(simulateFailure)}
          disabled={!hasAudibleTrack || isExporting}
          aria-describedby={
            hasAudibleTrack ? undefined : "mix-export-unavailable"
          }
          className={primaryButtonClass}
        >
          Export mix
        </button>

        {exportState.status === "ready" ? (
          <a
            href={exportState.downloadUrl}
            download={exportState.fileName}
            className={secondaryButtonClass}
          >
            Download {exportState.fileName}
          </a>
        ) : null}
      </div>

      {hasAudibleTrack ? null : (
        <p id="mix-export-unavailable" className="text-sm text-neutral-400">
          {unavailableMessage}
        </p>
      )}

      {exportState.status === "exporting" ? (
        <p role="status" className="text-sm text-neutral-400">
          Exporting mix…
        </p>
      ) : null}

      {exportState.status === "failed" ? (
        <div
          role="alert"
          className="flex flex-wrap items-center gap-3 rounded-2xl border border-red-900 bg-red-950/40 p-4 text-sm text-red-200"
        >
          <p>{exportState.message}</p>
          <button
            type="button"
            onClick={() => void retryExport()}
            disabled={!hasAudibleTrack || isExporting}
            className={secondaryButtonClass}
          >
            Retry
          </button>
        </div>
      ) : null}
    </section>
  );
}
