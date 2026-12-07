/**
 * Run `build` or `dev` with `SKIP_ENV_VALIDATION` to skip env validation. This is especially useful
 * for Docker builds.
 */
import "./src/env.js";
import { PHASE_DEVELOPMENT_SERVER } from "next/constants.js";

/**
 * `standalone` output lets the Docker image ship without `node_modules`, but Next.js
 * cannot copy pnpm's symlinked dependencies on Windows without symlink privileges.
 * The Dockerfile opts in; local and CI builds use the regular output.
 */
const isStandalone = process.env.NEXT_STANDALONE === "1";

/**
 * @param {string} phase
 * @returns {import("next").NextConfig}
 */
export default function config(phase) {
  return {
    // Turbopack otherwise overwrites the manifest that `next start` needs.
    distDir: phase === PHASE_DEVELOPMENT_SERVER ? ".next-dev" : ".next",
    output: isStandalone ? "standalone" : undefined,
  };
}
