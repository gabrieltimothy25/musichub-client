# MusicHub client

MusicHub's web client: Next.js App Router, TypeScript, and Tailwind CSS, from
the [T3 Stack](https://create.t3.gg/). The backend is a separate repository, so
this project currently runs on its own with mock data.

## Requirements

- Node.js 22+
- pnpm 12

## Run the app

```bash
pnpm install
pnpm dev
```

Open <http://localhost:3000>.

To run the production build instead:

```bash
pnpm build
pnpm start
```

## Run the tests

End-to-end tests use Playwright and start the app themselves.

```bash
pnpm exec playwright install chromium  # once per machine
pnpm test
```

Set `CI=1` to run them against a production build (`pnpm build` first) with
retries and single-worker execution, matching CI.

## Checks

```bash
pnpm lint
pnpm typecheck
pnpm format:check
```

## Docker

```bash
docker build -t musichub-client .
docker run --rm -p 3000:3000 musichub-client
```

## Layout

```
e2e/        Playwright tests
src/app/    Pages and layouts
src/styles/ Global Tailwind CSS
```
