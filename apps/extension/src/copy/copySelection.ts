import { convertHTMLToMarkdown } from "@copy-as-markdown/converter";
import { writeMarkdownClipboard } from "../browser/clipboard";
import { getSettings } from "../browser/storage";
import { toConversionOptions, type ExtensionSettings } from "../settings/schema";
import { collectSelection } from "./selectionCapture";

export type CopySelectionResult =
  | {
      ok: true;
      markdownContent: string;
      report: Record<string, unknown>;
    }
  | {
      ok: false;
      error: string;
    };

export { collectSelection };

let inFlight: Promise<CopySelectionResult> | null = null;

export const copySelection = async (
  settingsOverride?: ExtensionSettings
): Promise<CopySelectionResult> => {
  if (inFlight) {
    return inFlight;
  }

  inFlight = (async () => {
    try {
      const settings = settingsOverride ?? (await getSettings());
      const { container, imageSizes } = collectSelection();
      if (!container) {
        return { ok: false, error: "Empty selection" };
      }

      const result = await convertHTMLToMarkdown(container, {
        pageUrl: window.location.href,
        pageTitle: document.title || window.location.hostname,
        imageSizes,
        options: toConversionOptions(settings),
      });

      if (!result?.markdown) {
        return { ok: false, error: "Failed to process selection" };
      }

      const clipboard = await writeMarkdownClipboard(result.markdown);
      if (!clipboard.ok) {
        return {
          ok: false,
          error: clipboard.error || "Failed to write clipboard",
        };
      }

      return {
        ok: true,
        markdownContent: result.markdown,
        report: result.report as unknown as Record<string, unknown>,
      };
    } catch (error) {
      console.error("Error processing selection:", error);
      return { ok: false, error: "Failed to process selection" };
    } finally {
      inFlight = null;
    }
  })();

  return inFlight;
};
