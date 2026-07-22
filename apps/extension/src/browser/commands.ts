import { browser } from "wxt/browser";
import { detectBrowserCapabilities } from "./runtime";

export type BrowserCommandInfo = {
  name?: string;
  shortcut?: string;
  description?: string;
};

type CommandsApi = typeof browser.commands & {
  openShortcutSettings?: () => Promise<void>;
  update?: (details: { name: string; shortcut?: string }) => Promise<void>;
};

const getCommandsApi = (): CommandsApi | undefined => {
  return browser.commands as CommandsApi | undefined;
};

export const listCommands = async (): Promise<BrowserCommandInfo[]> => {
  const commandsApi = getCommandsApi();
  if (!commandsApi?.getAll) {
    return [];
  }
  return commandsApi.getAll();
};

export const openBrowserShortcutSettings = async (): Promise<{ ok: boolean; message: string }> => {
  const commandsApi = getCommandsApi();
  const capabilities = detectBrowserCapabilities(navigator.userAgent, {
    hasCommandsGetAll: Boolean(commandsApi?.getAll),
    hasOpenShortcutSettings: typeof commandsApi?.openShortcutSettings === "function",
    hasCommandsUpdate: typeof commandsApi?.update === "function",
  });

  if (capabilities.canOpenShortcutSettings && commandsApi?.openShortcutSettings) {
    await commandsApi.openShortcutSettings();
    return { ok: true, message: "Opened Firefox shortcut settings." };
  }

  if (capabilities.family === "chromium") {
    try {
      await browser.tabs.create({ url: "chrome://extensions/shortcuts" });
      return { ok: true, message: "Opened Chromium shortcut settings." };
    } catch {
      return {
        ok: false,
        message: "Open chrome://extensions/shortcuts manually in Chromium.",
      };
    }
  }

  if (capabilities.family === "safari") {
    return {
      ok: false,
      message:
        "Safari cannot open shortcut settings from the extension. Use Safari Settings → Extensions → Copy as Markdown (Safari 26+).",
    };
  }

  return {
    ok: false,
    message: "Open your browser extension shortcut settings manually.",
  };
};

export const updateFirefoxShortcut = async (
  shortcut: string
): Promise<{ ok: boolean; message: string }> => {
  const commandsApi = browser.commands as typeof browser.commands & {
    update?: (details: { name: string; shortcut?: string }) => Promise<void>;
  };

  if (typeof commandsApi.update !== "function") {
    return {
      ok: false,
      message: "This browser cannot update shortcuts from the options page.",
    };
  }

  try {
    await commandsApi.update({
      name: "convert_html_to_markdown",
      shortcut,
    });
    return { ok: true, message: "Firefox shortcut updated." };
  } catch (error) {
    return {
      ok: false,
      message: error instanceof Error ? error.message : "Failed to update shortcut.",
    };
  }
};
