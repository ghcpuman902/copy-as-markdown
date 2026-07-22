import type { ImageMode, LinkMode, SourceNoteMode } from "@copy-as-markdown/converter";
import {
  DEFAULT_SETTINGS,
  SHORTCUT_KEY_OPTIONS,
  type ExtensionSettings,
  type ShortcutKeyCode,
  type ShortcutMode,
} from "../../settings/schema";
import { detectPlatform } from "../../browser/platform";
import { formatPageShortcutLabel } from "../../browser/shortcutMatcher";
import { listCommands, openBrowserShortcutSettings } from "../../browser/commands";
import { getSettings, setSettings, describeSettingsPersistence } from "../../browser/storage";

const byId = <T extends HTMLElement>(id: string): T => {
  const element = document.getElementById(id);
  if (!element) {
    throw new Error(`Missing element #${id}`);
  }
  return element as T;
};

const profileSelect = byId<HTMLSelectElement>("profileId");
const imageModeSelect = byId<HTMLSelectElement>("imageMode");
const linkModeSelect = byId<HTMLSelectElement>("linkMode");
const sourceNoteModeSelect = byId<HTMLSelectElement>("sourceNoteMode");
const macModifierSelect = byId<HTMLSelectElement>("macModifier");
const windowsModifierSelect = byId<HTMLSelectElement>("windowsModifier");
const linuxModifierSelect = byId<HTMLSelectElement>("linuxModifier");
const keyCodeSelect = byId<HTMLSelectElement>("keyCode");
const requireShiftCheckbox = byId<HTMLInputElement>("requireShift");
const allowStandardCopyOverrideCheckbox = byId<HTMLInputElement>("allowStandardCopyOverride");
const pageShortcutControls = byId<HTMLElement>("pageShortcutControls");
const currentShortcutEl = byId<HTMLElement>("currentShortcut");
const browserCommandStatusEl = byId<HTMLElement>("browserCommandStatus");
const statusEl = byId<HTMLElement>("status");
const openBrowserShortcutsButton = byId<HTMLButtonElement>("openBrowserShortcuts");

const platform = detectPlatform();

const optionalSelectValue = <T extends string>(value: string): T | undefined => {
  return value ? (value as T) : undefined;
};

const readShortcutMode = (): ShortcutMode => {
  const checked = document.querySelector(
    'input[name="shortcutMode"]:checked'
  ) as HTMLInputElement | null;
  return checked?.value === "browser-managed" ? "browser-managed" : "page";
};

const readFormSettings = (): ExtensionSettings => {
  return {
    version: DEFAULT_SETTINGS.version,
    shortcutMode: readShortcutMode(),
    pageShortcut: {
      macModifier: macModifierSelect.value === "control" ? "control" : "option",
      windowsModifier: windowsModifierSelect.value === "control" ? "control" : "alt",
      linuxModifier: linuxModifierSelect.value === "control" ? "control" : "alt",
      requireShift: requireShiftCheckbox.checked,
      keyCode: keyCodeSelect.value as ShortcutKeyCode,
      allowStandardCopyOverride: allowStandardCopyOverrideCheckbox.checked,
    },
    profileId:
      profileSelect.value === "faithful" ||
      profileSelect.value === "referenced" ||
      profileSelect.value === "ai-ready"
        ? profileSelect.value
        : DEFAULT_SETTINGS.profileId,
    imageMode: optionalSelectValue<ImageMode>(imageModeSelect.value),
    linkMode: optionalSelectValue<LinkMode>(linkModeSelect.value),
    sourceNoteMode: optionalSelectValue<SourceNoteMode>(sourceNoteModeSelect.value),
  };
};

const syncShortcutUi = (settings: ExtensionSettings) => {
  pageShortcutControls.hidden = settings.shortcutMode !== "page";
  currentShortcutEl.textContent = formatPageShortcutLabel(settings.pageShortcut, platform);

  byId<HTMLElement>("macModifierRow").hidden = platform !== "mac";
  byId<HTMLElement>("windowsModifierRow").hidden = platform !== "windows";
  byId<HTMLElement>("linuxModifierRow").hidden = platform !== "linux";
};

const populateKeyOptions = () => {
  keyCodeSelect.replaceChildren();
  SHORTCUT_KEY_OPTIONS.forEach((option) => {
    const element = document.createElement("option");
    element.value = option.code;
    element.textContent = option.label;
    keyCodeSelect.appendChild(element);
  });
};

const applySettingsToForm = (settings: ExtensionSettings) => {
  profileSelect.value = settings.profileId;
  imageModeSelect.value = settings.imageMode ?? "";
  linkModeSelect.value = settings.linkMode ?? "";
  sourceNoteModeSelect.value = settings.sourceNoteMode ?? "";

  const modeInputs = document.querySelectorAll(
    'input[name="shortcutMode"]'
  ) as NodeListOf<HTMLInputElement>;
  modeInputs.forEach((input) => {
    input.checked = input.value === settings.shortcutMode;
  });

  macModifierSelect.value = settings.pageShortcut.macModifier;
  windowsModifierSelect.value = settings.pageShortcut.windowsModifier;
  linuxModifierSelect.value = settings.pageShortcut.linuxModifier;
  keyCodeSelect.value = settings.pageShortcut.keyCode;
  requireShiftCheckbox.checked = settings.pageShortcut.requireShift;
  allowStandardCopyOverrideCheckbox.checked =
    settings.pageShortcut.allowStandardCopyOverride;

  syncShortcutUi(settings);
};

const showStatus = (message: string) => {
  statusEl.textContent = message;
};

const handleSave = async () => {
  const next = readFormSettings();
  await setSettings(next);
  syncShortcutUi(next);
  showStatus("Settings saved.");
};

const refreshBrowserCommandStatus = async () => {
  const commands = await listCommands();
  const command = commands.find((entry) => entry.name === "convert_html_to_markdown");
  if (!command) {
    browserCommandStatusEl.textContent =
      "Browser command unavailable in this browser build.";
    return;
  }
  browserCommandStatusEl.textContent = `Browser command: ${command.shortcut || "not set"}`;
};

const handleOpenBrowserShortcuts = async () => {
  const result = await openBrowserShortcutSettings();
  showStatus(result.message);
};

const wireEvents = () => {
  const controls = [
    profileSelect,
    imageModeSelect,
    linkModeSelect,
    sourceNoteModeSelect,
    macModifierSelect,
    windowsModifierSelect,
    linuxModifierSelect,
    keyCodeSelect,
    requireShiftCheckbox,
    allowStandardCopyOverrideCheckbox,
  ];

  controls.forEach((control) => {
    control.addEventListener("change", () => {
      void handleSave();
    });
  });

  document.querySelectorAll('input[name="shortcutMode"]').forEach((input) => {
    input.addEventListener("change", () => {
      void handleSave();
    });
  });

  openBrowserShortcutsButton.addEventListener("click", () => {
    void handleOpenBrowserShortcuts();
  });

  openBrowserShortcutsButton.addEventListener("keydown", (event) => {
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      void handleOpenBrowserShortcuts();
    }
  });
};

const bootstrap = async () => {
  populateKeyOptions();
  byId<HTMLElement>("settingsPersistence").textContent = describeSettingsPersistence();
  const settings = await getSettings();
  applySettingsToForm(settings);
  await refreshBrowserCommandStatus();
  wireEvents();
};

void bootstrap();
