import type {
  ConversionOptions,
  ConversionProfileId,
  ImageMode,
  LinkMode,
  SourceNoteMode,
} from "@copy-as-markdown/converter";

export const SETTINGS_VERSION = 1 as const;

export type ShortcutMode = "page" | "browser-managed";

export type PlatformModifierPreference = "option" | "control" | "alt";

export type ShortcutKeyCode =
  | "KeyC"
  | "KeyM"
  | "KeyK"
  | "KeyB"
  | "KeyD"
  | "KeyE"
  | "KeyQ"
  | "KeyS";

export type PageShortcutSettings = {
  macModifier: "option" | "control";
  windowsModifier: "alt" | "control";
  linuxModifier: "alt" | "control";
  requireShift: boolean;
  keyCode: ShortcutKeyCode;
  allowStandardCopyOverride: boolean;
};

export type ExtensionSettings = {
  version: typeof SETTINGS_VERSION;
  shortcutMode: ShortcutMode;
  pageShortcut: PageShortcutSettings;
  profileId: ConversionProfileId;
  imageMode?: ImageMode;
  linkMode?: LinkMode;
  sourceNoteMode?: SourceNoteMode;
};

export const DEFAULT_SETTINGS: ExtensionSettings = {
  version: SETTINGS_VERSION,
  shortcutMode: "page",
  pageShortcut: {
    macModifier: "option",
    windowsModifier: "alt",
    linuxModifier: "alt",
    requireShift: false,
    keyCode: "KeyC",
    allowStandardCopyOverride: false,
  },
  profileId: "ai-ready",
};

export const SHORTCUT_KEY_OPTIONS: Array<{ code: ShortcutKeyCode; label: string }> = [
  { code: "KeyC", label: "C" },
  { code: "KeyM", label: "M" },
  { code: "KeyK", label: "K" },
  { code: "KeyB", label: "B" },
  { code: "KeyD", label: "D" },
  { code: "KeyE", label: "E" },
  { code: "KeyQ", label: "Q" },
  { code: "KeyS", label: "S" },
];

export const toConversionOptions = (settings: ExtensionSettings): ConversionOptions => {
  return {
    profileId: settings.profileId,
    imageMode: settings.imageMode,
    linkMode: settings.linkMode,
    sourceNoteMode: settings.sourceNoteMode,
  };
};

export const migrateSettings = (raw: Record<string, unknown> | null | undefined): ExtensionSettings => {
  if (!raw || typeof raw !== "object") {
    return { ...DEFAULT_SETTINGS, pageShortcut: { ...DEFAULT_SETTINGS.pageShortcut } };
  }

  const pageShortcutRaw =
    raw.pageShortcut && typeof raw.pageShortcut === "object"
      ? (raw.pageShortcut as Record<string, unknown>)
      : {};

  const keyCode = SHORTCUT_KEY_OPTIONS.some((option) => option.code === pageShortcutRaw.keyCode)
    ? (pageShortcutRaw.keyCode as ShortcutKeyCode)
    : DEFAULT_SETTINGS.pageShortcut.keyCode;

  return {
    version: SETTINGS_VERSION,
    shortcutMode: raw.shortcutMode === "browser-managed" ? "browser-managed" : "page",
    pageShortcut: {
      macModifier: pageShortcutRaw.macModifier === "control" ? "control" : "option",
      windowsModifier: pageShortcutRaw.windowsModifier === "control" ? "control" : "alt",
      linuxModifier: pageShortcutRaw.linuxModifier === "control" ? "control" : "alt",
      requireShift: Boolean(pageShortcutRaw.requireShift),
      keyCode,
      allowStandardCopyOverride: Boolean(pageShortcutRaw.allowStandardCopyOverride),
    },
    profileId:
      raw.profileId === "faithful" || raw.profileId === "referenced" || raw.profileId === "ai-ready"
        ? raw.profileId
        : DEFAULT_SETTINGS.profileId,
    imageMode:
      raw.imageMode === "auto" ||
      raw.imageMode === "keep-safe-urls" ||
      raw.imageMode === "describe-only"
        ? raw.imageMode
        : undefined,
    linkMode: raw.linkMode === "clean" || raw.linkMode === "preserve-safe" ? raw.linkMode : undefined,
    sourceNoteMode:
      raw.sourceNoteMode === "when-needed" || raw.sourceNoteMode === "always"
        ? raw.sourceNoteMode
        : undefined,
  };
};
