/**
 * Curated GFM spec corpus round-trip tests.
 *
 * Non-goals:
 * - Bit-identical markdown string match
 * - Preserving reference-link definitions after HTML render
 * - Round-tripping arbitrary unsafe raw HTML
 * - Matching GitHub proprietary HTML class names / data attributes
 */
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { describe, it } from "node:test";
import { fileURLToPath } from "node:url";
import { assertGfmRoundTrip } from "./roundTrip.js";

type SpecExample = {
  id: string;
  section: string;
  markdown: string;
  reason?: string;
};

type SpecCorpus = {
  included: SpecExample[];
  skipped: SpecExample[];
};

const SPEC_PATH = join(dirname(fileURLToPath(import.meta.url)), "spec-examples.json");
const corpus = JSON.parse(readFileSync(SPEC_PATH, "utf8")) as SpecCorpus;

describe("GFM round-trip Phase C — curated spec corpus", () => {
  it("includes at least 60 curated examples", () => {
    assert.ok(corpus.included.length >= 60, `Expected >= 60 included examples, got ${corpus.included.length}`);
  });

  it("documents every skipped example with a reason", () => {
    for (const example of corpus.skipped) {
      assert.ok(example.reason, `Skipped example ${example.id} must include a reason`);
    }
  });

  for (const example of corpus.included) {
    it(`round-trips ${example.id} (${example.section})`, async () => {
      await assertGfmRoundTrip(example.markdown, example.id);
    });
  }
});
