import { browser } from "wxt/browser";
import { createWriteClipboardMessage, type WriteClipboardResponse } from "./messaging";
import { detectBrowserCapabilities } from "./runtime";
import {
  actionableClipboardError,
  writeTextToClipboard,
  type ClipboardWriteResult,
} from "./clipboardDom";

export type { ClipboardWriteResult } from "./clipboardDom";
export { writeTextToClipboard } from "./clipboardDom";

const writeViaExtensionContext = async (text: string): Promise<ClipboardWriteResult> => {
  try {
    const response = (await browser.runtime.sendMessage(
      createWriteClipboardMessage(text)
    )) as WriteClipboardResponse | undefined;

    if (!response) {
      return {
        ok: false,
        method: "none",
        error: actionableClipboardError("No response from extension clipboard writer"),
      };
    }

    if (!response.ok) {
      return {
        ok: false,
        method: "none",
        error: actionableClipboardError(response.error),
      };
    }

    return { ok: true, method: "extension-context" };
  } catch (error) {
    return {
      ok: false,
      method: "none",
      error: actionableClipboardError(
        error instanceof Error ? error.message : "Extension clipboard write failed"
      ),
    };
  }
};

/**
 * Content-first clipboard write for Chromium/Firefox page gestures.
 * Safari prefers an extension-context write because content-script clipboardWrite
 * is not honored there.
 */
export const writeMarkdownClipboard = async (text: string): Promise<ClipboardWriteResult> => {
  const capabilities = detectBrowserCapabilities(navigator.userAgent);

  if (capabilities.prefersExtensionContextClipboard) {
    return writeViaExtensionContext(text);
  }

  const local = await writeTextToClipboard(text);
  if (local.ok) {
    return local;
  }

  const extensionWrite = await writeViaExtensionContext(text);
  if (extensionWrite.ok) {
    return extensionWrite;
  }

  return local;
};
