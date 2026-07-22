import {
  createCopySelectionMessage,
  isWriteClipboardMessage,
  type CopySelectionResponse,
  type WriteClipboardResponse,
} from "../browser/messaging";
import { writeTextToClipboard } from "../browser/clipboardDom";

export default defineBackground(() => {
  const handleConvertHtmlToMarkdown = async (tabId?: number) => {
    try {
      let resolvedTabId = tabId;
      if (!resolvedTabId) {
        const [tab] = await browser.tabs.query({
          active: true,
          lastFocusedWindow: true,
        });
        resolvedTabId = tab?.id;
      }

      if (!resolvedTabId) {
        console.warn("No active tab found.");
        return;
      }

      const response = (await browser.tabs.sendMessage(
        resolvedTabId,
        createCopySelectionMessage()
      )) as CopySelectionResponse | undefined;

      if (!response) {
        console.warn("No response from the content script.");
        return;
      }

      if ("error" in response) {
        console.error("Conversion failed:", response.error);
        return;
      }

      console.log("Clipboard updated with Markdown content.");
    } catch (error) {
      console.warn(
        "Conversion failed. Restricted pages (browser UI, Web Store/AMO, PDF viewers) are unsupported.",
        error
      );
    }
  };

  browser.runtime.onMessage.addListener((message: unknown) => {
    if (!isWriteClipboardMessage(message)) {
      return;
    }

    return (async (): Promise<WriteClipboardResponse> => {
      const result = await writeTextToClipboard(message.text);
      return result.ok
        ? { ok: true, method: result.method }
        : { ok: false, error: result.error || "Clipboard write failed" };
    })();
  });

  browser.commands.onCommand.addListener(async (command, tab) => {
    if (command !== "convert_html_to_markdown") {
      return;
    }
    await handleConvertHtmlToMarkdown(tab?.id);
  });
});
