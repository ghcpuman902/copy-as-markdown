# Copy as Markdown

Select web content, press <kbd>Alt</kbd>+<kbd>C</kbd>, then paste structured Markdown anywhere. The extension preserves useful document semantics—headings, links, lists, code, images, and tables—while keeping conversion local to the browser.

## Why

Browser copy normally places plain text and rich HTML on the clipboard. Many AI chat inputs and other plaintext destinations accept only the plain-text representation, losing link destinations, table relationships, headings, and image descriptions.

Copy as Markdown is a selection-first bridge: the user chooses the relevant fragment and the extension turns its live DOM structure into portable Markdown. This is especially useful for private or authenticated pages, dynamic application state, a single section of a long page, and contexts where sharing a URL or screenshot is insufficient.

## Context-aware conversion

The converter intentionally optimizes for useful context, rather than blindly reproducing every byte of a page:

- Resolves relative links, removes unsafe links, and reduces common tracking/redirect URLs.
- Excludes safely identifiable non-visible content.
- Preserves normal images when they are inexpensive; summarizes low-priority image URLs when a selection would otherwise consume excessive AI context.
- Adds a source note when links or images were materially transformed.
- Emits Markdown tables for simple semantic tables and a readable row-list fallback for merged or irregular tables.

All default processing happens in the browser. The extension does not fetch page content or send it to an external service.

## Scope

This is not reader mode, a crawler, or a full-page archival format. It converts the content the user selected. Its output is designed for immediate pasting into AI tools, notes, messages, and Markdown files.

For archival workflows, future output profiles may add capture metadata, asset handling, and HTML fallbacks. The core conversion code must remain usable independently from the browser extension.

## Development

This project uses pnpm.

```sh
pnpm install
pnpm typecheck
pnpm test
pnpm build
pnpm audit --audit-level=high
```

The build writes the unpacked extension to `dist/`. Load that directory as an unpacked extension while developing.

## Contributing

- Keep the conversion core independent of Chrome APIs. Selection capture, keyboard commands, clipboard writes, and settings belong in browser adapters.
- Make sanitization deterministic. Preserve meaningful visible content; only remove content with a clear safety or visibility rule.
- Never silently discard meaningful images or structures. Use an explicit placeholder or a readable fallback when Markdown cannot represent the source faithfully.
- Preserve source provenance whenever output is summarized or cleaned.
- Add fixture-based regression coverage for every conversion-policy change. Tests must not require live websites.
- Run `pnpm typecheck`, `pnpm test`, and `pnpm build` before submitting a change.

## Roadmap

- Finish fixture-driven verification of the context-aware sanitizer.
- Add user-selectable output profiles and settings.
- Extract the DOM-to-Markdown core as a documented npm package.
- Add Firefox and Safari browser adapters while keeping the conversion core shared.

Made by [Mangle Kuo](https://manglekuo.com)

