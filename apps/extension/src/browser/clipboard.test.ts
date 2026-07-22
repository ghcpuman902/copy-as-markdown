import assert from "node:assert/strict";
import { describe, it, beforeEach, afterEach } from "node:test";
import { Window } from "happy-dom";
import { writeTextToClipboard } from "./clipboardDom";

describe("clipboard adapter", () => {
  let windowRef: Window;
  let previousDocument: Document | undefined;
  let previousNavigator: Navigator | undefined;

  beforeEach(() => {
    windowRef = new Window();
    previousDocument = globalThis.document;
    previousNavigator = globalThis.navigator;
    Object.defineProperty(globalThis, "document", {
      configurable: true,
      writable: true,
      value: windowRef.document,
    });
    Object.defineProperty(globalThis, "navigator", {
      configurable: true,
      writable: true,
      value: windowRef.navigator,
    });
  });

  afterEach(() => {
    Object.defineProperty(globalThis, "document", {
      configurable: true,
      writable: true,
      value: previousDocument,
    });
    Object.defineProperty(globalThis, "navigator", {
      configurable: true,
      writable: true,
      value: previousNavigator,
    });
    windowRef.close();
  });

  it("uses the clipboard API when available", async () => {
    let written = "";
    Object.defineProperty(windowRef.navigator, "clipboard", {
      configurable: true,
      value: {
        writeText: async (text: string) => {
          written = text;
        },
      },
    });

    const result = await writeTextToClipboard("hello markdown");
    assert.equal(result.ok, true);
    assert.equal(result.method, "clipboard-api");
    assert.equal(written, "hello markdown");
  });

  it("reports failure when clipboard API and fallback both fail", async () => {
    Object.defineProperty(windowRef.navigator, "clipboard", {
      configurable: true,
      value: {
        writeText: async () => {
          throw new Error("denied");
        },
      },
    });
    Object.defineProperty(windowRef.document, "execCommand", {
      configurable: true,
      value: () => false,
    });

    const result = await writeTextToClipboard("hello markdown");
    assert.equal(result.ok, false);
    assert.equal(result.method, "none");
    assert.ok(result.error);
  });
});
