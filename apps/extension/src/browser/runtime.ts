export type BrowserFamily = "chromium" | "firefox" | "safari" | "unknown";

export type BrowserCapabilities = {
  family: BrowserFamily;
  hasCommandsApi: boolean;
  canOpenShortcutSettings: boolean;
  canUpdateCommands: boolean;
  canUseServiceWorkerBackground: boolean;
  /** Safari exposes storage.sync but does not cloud-sync; treat as device-local. */
  supportsCloudSyncStorage: boolean;
  /**
   * Safari does not honor clipboardWrite in content scripts.
   * Prefer writing from the extension (background/options) context there.
   */
  prefersExtensionContextClipboard: boolean;
};

const detectFamily = (userAgent: string): BrowserFamily => {
  const ua = userAgent.toLowerCase();
  if (ua.includes("firefox/")) {
    return "firefox";
  }
  if (ua.includes("safari/") && !ua.includes("chrome/") && !ua.includes("chromium/")) {
    return "safari";
  }
  if (ua.includes("chrome/") || ua.includes("chromium/") || ua.includes("edg/")) {
    return "chromium";
  }
  return "unknown";
};

export const detectBrowserCapabilities = (
  userAgent = typeof navigator !== "undefined" ? navigator.userAgent : "",
  apis: {
    hasCommandsGetAll?: boolean;
    hasOpenShortcutSettings?: boolean;
    hasCommandsUpdate?: boolean;
    hasServiceWorker?: boolean;
  } = {}
): BrowserCapabilities => {
  const family = detectFamily(userAgent);
  return {
    family,
    hasCommandsApi: Boolean(apis.hasCommandsGetAll),
    canOpenShortcutSettings: Boolean(apis.hasOpenShortcutSettings),
    canUpdateCommands: Boolean(apis.hasCommandsUpdate),
    canUseServiceWorkerBackground:
      apis.hasServiceWorker ?? family === "chromium",
    supportsCloudSyncStorage: family === "chromium" || family === "firefox",
    prefersExtensionContextClipboard: family === "safari",
  };
};
