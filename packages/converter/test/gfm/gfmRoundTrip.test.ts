import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { assertConstructRoundTrip, htmlToMarkdown } from "./roundTrip.js";

const PHASE_A_FIXTURES = [
  "headings",
  "paragraphs-breaks",
  "emphasis",
  "code",
  "links-images",
  "lists",
  "blockquotes",
  "thematic-break",
  "escapes",
] as const;

const PHASE_B_FIXTURES = [
  "strikethrough",
  "task-lists",
  "tables",
  "autolinks",
] as const;

describe("GFM round-trip Phase A — CommonMark constructs", () => {
  for (const fixture of PHASE_A_FIXTURES) {
    it(`round-trips ${fixture}`, async () => {
      await assertConstructRoundTrip(fixture);
    });
  }
});

describe("GFM round-trip Phase B — GFM extensions", () => {
  for (const fixture of PHASE_B_FIXTURES) {
    it(`round-trips ${fixture}`, async () => {
      await assertConstructRoundTrip(fixture);
    });
  }

  it("uses row-list fallback for irregular tables instead of false pipe tables", async () => {
    const html = `
      <table>
        <tr><th>Name</th><th colspan="2">Details</th></tr>
        <tr><td>Alpha</td><td>One</td><td>Two</td></tr>
      </table>
    `;
    const markdown = await htmlToMarkdown(html);
    assert.match(markdown, /- Row 1:/);
    assert.doesNotMatch(markdown, /\| --- \|/);
  });
});
