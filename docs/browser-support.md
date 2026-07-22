# Browser support

| Browser | Build | Runtime status |
| --- | --- | --- |
| Chrome / Chromium | `pnpm build:chrome` → `.output/chrome-mv3` | Supported (primary) |
| Firefox | `pnpm build:firefox` → `.output/firefox-mv3` | Supported when `web-ext lint` is clean and smoke-tested |
| Safari | `pnpm build:safari` → `.output/safari-mv3` | **Gated** — build ≠ support; see `docs/safari-smoke.md` |

All targets are Manifest V3. Firefox builds use `--mv3`. Stable Gecko ID:
`copy-as-markdown@manglekuo.com`.

## Permissions

- `activeTab` — message the active tab for browser-managed commands
- `clipboardWrite` — write Markdown to the clipboard
- `storage` — settings (sync when cloud-backed; local fallback / Safari device-local)

Host access for content scripts uses `<all_urls>` so the **page shortcut** can listen
without a prior command. Browser-managed commands still benefit from `activeTab`.
Conversion never leaves the browser.

## Clipboard

- Chromium / Firefox: prefer writing from the content script (preserves the page-shortcut
  user gesture), with `execCommand` fallback and actionable HTTPS errors.
- Safari: content-script `clipboardWrite` is not honored; Markdown is written from the
  extension background/event-page context after conversion in the content script.
- Non-HTTPS (`http:`) pages may fail Clipboard API writes; errors call this out.

## Settings storage

- Chrome / Firefox: `storage.sync` first, `storage.local` fallback.
- Safari: prefer `storage.local` — Apple’s `storage.sync` does not cloud-sync extension data.

## Restricted pages

Unsupported (selection/injection fails or is blocked):

- Browser UI (`chrome://`, `about:`, settings, extension pages)
- Store listings (Chrome Web Store, AMO)
- Built-in PDF / Reader View and similar privileged documents
- Pages where the user denied site access

## Adapters

Narrow adapters live in `apps/extension/src/browser`:

- Platform detection and editable-target checks
- Runtime family / capability detection
- Storage with sync→local (or Safari local-first) migration
- Commands listing / shortcut settings openers
- Messaging contract for content ↔ background (including clipboard writes)
- Clipboard write with content-first and extension-context paths

Feature-detect APIs. Chrome uses a service worker background; Firefox/Safari use
background scripts in the WXT MV3 output.

## Support guarantees

- Chrome: verified by `pnpm verify` and Chromium fixture e2e.
- Firefox: verified by MV3 build + `web-ext lint` + manifest smoke test.
- Safari: temporary-extension / SafariDriver path must pass before any store or
  README claim of Safari support.
