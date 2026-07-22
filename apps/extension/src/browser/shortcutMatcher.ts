import type { ExtensionSettings, PageShortcutSettings } from "../settings/schema";
import { detectPlatform, type RuntimePlatform } from "./platform";

export type ShortcutMatchInput = Pick<
  KeyboardEvent,
  "code" | "altKey" | "ctrlKey" | "metaKey" | "shiftKey" | "repeat" | "isComposing"
>;

const activeModifierForPlatform = (
  settings: PageShortcutSettings,
  platform: RuntimePlatform
): "option" | "control" | "alt" => {
  if (platform === "mac") {
    return settings.macModifier;
  }
  if (platform === "windows") {
    return settings.windowsModifier;
  }
  return settings.linuxModifier;
};

export const formatPageShortcutLabel = (
  settings: PageShortcutSettings,
  platform: RuntimePlatform = detectPlatform()
): string => {
  const key = settings.keyCode.replace(/^Key/, "");
  const parts: string[] = [];

  if (platform === "mac") {
    parts.push(settings.macModifier === "option" ? "Option" : "Control");
  } else {
    const modifier = platform === "windows" ? settings.windowsModifier : settings.linuxModifier;
    parts.push(modifier === "alt" ? "Alt" : "Control");
  }

  if (settings.requireShift) {
    parts.push("Shift");
  }
  parts.push(key);
  return parts.join("+");
};

export const isStandardCopyChord = (event: ShortcutMatchInput): boolean => {
  return (
    event.code === "KeyC" &&
    !event.altKey &&
    !event.shiftKey &&
    ((event.metaKey && !event.ctrlKey) || (event.ctrlKey && !event.metaKey))
  );
};

export const matchesPageShortcut = (
  event: ShortcutMatchInput,
  settings: ExtensionSettings,
  platform: RuntimePlatform = detectPlatform()
): boolean => {
  if (settings.shortcutMode !== "page") {
    return false;
  }

  if (event.repeat || event.isComposing) {
    return false;
  }

  const pageShortcut = settings.pageShortcut;
  if (event.code !== pageShortcut.keyCode) {
    return false;
  }

  if (Boolean(event.shiftKey) !== pageShortcut.requireShift) {
    return false;
  }

  const expected = activeModifierForPlatform(pageShortcut, platform);

  if (platform === "mac") {
    if (expected === "option") {
      return event.altKey && !event.ctrlKey && !event.metaKey;
    }
    return event.ctrlKey && !event.altKey && !event.metaKey;
  }

  if (expected === "alt") {
    return event.altKey && !event.ctrlKey && !event.metaKey;
  }

  return event.ctrlKey && !event.altKey && !event.metaKey;
};

export const requiresStandardCopyConfirmation = (
  event: ShortcutMatchInput,
  settings: ExtensionSettings,
  platform: RuntimePlatform = detectPlatform()
): boolean => {
  if (!matchesPageShortcut(event, settings, platform)) {
    return false;
  }

  return isStandardCopyChord(event) && !settings.pageShortcut.allowStandardCopyOverride;
};
