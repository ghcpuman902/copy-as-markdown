import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  DEFAULT_SETTINGS,
  migrateSettings,
  toConversionOptions,
} from "../settings/schema";
import { detectPlatform, isEditableTarget } from "../browser/platform";
import {
  formatPageShortcutLabel,
  matchesPageShortcut,
  requiresStandardCopyConfirmation,
} from "../browser/shortcutMatcher";
import { detectBrowserCapabilities } from "../browser/runtime";
import { isCopySelectionMessage } from "../browser/messaging";

const baseEvent = {
  code: "KeyC",
  altKey: false,
  ctrlKey: false,
  metaKey: false,
  shiftKey: false,
  repeat: false,
  isComposing: false,
};

describe("settings migration", () => {
  it("returns defaults for empty storage", () => {
    const settings = migrateSettings(null);
    assert.equal(settings.version, 1);
    assert.equal(settings.shortcutMode, "page");
    assert.equal(settings.pageShortcut.keyCode, "KeyC");
    assert.equal(settings.pageShortcut.macModifier, "option");
    assert.equal(settings.profileId, "ai-ready");
  });

  it("migrates legacy profile-only storage", () => {
    const settings = migrateSettings({ profileId: "faithful" });
    assert.equal(settings.profileId, "faithful");
    assert.equal(settings.shortcutMode, "page");
  });

  it("maps settings into conversion options", () => {
    const options = toConversionOptions({
      ...DEFAULT_SETTINGS,
      profileId: "referenced",
      imageMode: "describe-only",
      linkMode: "preserve-safe",
      sourceNoteMode: "always",
    });
    assert.deepEqual(options, {
      profileId: "referenced",
      imageMode: "describe-only",
      linkMode: "preserve-safe",
      sourceNoteMode: "always",
    });
  });
});

describe("platform detection", () => {
  it("detects mac, windows, and linux", () => {
    assert.equal(detectPlatform("Mozilla/5.0 (Macintosh)", "MacIntel"), "mac");
    assert.equal(detectPlatform("Mozilla/5.0 (Windows NT 10.0)", "Win32"), "windows");
    assert.equal(detectPlatform("Mozilla/5.0 (X11; Linux x86_64)", "Linux x86_64"), "linux");
  });

  it("treats inputs and contenteditable as editable", () => {
    const input = { tagName: "INPUT", isContentEditable: false } as unknown as Element;
    const editable = {
      tagName: "DIV",
      isContentEditable: true,
    } as unknown as Element;
    assert.equal(isEditableTarget(input), true);
    assert.equal(isEditableTarget(editable), true);
    assert.equal(isEditableTarget(null), false);
  });
});

describe("page shortcut matching", () => {
  it("matches Option+C on mac even when key would be ç", () => {
    const settings = DEFAULT_SETTINGS;
    const matched = matchesPageShortcut(
      {
        ...baseEvent,
        altKey: true,
        code: "KeyC",
      },
      settings,
      "mac"
    );
    assert.equal(matched, true);
    assert.equal(formatPageShortcutLabel(settings.pageShortcut, "mac"), "Option+C");
  });

  it("rejects exact-modifier mismatches and composing/repeat keys", () => {
    const settings = DEFAULT_SETTINGS;
    assert.equal(
      matchesPageShortcut({ ...baseEvent, altKey: true, metaKey: true }, settings, "mac"),
      false
    );
    assert.equal(
      matchesPageShortcut({ ...baseEvent, altKey: true, repeat: true }, settings, "mac"),
      false
    );
    assert.equal(
      matchesPageShortcut({ ...baseEvent, altKey: true, isComposing: true }, settings, "mac"),
      false
    );
  });

  it("requires confirmation for standard copy chords unless opted in", () => {
    const controlCSettings = {
      ...DEFAULT_SETTINGS,
      pageShortcut: {
        ...DEFAULT_SETTINGS.pageShortcut,
        macModifier: "control" as const,
        allowStandardCopyOverride: false,
      },
    };

    assert.equal(
      requiresStandardCopyConfirmation(
        { ...baseEvent, ctrlKey: true },
        controlCSettings,
        "mac"
      ),
      true
    );
    assert.equal(
      requiresStandardCopyConfirmation(
        { ...baseEvent, ctrlKey: true },
        {
          ...controlCSettings,
          pageShortcut: {
            ...controlCSettings.pageShortcut,
            allowStandardCopyOverride: true,
          },
        },
        "mac"
      ),
      false
    );
  });

  it("ignores page shortcuts when browser-managed mode is selected", () => {
    assert.equal(
      matchesPageShortcut(
        { ...baseEvent, altKey: true },
        { ...DEFAULT_SETTINGS, shortcutMode: "browser-managed" },
        "mac"
      ),
      false
    );
  });
});

describe("browser adapters", () => {
  it("detects browser families and capabilities", () => {
    const firefox = detectBrowserCapabilities("Mozilla/5.0 Firefox/140.0", {
      hasCommandsGetAll: true,
      hasOpenShortcutSettings: true,
      hasCommandsUpdate: true,
    });
    assert.equal(firefox.family, "firefox");
    assert.equal(firefox.canUpdateCommands, true);

    const safari = detectBrowserCapabilities(
      "Mozilla/5.0 (Macintosh) Version/26.0 Safari/605.1.15"
    );
    assert.equal(safari.family, "safari");
    assert.equal(safari.canUseServiceWorkerBackground, false);
    assert.equal(safari.supportsCloudSyncStorage, false);
    assert.equal(safari.prefersExtensionContextClipboard, true);

    const chrome = detectBrowserCapabilities(
      "Mozilla/5.0 (Macintosh) Chrome/120.0.0.0 Safari/537.36"
    );
    assert.equal(chrome.supportsCloudSyncStorage, true);
    assert.equal(chrome.prefersExtensionContextClipboard, false);
  });

  it("validates copy-selection messages", () => {
    assert.equal(isCopySelectionMessage({ type: "getSelectionHtml" }), true);
    assert.equal(isCopySelectionMessage({ type: "other" }), false);
  });
});
