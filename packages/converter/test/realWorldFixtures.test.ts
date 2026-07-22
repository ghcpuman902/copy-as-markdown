import assert from "node:assert/strict";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { describe, it } from "node:test";
import { fileURLToPath } from "node:url";
import {
  convertSelectionHtml,
  loadMeta,
  normalizeMarkdown,
  type FixtureMeta,
} from "../scripts/convert-fixture.js";

/**
 * Offline real-world trust fixtures.
 *
 * Non-goals:
 * - Live network fetches of source pages (HTML is committed)
 * - Auto-updating golden.md from CI
 * - Bit-for-bit HTML archive of full pages
 *
 * Goldens are locked via `pnpm convert-fixture -- <id> --lock-golden` after browser review.
 * Algorithm changes must keep these goldens green, or intentionally re-review and re-lock.
 */

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "fixtures", "real-world");

const listFixtureIds = (): string[] => {
  return readdirSync(ROOT, { withFileTypes: true })
    .filter((entry) => entry.isDirectory())
    .map((entry) => entry.name)
    .filter((id) => existsSync(join(ROOT, id, "selection.html")) && existsSync(join(ROOT, id, "golden.md")));
};

const assertMetaRails = (markdown: string, meta: FixtureMeta, report: { sourceNoteNeeded: boolean }): void => {
  assert.ok(
    markdown.length <= meta.maxChars,
    `markdown length ${markdown.length} exceeds maxChars ${meta.maxChars}`
  );

  for (const needle of meta.mustInclude) {
    assert.match(markdown, new RegExp(needle.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")));
  }

  for (const forbidden of meta.mustNotInclude) {
    assert.doesNotMatch(markdown, new RegExp(forbidden.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")));
  }

  if (meta.expectSourceNote) {
    assert.match(markdown, /Source page:/);
    assert.equal(report.sourceNoteNeeded, true);
  }

  if (meta.expectTableFallback) {
    assert.match(markdown, /- Row \d+:/);
  }
};

describe("real-world trust fixtures (offline golden anchors)", () => {
  const ids = listFixtureIds();

  it("has locked fixtures", () => {
    assert.ok(ids.length >= 6, `Expected at least 6 fixtures, got ${ids.length}: ${ids.join(", ")}`);
  });

  for (const id of ids) {
    it(`matches locked golden for ${id}`, async () => {
      const dir = join(ROOT, id);
      const meta = loadMeta(id);
      const html = readFileSync(join(dir, "selection.html"), "utf8");
      const golden = normalizeMarkdown(readFileSync(join(dir, "golden.md"), "utf8"));

      const { markdown, report } = await convertSelectionHtml(html, meta);

      assert.equal(
        markdown,
        golden,
        `Algo drift for ${id}. Re-run convert-fixture, browser-review, and only then --lock-golden if the change is intentional.`
      );
      assertMetaRails(markdown, meta, report);
    });
  }
});
