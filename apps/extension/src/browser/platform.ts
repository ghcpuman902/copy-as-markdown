export type RuntimePlatform = "mac" | "windows" | "linux";

export const detectPlatform = (
  userAgent = typeof navigator !== "undefined" ? navigator.userAgent : "",
  platform =
    typeof navigator !== "undefined"
      ? navigator.platform || (navigator as Navigator & { userAgentData?: { platform?: string } }).userAgentData?.platform || ""
      : ""
): RuntimePlatform => {
  const haystack = `${userAgent} ${platform}`.toLowerCase();
  if (haystack.includes("mac") || haystack.includes("iphone") || haystack.includes("ipad")) {
    return "mac";
  }
  if (haystack.includes("win")) {
    return "windows";
  }
  return "linux";
};

export const isEditableTarget = (target: EventTarget | null): boolean => {
  if (!target || typeof target !== "object") {
    return false;
  }

  const element = target as Partial<HTMLElement> & { tagName?: string };
  if (typeof element.tagName !== "string") {
    return false;
  }

  if (element.isContentEditable) {
    return true;
  }

  const tag = element.tagName.toUpperCase();
  return tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT";
};
