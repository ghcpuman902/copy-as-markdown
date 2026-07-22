# Firefox source code review notes

Extension ID: `copy-as-markdown@manglekuo.com`

## How to build

```sh
pnpm install --frozen-lockfile
pnpm build:firefox
```

Unpacked output: `apps/extension/.output/firefox-mv3`

Zip for AMO:

```sh
pnpm zip:firefox
```

## Third-party libraries

Runtime conversion depends on ProseMirror packages pulled through
`@copy-as-markdown/converter` (see `packages/converter/package.json`). The
extension shell is built with [WXT](https://wxt.dev). No remote code is
executed at runtime.

## Privileged APIs / permissions

- `activeTab`, `clipboardWrite`, `storage`
- Content script matches `<all_urls>` to convert the user’s current selection
- No `nativeMessaging`, no downloads, no webRequest modification

## Data collection

Conversion and clipboard writes are local. Settings sync through
`browser.storage.sync` when available. The extension does not send page content
to a remote server. Manifest declares
`browser_specific_settings.gecko.data_collection_permissions.required: ["none"]`.

## Test / verify

```sh
pnpm verify
pnpm build:firefox
pnpm --filter @copy-as-markdown/extension exec web-ext lint --source-dir .output/firefox-mv3
```
