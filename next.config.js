/**
 * Run `build` or `dev` with `SKIP_ENV_VALIDATION` to skip env validation. This is especially useful
 * for Docker builds.
 */
import "./src/env.js";

/**
 * `standalone` output lets the Docker image ship without `node_modules`, but Next.js
 * cannot copy pnpm's symlinked dependencies on Windows without symlink privileges.
 * The Dockerfile opts in; local and CI builds use the regular output.
 */
const isStandalone = process.env.NEXT_STANDALONE === "1";

/** @type {import("next").NextConfig} */
const config = {
  output: isStandalone ? "standalone" : undefined,
};

export default config;
