# Real-world trust fixtures

These fixtures pin **hydrated HTML selections** captured from public docs pages. Offline tests convert them to Markdown and compare against locked `golden.md` files so algorithm changes are judged by fixed human-reviewed output.

## Layout

```text
<fixture-id>/
  selection.html   # trimmed hydrated DOM fragment (committed)
  meta.json        # sourceUrl, capturedAt, selector, budgets, rails
  golden.md        # locked after convert + review (committed)
  candidate.md     # convert-fixture output (gitignored)
```

## Capture (authoring only — never in CI)

1. Open the source URL in a real browser and wait for hydration.
2. Extract `outerHTML` of a stable selection root (article / table container), not the full document.
3. Save as `selection.html` and fill `meta.json` (`sourceUrl`, `capturedAt`, `selector`, `pageTitle`).
4. Prefer fragments under ~200–300 KB.

## Convert and lock golden

```sh
pnpm --filter @copy-as-markdown/converter convert-fixture -- <fixture-id>
# review candidate.md (optionally render in a browser)
pnpm --filter @copy-as-markdown/converter convert-fixture -- <fixture-id> --lock-golden
```

Rules:

- Do **not** invent `golden.md` without running the converter.
- If output is wrong for humans, fix the converter and re-run — do not weaken budgets to hide bloat.
- After goldens are locked, CI must not regenerate them. Algo regressions fix the algorithm; intentional improvements re-review and re-lock goldens.

## Offline tests

`pnpm test` loads committed `selection.html` + `golden.md` only. No live network fetches.
