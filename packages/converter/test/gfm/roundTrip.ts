import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { Window } from "happy-dom";
import type { ConversionOptions } from "../../src/conversionOptions.js";
import { convertHTMLToMarkdown } from "../../src/htmlToProseMirror.js";
import { canonicalizeMarkdown } from "./canonicalize.js";
import { renderGfm } from "./renderGfm.js";

export const ROUND_TRIP_OPTIONS: ConversionOptions = {
  profileId: "faithful",
  imageMode: "keep-safe-urls",
  linkMode: "preserve-safe",
  sourceNoteMode: "when-needed",
  removeHiddenContent: false,
};

const FIXTURE_DIR = join(dirname(fileURLToPath(import.meta.url)), "constructs");

export const loadConstructFixture = (name: string): string => {
  return readFileSync(join(FIXTURE_DIR, `${name}.md`), "utf8").trim();
};

export const htmlToMarkdown = async (
  html: string,
  pageUrl = "https://example.org/gfm-round-trip"
) => {
  const window = new Window({ url: pageUrl });
  window.document.body.innerHTML = html;
  const root = window.document.body;

  const result = await convertHTMLToMarkdown(root as unknown as HTMLElement, {
    pageUrl,
    pageTitle: "GFM round trip",
    options: ROUND_TRIP_OPTIONS,
  });

  assert.ok(result, `Conversion returned null for fixture HTML`);
  assert.equal(result.report.linksCleaned, false, "Round-trip must not clean links");
  assert.doesNotMatch(result.markdown, /Source page:/, "Round-trip must not append source notes");

  return result.markdown.trim();
};

export const assertGfmRoundTrip = async (
  markdown: string,
  label = "GFM fixture"
): Promise<void> => {
  const html = renderGfm(markdown);
  const output = await htmlToMarkdown(html);
  const expected = canonicalizeMarkdown(markdown);
  const actual = canonicalizeMarkdown(output);

  assert.equal(
    actual,
    expected,
    `${label} failed round-trip.\nInput markdown:\n${markdown}\n\nOutput markdown:\n${output}\n\nExpected canonical HTML:\n${expected}\n\nActual canonical HTML:\n${actual}`
  );
};

export const assertConstructRoundTrip = async (fixtureName: string): Promise<void> => {
  const markdown = loadConstructFixture(fixtureName);
  await assertGfmRoundTrip(markdown, fixtureName);
};
