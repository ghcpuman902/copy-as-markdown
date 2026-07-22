# Contributing

## Prerequisites

- Node.js 22+
- [pnpm](https://pnpm.io) (see `packageManager` in the root `package.json`)

## Required gate

Before opening a PR:

```sh
pnpm verify
```

That runs typecheck, unit tests, and a Chrome MV3 production build.

Also useful:

```sh
pnpm test:e2e
pnpm build:firefox
pnpm lint
pnpm audit --audit-level=high   # when dependencies change
```

## Architecture

- `packages/converter` — portable conversion/sanitization. No `browser` / `chrome` APIs.
- `apps/extension` — WXT app: content script, background, options UI, and adapters under `src/browser`.

Keep product behavior selection-first and local. Do not add crawling, reader-mode extraction, or remote conversion.

## Conversion policy changes

1. Prefer explicit `ConversionOptions` / profiles over hard-coded behavior.
2. Add or update fixture tests under `packages/converter`.
3. If output becomes lossy (cleaned URLs, summarized images), keep a source note path.
4. Defaults must preserve AI-ready behavior unless intentionally versioned.

## Extension / adapter changes

1. Feature-detect browser APIs; do not assume WXT typings imply runtime support.
2. Keep conversion + clipboard writes in the content script for page shortcuts (user gesture).
3. Share the `copySelection` coordinator between page keys and background commands.
4. Never intercept shortcuts during IME composition, key repeat, or inside editable fields.
5. Do not claim Safari support from a successful build alone — see `docs/safari-smoke.md`.

## Commits and releases

Release Please maintains the changelog and version bumps. Store submission is gated; see `docs/releasing.md`.
