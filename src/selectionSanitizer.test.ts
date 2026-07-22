import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { describe, it } from "node:test";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { Window } from "happy-dom";
import { resolveConversionOptions } from "./conversionOptions";
import {
  buildImagePlaceholder,
  buildSourceNote,
  collectImageMetadata,
  computeImageBudget,
  computeMaxKeepCount,
  decideImagePolicy,
  sanitizeSelection,
  type ImageMetadata,
  type SanitizeReport,
} from "./selectionSanitizer";
import { sanitizeHref, truncateUrlForDisplay } from "./urlUtils";
import { convertHTMLToMarkdown } from "./htmlToProseMirror";

const FIXTURE_DIR = join(dirname(fileURLToPath(import.meta.url)), "..", "test", "fixtures");

const createDocument = (
  html: string,
  url = "https://www.amazon.co.uk/s?k=test"
): { window: Window; root: HTMLElement } => {
  const window = new Window({ url });
  window.document.body.innerHTML = html;
  return {
    window,
    root: window.document.body.firstElementChild as unknown as HTMLElement,
  };
};

const readFixture = (name: string): string => {
  return readFileSync(join(FIXTURE_DIR, name), "utf8");
};

const makeImage = (overrides: Partial<ImageMetadata> & Pick<ImageMetadata, "index" | "src">): ImageMetadata => ({
  description: overrides.description ?? `Image ${overrides.index + 1}`,
  width: overrides.width ?? 200,
  height: overrides.height ?? 200,
  area: overrides.area ?? (overrides.width ?? 200) * (overrides.height ?? 200),
  isDecorative: overrides.isDecorative ?? false,
  isLinked: overrides.isLinked ?? false,
  cost: overrides.cost ?? (overrides.src.length + 20),
  index: overrides.index,
  src: overrides.src,
});

