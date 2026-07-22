import assert from "node:assert/strict";
import { describe, it, before, after } from "node:test";
import { Window } from "happy-dom";
import { convertHTMLToMarkdown } from "@copy-as-markdown/converter";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const fixturePath = join(
  here,
  "../../../packages/converter/test/fixtures/article-with-structure.html"
);

describe("chromium conversion e2e (fixture DOM)", () => {
  let windowRef: Window;
  let previousDocument: Document | undefined;
  let previousWindow: Window & typeof globalThis | undefined;

  before(() => {
    windowRef = new Window({ url: "https://example.com/article" });
    previousDocument = globalThis.document;
    previousWindow = globalThis.window as typeof previousWindow;
    Object.defineProperty(globalThis, "document", {
      configurable: true,
      writable: true,
      value: windowRef.document,
    });
    Object.defineProperty(globalThis, "window", {
      configurable: true,
      writable: true,
      value: windowRef,
    });
  });

  after(() => {
    Object.defineProperty(globalThis, "document", {
      configurable: true,
      writable: true,
      value: previousDocument,
    });
    Object.defineProperty(globalThis, "window", {
      configurable: true,
      writable: true,
      value: previousWindow,
    });
    windowRef.close();
  });

  it("converts a selected fixture DOM subtree to clipboard-ready markdown", async () => {
    const html = readFileSync(fixturePath, "utf8");
    windowRef.document.body.innerHTML = html;
    const root = windowRef.document.body.firstElementChild as HTMLElement;
    assert.ok(root);

    let clipboardText = "";
    Object.defineProperty(windowRef.navigator, "clipboard", {
      configurable: true,
      value: {
        writeText: async (text: string) => {
          clipboardText = text;
        },
      },
    });

    const result = await convertHTMLToMarkdown(root, {
      pageUrl: "https://example.com/article",
      pageTitle: "Fixture Article",
    });

    assert.ok(result?.markdown);
    await windowRef.navigator.clipboard.writeText(result!.markdown);
    assert.match(clipboardText, /#|##|\w+/);
    assert.doesNotMatch(clipboardText, /display:\s*none/i);
  });
});
