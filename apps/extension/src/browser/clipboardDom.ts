export type ClipboardWriteResult = {
  ok: boolean;
  method: "clipboard-api" | "execCommand" | "extension-context" | "none";
  error?: string;
};

export const actionableClipboardError = (error: string): string => {
  const protocol =
    typeof window !== "undefined" ? window.location.protocol : "";
  if (protocol === "http:") {
    return `${error} Clipboard writes often require HTTPS. Try a secure page, or use the browser-managed shortcut after granting the extension access.`;
  }
  return error;
};

export const writeTextToClipboard = async (text: string): Promise<ClipboardWriteResult> => {
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text);
      return { ok: true, method: "clipboard-api" };
    }
  } catch (error) {
    const fallback = writeTextWithExecCommand(text);
    if (fallback.ok) {
      return fallback;
    }
    return {
      ok: false,
      method: "none",
      error: actionableClipboardError(
        error instanceof Error ? error.message : "Clipboard write failed"
      ),
    };
  }

  return writeTextWithExecCommand(text);
};

const writeTextWithExecCommand = (text: string): ClipboardWriteResult => {
  try {
    const textarea = document.createElement("textarea");
    textarea.value = text;
    textarea.setAttribute("readonly", "");
    textarea.style.position = "fixed";
    textarea.style.left = "-9999px";
    document.body.appendChild(textarea);
    textarea.select();
    const ok = document.execCommand("copy");
    textarea.remove();
    return ok
      ? { ok: true, method: "execCommand" }
      : {
          ok: false,
          method: "none",
          error: actionableClipboardError("execCommand copy returned false"),
        };
  } catch (error) {
    return {
      ok: false,
      method: "none",
      error: actionableClipboardError(
        error instanceof Error ? error.message : "execCommand copy failed"
      ),
    };
  }
};
