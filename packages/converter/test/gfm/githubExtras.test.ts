import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { htmlToMarkdown } from "./roundTrip.js";
import { renderGfm } from "./renderGfm.js";

describe("GFM round-trip Phase D — GitHub extras fallback contracts", () => {
  it("preserves alert title and body as readable blockquote text", async () => {
    const html = renderGfm("> [!NOTE]\n> Useful information for the reader.", "tier2");
    const markdown = await htmlToMarkdown(html);

    assert.match(markdown, /NOTE/i);
    assert.match(markdown, /Useful information for the reader/);
    assert.ok(markdown.trim().length > 0);
  });

  it("preserves hand-written GitHub alert HTML without dropping body text", async () => {
    const html = `
      <div class="markdown-alert markdown-alert-note">
        <p class="markdown-alert-title">Note</p>
        <p>Keep this guidance visible in Markdown output.</p>
      </div>
    `;
    const markdown = await htmlToMarkdown(html);

    assert.match(markdown, /Note/);
    assert.match(markdown, /Keep this guidance visible in Markdown output/);
  });

  it("preserves math source text when present in the DOM", async () => {
    const html = `
      <p>The equation <span class="math">E = mc^2</span> is famous.</p>
    `;
    const markdown = await htmlToMarkdown(html);

    assert.match(markdown, /E = mc\^2/);
  });

  it("uses an explicit math placeholder when no source text is available", async () => {
    const html = `
      <p>The equation <span class="MathJax" data-formula="encoded"></span> appears here.</p>
    `;
    const markdown = await htmlToMarkdown(html);

    assert.match(markdown, /(\[Math expression\]|\\\[Math expression\\\])/);
    assert.ok(markdown.trim().length > 0);
  });

  it("serializes Mermaid blocks as fenced mermaid code", async () => {
    const html = `
      <pre><code class="language-mermaid">graph TD;
        A-->B;</code></pre>
    `;
    const markdown = await htmlToMarkdown(html);

    assert.match(markdown, /```mermaid[\s\S]*graph TD;/);
  });

  it("preserves footnote references and definitions in readable form", async () => {
    const html = `
      <p>See the note<sup id="fnref-1"><a href="#fn-1">1</a></sup>.</p>
      <div class="footnotes">
        <p id="fn-1">Footnote body with details.</p>
      </div>
    `;
    const markdown = await htmlToMarkdown(html);

    assert.match(markdown, /Footnote body with details/);
    assert.match(markdown, /note|\[1\]|#fn-1/i);
  });

  it("keeps expanded emoji characters from HTML", async () => {
    const html = `<p>Ship it 🚀 today.</p>`;
    const markdown = await htmlToMarkdown(html);

    assert.match(markdown, /🚀/);
    assert.match(markdown, /Ship it/);
  });

  it("keeps mention links with text and href when navigable", async () => {
    const html = `
      <p>Thanks <a href="https://github.com/octocat" class="user-mention">@octocat</a> for the review.</p>
    `;
    const markdown = await htmlToMarkdown(html);

    assert.match(markdown, /\[?@octocat\]?/);
    assert.match(markdown, /https:\/\/github\.com\/octocat/);
  });

  it("keeps issue reference links with text and href when navigable", async () => {
    const html = `
      <p>Fixed in <a href="https://github.com/org/repo/issues/123">#123</a>.</p>
    `;
    const markdown = await htmlToMarkdown(html);

    assert.match(markdown, /#123/);
    assert.match(markdown, /https:\/\/github\.com\/org\/repo\/issues\/123/);
  });
});
