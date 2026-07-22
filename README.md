# Copy as Markdown

Most notes apps, docs, and AI chat inputs accept plain text. When you copy from the web, that is often all they receive—even though the browser also put rich HTML on the clipboard. Headings flatten. Link destinations vanish. Tables become a jumble of lines. Image context disappears.

Copy as Markdown is a selection-first bridge. You choose the fragment that matters; the extension reads the live DOM for that selection and converts it to portable Markdown you can paste anywhere—without sending the page to a server.

Select content on the page, press <kbd>Option</kbd>/<kbd>Alt</kbd>+<kbd>C</kbd> (configurable), then paste structured Markdown anywhere. Conversion runs entirely in your browser when you trigger a copy.

## Why

Browser copy normally places plain text and rich HTML on the clipboard. Many destinations accept only the plain-text representation, losing link destinations, table structure, headings, and image context.

Copy as Markdown targets Markdown instead: a plain-text format that still carries structure. The result travels cleanly into notes, docs, GitHub, Slack, or an LLM prompt—without rebuilding layout by hand.

## Workspace layout

```text
apps/extension/          WXT Manifest V3 extension (Chrome, Firefox, Safari builds)
packages/converter/      Private, browser-API-free DOM → Markdown converter
```

The converter package stays `private: true` in this repository. Publishing it to npm is intentionally out of scope here.

## Context-aware conversion

Different workflows need different trade-offs. Choose a profile in the options page, or fine-tune image, link, and source-note behaviour.

| Profile | Behaviour |
| --- | --- |
| AI-ready (default) | Cleans tracking/redirect URLs, resolves relative links, keeps selections lean for LLM context |
| Faithful Markdown | Minimal normalisation; preserves safe URLs and images closely |
| Referenced clip | AI-ready cleanup plus an explicit source citation on every copy |

- Resolves relative links, removes unsafe links, and (in AI-ready mode) reduces common tracking/redirect URLs.
- Excludes safely identifiable non-visible content.
- Preserves meaningful images when practical; summarises low-priority image URLs when a selection would otherwise bloat AI context.
- Adds a source note when links or images were materially transformed (or always, in referenced mode)—never a silent lossy copy.
- Emits Markdown tables for simple semantic tables and a readable row-list fallback for merged or irregular tables.

GitHub Flavoured Markdown support includes strikethrough, task lists, and improved table handling for common web content.

## Scope

This is not reader mode, a crawler, or a full-page archival format. It converts the content the user selected.

## Development

```sh
pnpm install
pnpm verify                 # typecheck + unit tests + Chrome build
pnpm test:e2e               # fixture / manifest smoke tests
pnpm build:chrome
pnpm build:firefox          # Firefox MV3
pnpm build:safari           # Safari MV3 package only — support is gated
pnpm lint                   # Firefox web-ext lint
pnpm package:all            # Chrome + Firefox zips
```

Load the unpacked build from `apps/extension/dist/chrome-mv3` (or `firefox-mv3` / `safari-mv3`). Run `pnpm build:chrome` first — `dist/` is gitignored build output, not source.

Open the options page to configure conversion profiles, image/link handling, source notes, and page vs browser-managed shortcuts.

## Verification

Tier-1 GFM round-trip coverage is enforced by deterministic tests in `packages/converter/test/gfm/`:

- Construct fixtures for CommonMark and GFM extensions
- A curated spec corpus (`spec-examples.json`, 67 included examples)
- GitHub-only renderer fallback contracts (alerts, math, Mermaid, footnotes, emoji, mentions)

Real-world trust fixtures pin **hydrated HTML selections** (MDN, W3C, Wikipedia, galleries) under `packages/converter/test/fixtures/real-world/`. Offline tests compare conversion against locked `golden.md` files so algorithm changes are judged by human-reviewed output—not the reverse. Capture and golden review use `pnpm --filter @copy-as-markdown/converter convert-fixture`; CI never fetches live pages.

Run `pnpm test` in the converter package or `pnpm verify` at the repo root.

## Docs

- [CONTRIBUTING.md](./CONTRIBUTING.md)
- [docs/settings.md](./docs/settings.md)
- [docs/browser-support.md](./docs/browser-support.md)
- [docs/releasing.md](./docs/releasing.md)
- [docs/safari-smoke.md](./docs/safari-smoke.md)
- [SOURCE_CODE_REVIEW.md](./SOURCE_CODE_REVIEW.md) (Firefox AMO)

Made by [Mangle Kuo](https://manglekuo.com)
