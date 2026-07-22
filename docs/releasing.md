# Releasing

## Versioning

Release Please opens release PRs from conventional commits and updates:

- root / workspace package versions
- `apps/extension/wxt.config.ts` manifest version (`x-release-please-version`)
- `CHANGELOG.md`

A published GitHub Release triggers `.github/workflows/publish.yml`, which
packages Chrome/Firefox zips and attaches the Safari MV3 build artifact.

## Local packaging

```sh
pnpm package:all    # chrome + firefox zips
pnpm build:safari   # attach Safari artifact separately
```

## Chrome Web Store

1. Complete the **first** listing manually in the Developer Dashboard (privacy,
   listing, screenshots).
2. Configure secrets: `CWS_PUBLISHER_ID`, `CWS_EXTENSION_ID`, `CWS_CLIENT_ID`,
   `CWS_CLIENT_SECRET`, `CWS_REFRESH_TOKEN`.
3. Set repository variable `CWS_ENABLE_SUBMIT=true` only after the first manual
   upload succeeds.
4. Automation uses **API v2 only** via `scripts/publish-chrome-web-store.mjs`.
   Prefer `STAGED_PUBLISH` for updates. Do not introduce v1 endpoints (retired
   2026-10-15).

## Firefox AMO

1. First listed submission is manual. Include source ZIP + `SOURCE_CODE_REVIEW.md`.
2. Gecko ID is fixed: `copy-as-markdown@manglekuo.com`.
3. Secrets: `AMO_API_KEY`, `AMO_API_SECRET`.
4. Set `AMO_ENABLE_SUBMIT=true` only after the first manual listing.

```sh
pnpm build:firefox
pnpm zip:firefox
# Submit with web-ext sign --channel listed once gating is enabled
```

## Safari / App Store

CI builds and uploads the `safari-mv3` artifact. Xcode wrapping, signing,
TestFlight, and App Store submission stay manual until Safari 26 smoke coverage
in `docs/safari-smoke.md` is green.
