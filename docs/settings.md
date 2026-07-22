# Settings

Settings are versioned (`ExtensionSettings.version`) and migrated through
`migrateSettings()` in `apps/extension/src/settings/schema.ts`. They sync via
`browser.storage.sync` when available.

## Defaults

Defaults preserve historical AI-ready behavior:

| Setting | Default |
| --- | --- |
| Shortcut mode | Page shortcut |
| Page shortcut (macOS) | Option+C |
| Page shortcut (Windows/Linux) | Alt+C |
| Profile | `ai-ready` |
| Allow Cmd/Ctrl+C override | Off |

## Shortcut modes

### Page shortcut (default)

Configured on the options page. Matching uses `KeyboardEvent.code` (so Option+C
still matches when the produced character is `ç`). Composition, key-repeat, and
editable targets are ignored.

Standard copy chords (Cmd/Ctrl+C) require an explicit confirmation unless the
user opts in via **Allow overriding the normal copy shortcut**.

### Browser-managed shortcut

Uses the manifest command `convert_html_to_markdown`.

- Chromium: open `chrome://extensions/shortcuts` (cannot update programmatically).
- Firefox: `commands.getAll()`, `commands.update()`, `commands.openShortcutSettings()` when present.
- Safari 26+: configure under Safari Settings → Extensions (cannot open/update from the extension).

## Conversion profiles

| Profile | Behavior |
| --- | --- |
| AI-ready | Clean tracking/redirects, token-aware images, source note when transformed |
| Faithful Markdown | Keep safe selected URLs/images with minimal normalization |
| Referenced clip | AI-ready cleanup plus always-on source citation |

Advanced overrides:

- Image mode: `auto` | `keep-safe-urls` | `describe-only`
- Link mode: `clean` | `preserve-safe`
- Source note: `when-needed` | `always`
