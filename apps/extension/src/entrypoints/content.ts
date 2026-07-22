import { browser } from "wxt/browser";
import { isEditableTarget } from "../browser/platform";
import {
  matchesPageShortcut,
  requiresStandardCopyConfirmation,
} from "../browser/shortcutMatcher";
import { getSettings, subscribeToSettings } from "../browser/storage";
import { isCopySelectionMessage } from "../browser/messaging";
import { copySelection } from "../copy/copySelection";

export default defineContentScript({
  matches: ["<all_urls>"],
  async main() {
    let settings = await getSettings();

    subscribeToSettings((next) => {
      settings = next;
    });

    const runCopy = async () => {
      const result = await copySelection(settings);
      return result.ok
        ? {
            markdownContent: result.markdownContent,
            report: result.report,
          }
        : { error: result.error };
    };

    browser.runtime.onMessage.addListener((message: unknown) => {
      if (!isCopySelectionMessage(message)) {
        return;
      }
      return runCopy();
    });

    const handleKeyDown = (event: KeyboardEvent) => {
      if (!matchesPageShortcut(event, settings)) {
        return;
      }

      if (isEditableTarget(event.target)) {
        return;
      }

      if (requiresStandardCopyConfirmation(event, settings)) {
        const confirmed = window.confirm(
          "This shortcut matches the normal copy shortcut. Allow Copy as Markdown to override it? You can also enable this permanently in the extension options."
        );
        if (!confirmed) {
          return;
        }
      }

      event.preventDefault();
      event.stopPropagation();
      void runCopy();
    };

    window.addEventListener("keydown", handleKeyDown, true);
  },
});
