---
name: Context-aware Markdown copy
overview: Add a deterministic, context-aware sanitizer that preserves useful images and links for small selections, but summarizes expensive image payloads and removes URL/hidden-content noise from large selections. The policy will favor what a human sees and selected, while retaining the source page so an AI can inspect omitted details with a browser.
todos:
  - id: sanitize-selection
    content: Implement URL cleanup, visibility filtering, metadata capture, and dynamic image policy
    status: completed
  - id: integrate-conversion
    content: Integrate sanitization, source notes, empty-selection guards, and reliable MV3 responses
    status: completed
  - id: harden-serialization
    content: Correct table serialization and preserve complex cell content safely
    status: completed
  - id: verify-policy
    content: Add deterministic tests and verify the Amazon fixture, build, types, and audit
    status: completed
isProject: false
---

# Context-aware Markdown copy

## Policy
- Capture page URL/title and selected-image metadata in [`src/content-script.js`](/Users/manglekuo/dev/chrome/clipboardToMarkdown/src/content-script.js), including rendered dimensions when available, then sanitize before ProseMirror conversion.
- Add a focused sanitizer/policy module at [`src/selectionSanitizer.ts`](/Users/manglekuo/dev/chrome/clipboardToMarkdown/src/selectionSanitizer.ts):
  - Resolve relative image and anchor URLs against the source page.
  - Remove link wrappers for `javascript:`, empty `#`, and unsafe schemes while preserving visible text.
  - Unwrap common redirect targets, remove known tracking parameters, and fall back to origin/path for abnormally long query URLs.
  - Prefer image descriptions in this order: `aria-label`, `alt`, `title`, linked/nearby text, then `Image N`.
  - Ignore clearly decorative images when they are tiny and undescribed.
- Use a deterministic dynamic image allowance:
  - Preserve all normal image URLs when their combined Markdown cost is small relative to the non-image selection: 20% of text length, clamped to 2,000–8,000 characters.
  - Preserve a sole image as the human-intent exception, with a 64 KB hard ceiling so a multi-megabyte data URI cannot exhaust a chat context.
  - If over budget, rank images by meaningful description, rendered area, linked-content relevance, and stable document order; retain at most `ceil(sqrt(meaningful image count))`, capped at 6, while also respecting the character budget.
  - Use dimensions only for relevance/ranking; URL or base64 length is the actual context cost.
  - Replace omitted images in place with compact text such as `[Image 4: product description — source: https://host/path…]`; never emit truncated base64/blob data.
- Append one source note only when content was summarized or a destination was materially cleaned: `Source page: [title](absolute URL)` plus a short statement that full image URLs were omitted and can be inspected with a browser.

## Conversion and sample issues
- Extend [`src/htmlToProseMirror.ts`](/Users/manglekuo/dev/chrome/clipboardToMarkdown/src/htmlToProseMirror.ts) to accept conversion context/report data and append the source note without changing normal small-copy output.
- Before conversion, exclude safely identifiable non-visible content (`hidden`, `aria-hidden`, inline/computed hidden nodes when metadata mapping is reliable). This addresses the sample’s repeated sustainability panels, duplicate prices, and accessibility-only text without applying risky global text deduplication.
- Keep visible repeated product information intact; do not blindly deduplicate strings.
- Guard empty/collapsed selections in [`src/content-script.js`](/Users/manglekuo/dev/chrome/clipboardToMarkdown/src/content-script.js); never clear the clipboard or write `"null"` after a failed conversion.
- Make the Manifest V3 message listener explicitly keep its response channel open and only acknowledge success after clipboard writing completes.
- Harden table output in [`src/htmlToProseMirror.ts`](/Users/manglekuo/dev/chrome/clipboardToMarkdown/src/htmlToProseMirror.ts): only create a Markdown header separator for real header rows, escape cell pipes/newlines, retain complex cell content, and use a safe fallback for irregular spans rather than emitting misleading tables.

## Verification
- Add tests in [`src/selectionSanitizer.test.ts`](/Users/manglekuo/dev/chrome/clipboardToMarkdown/src/selectionSanitizer.test.ts) covering: one normal image, one huge base64 image, short multi-image selections, large galleries, missing descriptions, tiny icons, relative URLs, Amazon-style redirect/tracking URLs, unsafe links, deterministic ordering, empty selections, and representative tables.
- Update [`package.json`](/Users/manglekuo/dev/chrome/clipboardToMarkdown/package.json) with a real test command and only the minimal test dependency needed.
- Re-run the Amazon fixture through the cleanup path and compare size/structure against [`amazon-copy-result-old.txt`](/Users/manglekuo/dev/chrome/clipboardToMarkdown/amazon-copy-result-old.txt), then run type-check, tests, build, and `pnpm audit`.