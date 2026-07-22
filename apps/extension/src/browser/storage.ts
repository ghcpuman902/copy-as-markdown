import { browser } from "wxt/browser";
import {
  DEFAULT_SETTINGS,
  migrateSettings,
  type ExtensionSettings,
} from "../settings/schema";
import { detectBrowserCapabilities } from "./runtime";

const SETTINGS_KEY = "extensionSettings";

type StorageArea = {
  get: (keys: string | string[]) => Promise<Record<string, unknown>>;
  set: (items: Record<string, unknown>) => Promise<void>;
};

const readFromArea = async (
  area: StorageArea
): Promise<ExtensionSettings | null> => {
  const stored = await area.get([SETTINGS_KEY, "profileId"]);
  const nested = stored[SETTINGS_KEY];

  if (nested && typeof nested === "object") {
    return migrateSettings(nested as Record<string, unknown>);
  }

  if (typeof stored.profileId === "string") {
    return migrateSettings({
      ...DEFAULT_SETTINGS,
      profileId: stored.profileId,
    });
  }

  return null;
};

const preferredAreas = (): StorageArea[] => {
  const capabilities = detectBrowserCapabilities(navigator.userAgent);
  // Safari: storage.sync exists but does not cloud-sync — prefer local.
  if (!capabilities.supportsCloudSyncStorage) {
    return [browser.storage.local, browser.storage.sync].filter(Boolean) as StorageArea[];
  }
  return [browser.storage.sync, browser.storage.local].filter(Boolean) as StorageArea[];
};

export const getSettings = async (): Promise<ExtensionSettings> => {
  for (const area of preferredAreas()) {
    try {
      const settings = await readFromArea(area);
      if (settings) {
        return settings;
      }
    } catch {
      // Try the next area.
    }
  }
  return migrateSettings(null);
};

export const setSettings = async (settings: ExtensionSettings): Promise<void> => {
  const next = migrateSettings(settings as unknown as Record<string, unknown>);
  const payload = {
    [SETTINGS_KEY]: next,
    profileId: next.profileId,
  };

  let lastError: unknown;
  for (const area of preferredAreas()) {
    try {
      await area.set(payload);
      return;
    } catch (error) {
      lastError = error;
    }
  }

  throw lastError instanceof Error
    ? lastError
    : new Error("Failed to persist settings to storage");
};

export const subscribeToSettings = (
  listener: (settings: ExtensionSettings) => void
): (() => void) => {
  const onChanged = (changes: Record<string, unknown>, areaName: string) => {
    if (areaName !== "sync" && areaName !== "local") {
      return;
    }
    if (!(SETTINGS_KEY in changes) && !("profileId" in changes)) {
      return;
    }
    void getSettings().then(listener);
  };

  browser.storage.onChanged.addListener(onChanged);
  return () => browser.storage.onChanged.removeListener(onChanged);
};

export const describeSettingsPersistence = (
  userAgent = typeof navigator !== "undefined" ? navigator.userAgent : ""
): string => {
  const capabilities = detectBrowserCapabilities(userAgent);
  if (!capabilities.supportsCloudSyncStorage) {
    return "Settings are saved on this device only (Safari does not cloud-sync extension storage).";
  }
  return "Settings sync across signed-in browsers when the browser supports storage.sync.";
};
