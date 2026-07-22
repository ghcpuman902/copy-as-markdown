import assert from "node:assert/strict";
import { describe, it, before, after } from "node:test";
import { Window } from "happy-dom";
import { collectSelection } from "./selectionCapture";

describe("selection capture", () => {
  let windowRef: Window;
  let previousDocument: Document | undefined;
  let previousWindow: unknown;

  before(() => {
    windowRef = new Window({ url: "https://example.com/" });
    previousDocument = globalThis.document;
    previousWindow = globalThis.window;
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

  it("returns a null container for an empty selection", () => {
    const selection = collectSelection();
    assert.equal(selection.container, null);
    assert.equal(selection.imageSizes.size, 0);
  });
});