describe("urlUtils", () => {
  it("resolves relative urls and strips tracking params", () => {
    const result = sanitizeHref(
      "/dp/B0EXAMPLE?qid=123&keywords=cable&ref=sr_1_1",
      "https://www.amazon.co.uk/s?k=test"
    );

    assert.equal(result.href, "https://www.amazon.co.uk/dp/B0EXAMPLE");
    assert.equal(result.changed, true);
  });

  it("unwraps amazon redirect targets", () => {
    const result = sanitizeHref(
      "/sspa/click?url=%2FSuperbat-Adapter%2Fdp%2FB0CZNZL44X%2Fref%3Dsr_1_1&aref=abc&qid=1",
      "https://www.amazon.co.uk/s?k=test"
    );

    assert.equal(result.href, "https://www.amazon.co.uk/Superbat-Adapter/dp/B0CZNZL44X");
    assert.equal(result.reason, "unwrapped");
  });

  it("drops javascript and empty hash links", () => {
    assert.equal(sanitizeHref("javascript:void(0)", "https://example.com").href, null);
    assert.equal(sanitizeHref("#", "https://example.com").href, null);
  });

  it("truncates long urls for display", () => {
    const truncated = truncateUrlForDisplay(
      "https://m.media-amazon.com/images/I/614a4p4MA1L._AC_UY218_.jpg?foo=1&bar=2"
    );
    assert.ok(truncated.length <= 97);
    assert.match(truncated, /^https:\/\/m\.media-amazon\.com\//);
  });
});

describe("image policy", () => {
  it("computes a dynamic budget clamped between 2k and 8k", () => {
    assert.equal(computeImageBudget(100), 2000);
    assert.equal(computeImageBudget(20_000), 4000);
    assert.equal(computeImageBudget(100_000), 8000);
  });

  it("keeps a single normal image even when budget is tight", () => {
    const decision = decideImagePolicy(
      [
        makeImage({
          index: 0,
          src: "https://cdn.example.com/product.jpg",
          cost: 3000,
        }),
      ],
      100
    );

    assert.deepEqual(decision.keepFull, [true]);
    assert.equal(decision.keptCount, 1);
  });

  it("summarizes a single huge base64 image", () => {
    const huge = `data:image/png;base64,${"A".repeat(70_000)}`;
    const decision = decideImagePolicy(
      [makeImage({ index: 0, src: huge, cost: huge.length })],
      5000
    );

    assert.deepEqual(decision.keepFull, [false]);
    assert.equal(decision.summarizedCount, 1);
  });

  it("keeps short multi-image selections under budget", () => {
    const images = [
      makeImage({ index: 0, src: "https://cdn.example.com/a.jpg", cost: 40 }),
      makeImage({ index: 1, src: "https://cdn.example.com/b.jpg", cost: 40 }),
      makeImage({ index: 2, src: "https://cdn.example.com/c.jpg", cost: 40 }),
    ];
    const decision = decideImagePolicy(images, 5000);
    assert.deepEqual(decision.keepFull, [true, true, true]);
  });

  it("limits large galleries with deterministic ranking", () => {
    const images = Array.from({ length: 16 }, (_, index) =>
      makeImage({
        index,
        src: `https://cdn.example.com/${index}.jpg?${"x".repeat(500)}`,
        cost: 600,
        description: index === 3 ? "Hero product photo" : `Thumb ${index}`,
        area: index === 3 ? 1200 * 1200 : 100 * 100,
        isLinked: index === 3,
      })
    );

    const decision = decideImagePolicy(images, 10_000);
    assert.equal(computeMaxKeepCount(16), 4);
    assert.ok(decision.keptCount <= 4);
    assert.ok(decision.keptCount >= 1);
    assert.equal(decision.keepFull[3], true);
    assert.ok(decision.summarizedCount > 0);
  });

  it("builds compact placeholders without truncating base64 payloads", () => {
    const placeholder = buildImagePlaceholder(
      2,
      "Adapter cable",
      "https://m.media-amazon.com/images/I/61xdtljEQWL._AC_UY218_.jpg"
    );
    assert.match(placeholder, /^\[Image 2: Adapter cable — source: https:\/\//);
    assert.ok(!placeholder.includes("base64"));
  });
});

describe("sanitizeSelection", () => {
  it("removes hidden nodes and cleans unsafe anchors", () => {
    const { root } = createDocument(`
      <div>
        <p>Visible</p>
        <div hidden>Hidden copy</div>
        <div aria-hidden="true">Screen reader only</div>
        <a href="javascript:void(0)">Sponsored</a>
        <a href="/dp/B0EXAMPLE?qid=1&keywords=cable">Product</a>
      </div>
    `);

    const result = sanitizeSelection(root, {
      pageUrl: "https://www.amazon.co.uk/s?k=test",
      pageTitle: "Amazon search",
    });

    assert.equal(result.root.textContent?.includes("Hidden copy"), false);
    assert.equal(result.root.textContent?.includes("Screen reader only"), false);
    assert.equal(result.root.querySelector('a[href^="javascript"]'), null);
    assert.equal(
      result.root.querySelector("a")?.getAttribute("href"),
      "https://www.amazon.co.uk/dp/B0EXAMPLE"
    );
    assert.equal(result.report.linksCleaned, true);
    assert.equal(result.report.hiddenRemoved, true);
  });

  it("drops tiny undescribed icons and preserves described images under budget", () => {
    const { root } = createDocument(`
      <div>
        <p>${"Product details ".repeat(40)}</p>
        <img src="/icon.png" width="16" height="16" alt="" />
        <img src="/hero.jpg" width="400" height="400" alt="Hero cable" />
      </div>
    `);

    const result = sanitizeSelection(root, {
      pageUrl: "https://example.com/item",
      pageTitle: "Item",
    });

    assert.equal(result.root.querySelectorAll("img").length, 1);
    assert.equal(result.report.removedImageCount, 1);
    assert.equal(result.report.keptImageCount, 1);
  });

  it("collects aria-label descriptions preferentially", () => {
    const { root } = createDocument(`
      <div>
        <img src="/a.jpg" alt="fallback" aria-label="Preferred label" width="100" height="100" />
      </div>
    `);

    const images = collectImageMetadata(root, "https://example.com");
    assert.equal(images[0]?.description, "Preferred label");
  });
});

describe("convertHTMLToMarkdown", () => {
  it("returns null for empty selections", async () => {
    const { root } = createDocument(`<div>   </div>`);
    const result = await convertHTMLToMarkdown(root, {
      pageUrl: "https://example.com",
      pageTitle: "Example",
    });
    assert.equal(result, null);
  });

  it("serializes header tables and escapes pipes", async () => {
    const { root } = createDocument(`
      <div>
        <table>
          <tr><th>Name</th><th>Val|ue</th></tr>
          <tr><td>Ada</td><td>1|2</td></tr>
        </table>
      </div>
    `);

    const result = await convertHTMLToMarkdown(root, {
      pageUrl: "https://example.com/table",
      pageTitle: "Table",
    });

    assert.ok(result);
    assert.match(result.markdown, /\| \*\*Name\*\* \| \*\*Val\\\|ue\*\* \|/);
    assert.match(result.markdown, /\| --- \| --- \|/);
    assert.match(result.markdown, /\| Ada \| 1\\\|2 \|/);
  });

  it("falls back for colspan tables", async () => {
    const { root } = createDocument(`
      <div>
        <table>
          <tr><td colspan="2">Wide</td></tr>
          <tr><td>A</td><td>B</td></tr>
        </table>
      </div>
    `);

    const result = await convertHTMLToMarkdown(root, {
      pageUrl: "https://example.com/table",
      pageTitle: "Table",
    });

    assert.ok(result);
    assert.match(result.markdown, /- Row 1: Wide/);
    assert.match(result.markdown, /- Row 2: A \| B/);
  });

  it("appends a source note when images are summarized", async () => {
    const manyImages = Array.from({ length: 12 }, (_, index) => {
      const src = `https://cdn.example.com/${index}.jpg?${"pad".repeat(200)}`;
      return `<img src="${src}" alt="Product ${index}" width="300" height="300" />`;
    }).join("");

    const { root } = createDocument(`
      <div>
        <p>${"Search result item details go here. ".repeat(30)}</p>
        ${manyImages}
      </div>
    `);

    const result = await convertHTMLToMarkdown(root, {
      pageUrl: "https://example.com/results",
      pageTitle: "Results",
    });

    assert.ok(result);
    assert.equal(result.report.imagesSummarized, true);
    assert.match(result.markdown, /Source page: \[Results\]\(https:\/\/example.com\/results\)/);
    assert.match(result.markdown, /Some images were summarized/);
  });

  it("produces a compact amazon-like selection", async () => {
    const tracking =
      "/sspa/click?ie=UTF8&url=%2FSuperbat-Adapter%2Fdp%2FB0CZNZL44X%2Fref%3Dsr_1_1&aref=rx2lieQtWP&qid=1784726120&keywords=F%2BMale";
    const { root } = createDocument(`
      <div>
        <h2>Results</h2>
        <div hidden>Duplicate accessibility panel</div>
        <a href="${tracking}">
          <img src="https://m.media-amazon.com/images/I/614a4p4MA1L._AC_UY218_.jpg" alt="Sponsored Ad – Superbat cable" width="160" height="160" />
        </a>
        <a href="javascript:void(0)">SponsoredSponsored</a>
        <a href="${tracking}">Superbat F-type Male to SMA Male</a>
        <a href="${tracking}">£7.69</a>
        <a href="${tracking}">
          <img src="https://m.media-amazon.com/images/I/61xdtljEQWL._AC_UY218_.jpg" alt="Sponsored Ad – Ahoaepy connector" width="160" height="160" />
        </a>
        <a href="${tracking}">2PCS SMA to F Type Coax Connector</a>
        <a href="${tracking}">
          <img src="https://m.media-amazon.com/images/I/61vxHi6AC6L._AC_UY218_.jpg" alt="Sponsored Ad – SEYUGOPTI adapter" width="160" height="160" />
        </a>
        <a href="${tracking}">2-Pack Gold Plated SMA Male</a>
      </div>
    `);

    const result = await convertHTMLToMarkdown(root, {
      pageUrl: "https://www.amazon.co.uk/s?k=F+Male+SMA+Male",
      pageTitle: "Amazon.co.uk: F Male → SMA Male",
    });

    assert.ok(result);
    assert.equal(result.markdown.includes("javascript:"), false);
    assert.equal(result.markdown.includes("Duplicate accessibility panel"), false);
    assert.match(result.markdown, /https:\/\/www\.amazon\.co\.uk\/Superbat-Adapter\/dp\/B0CZNZL44X/);
    assert.ok(result.markdown.length < 14_000);

    const report: SanitizeReport = result.report;
    assert.equal(report.linksCleaned, true);
  });

  it("converts the article fixture with resolved URLs and no hidden note", async () => {
    const { root } = createDocument(
      readFixture("article-with-structure.html"),
      "https://example.org/docs/guides/storage.html"
    );

    const result = await convertHTMLToMarkdown(root, {
      pageUrl: "https://example.org/docs/guides/storage.html",
      pageTitle: "Browser storage",
    });

    assert.ok(result);
    assert.match(result.markdown, /# Understanding browser storage/);
    assert.match(
      result.markdown,
      /\[storage reference\]\(https:\/\/example\.org\/docs\/reference\/storage\.html\)/
    );
    assert.match(
      result.markdown,
      /!\[A browser stores a draft locally before syncing it\.\]\(https:\/\/example\.org\/docs\/guides\/images\/storage-flow\.svg\)/
    );
    assert.doesNotMatch(result.markdown, /implementation note/);
  });

  it("converts semantic table and code fixtures", async () => {
    const { root: tableRoot } = createDocument(
      readFixture("data-table.html"),
      "https://example.org/reference/tables.html"
    );
    const tableResult = await convertHTMLToMarkdown(tableRoot, {
      pageUrl: "https://example.org/reference/tables.html",
      pageTitle: "Storage table",
    });

    assert.ok(tableResult);
    assert.match(tableResult.markdown, /\| \*\*API\*\* \| \*\*Lifetime\*\* \|/);
    assert.match(tableResult.markdown, /\| --- \| --- \| --- \| --- \|/);
    assert.match(
      tableResult.markdown,
      /\[Guide\]\(https:\/\/example\.org\/docs\/local-storage\)/
    );

    const { root: codeRoot } = createDocument(readFixture("code-and-lists.html"));
    const codeResult = await convertHTMLToMarkdown(codeRoot, {
      pageUrl: "https://example.org/docs/drafts.html",
      pageTitle: "Drafts",
    });

    assert.ok(codeResult);
    assert.match(codeResult.markdown, /`localStorage\.setItem\(\)`/);
    assert.match(codeResult.markdown, /```\nconst saveDraft/);
    assert.match(codeResult.markdown, /Keep intentional code indentation unchanged/);
  });

  it("appends a source note when only links are cleaned", async () => {
    const { root } = createDocument(`
      <div>
        <p>See the <a href="/docs/guide?utm_source=test">guide</a>.</p>
      </div>
    `);

    const result = await convertHTMLToMarkdown(root, {
      pageUrl: "https://example.org/page",
      pageTitle: "Guide page",
    });

    assert.ok(result);
    assert.equal(result.report.linksCleaned, true);
    assert.match(result.markdown, /Source page: \[Guide page\]\(https:\/\/example.org\/page\)/);
    assert.match(result.markdown, /Some links were cleaned/);
  });

  it("keeps figure captions from the article fixture", async () => {
    const { root } = createDocument(
      readFixture("article-with-structure.html"),
      "https://example.org/docs/guides/storage.html"
    );

    const result = await convertHTMLToMarkdown(root, {
      pageUrl: "https://example.org/docs/guides/storage.html",
      pageTitle: "Browser storage",
    });

    assert.ok(result);
    assert.match(result.markdown, /Draft data moves from the page to local storage/);
  });

  it("supports faithful and referenced conversion profiles", async () => {
    const tracking = "/dp/B0EXAMPLE?qid=123&keywords=cable&ref=sr_1_1";
    const html = `
      <div>
        <p>Product copy</p>
        <a href="${tracking}">Product</a>
        <img src="https://cdn.example.com/product.jpg?pad=${"x".repeat(100)}" alt="Product photo" width="200" height="200" />
      </div>
    `;

    const { root: faithfulRoot } = createDocument(html, "https://www.amazon.co.uk/s?k=test");
    const faithful = await convertHTMLToMarkdown(faithfulRoot, {
      pageUrl: "https://www.amazon.co.uk/s?k=test",
      pageTitle: "Search",
      options: { profileId: "faithful" },
    });

    assert.ok(faithful);
    assert.match(faithful.markdown, /qid=123/);
    assert.match(faithful.markdown, /!\[Product photo\]\(https:\/\/cdn\.example\.com\/product\.jpg/);

    const { root: referencedRoot } = createDocument(`
      <div><p>Plain paragraph with no links or images.</p></div>
    `);
    const referenced = await convertHTMLToMarkdown(referencedRoot, {
      pageUrl: "https://example.org/note",
      pageTitle: "Note",
      options: { profileId: "referenced" },
    });

    assert.ok(referenced);
    assert.match(referenced.markdown, /Source page: \[Note\]\(https:\/\/example.org\/note\)/);
    assert.match(referenced.markdown, /Copied from the selected page content/);
  });
});

describe("conversion profiles", () => {
  it("resolves ai-ready defaults that match current behavior", () => {
    const options = resolveConversionOptions();
    assert.equal(options.profileId, "ai-ready");
    assert.equal(options.imageMode, "auto");
    assert.equal(options.linkMode, "clean");
    assert.equal(options.sourceNoteMode, "when-needed");
    assert.equal(options.removeHiddenContent, true);
  });

  it("allows overrides on top of a profile", () => {
    const options = resolveConversionOptions({
      profileId: "faithful",
      imageMode: "describe-only",
    });
    assert.equal(options.profileId, "faithful");
    assert.equal(options.imageMode, "describe-only");
    assert.equal(options.linkMode, "preserve-safe");
  });
});
