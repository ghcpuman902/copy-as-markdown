# Safari smoke verification (manual / optional CI)

Safari support is **gated**. A successful `pnpm build:safari` only proves the
MV3 package builds. Do not claim Safari support until the checklist below passes
on Safari 26+.

## Packaging notes

As of 2026, App Store Connect can package a pure Safari Web Extension without a
local Xcode wrapper for simple cases. Xcode remains useful for temporary loading
and for any native messaging. See `docs/releasing.md`.

## Temporary extension load

1. `pnpm build:safari`
2. Load `apps/extension/.output/safari-mv3` via App Store Connect’s Safari Web
   Extension Packager, or convert/load with Xcode
   (`xcrun safari-web-extension-converter`) for local debugging.
3. Enable the extension in Safari Settings → Extensions.
4. Grant the extension access to the test page.

## Smoke checklist

- [ ] Selection capture on a normal HTTPS article page returns Markdown.
- [ ] Page shortcut (default Option+C) copies without writing in inputs.
- [ ] Browser-managed command (if assigned) triggers conversion.
- [ ] Clipboard write succeeds via the **extension-context** path (not content-script-only).
- [ ] Options page loads and persists settings on-device (`storage.local` preferred).
- [ ] Empty selection reports a clear error and does not corrupt the clipboard.
- [ ] Restricted pages (Safari UI / denied sites) fail with a clear console warning.

## SafariDriver (optional automation)

Until the SafariDriver workflow is stable, keep it **non-blocking** in CI:

```sh
pnpm build:safari
# Then run a local SafariDriver suite that loads the temporary extension,
# selects fixture DOM, triggers the page shortcut, and asserts clipboard text.
```

App Store / TestFlight signing and submission remain manual. See
`docs/releasing.md`.
