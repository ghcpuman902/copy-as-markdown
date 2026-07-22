export const COPY_SELECTION_MESSAGE = "getSelectionHtml" as const;
export const WRITE_CLIPBOARD_MESSAGE = "writeClipboardText" as const;

export type CopySelectionMessage = {
  type: typeof COPY_SELECTION_MESSAGE;
};

export type WriteClipboardMessage = {
  type: typeof WRITE_CLIPBOARD_MESSAGE;
  text: string;
};

export type CopySelectionResponse =
  | {
      markdownContent: string;
      report?: Record<string, unknown>;
    }
  | {
      error: string;
    };

export type WriteClipboardResponse =
  | { ok: true; method: string }
  | { ok: false; error: string };

export const isCopySelectionMessage = (message: unknown): message is CopySelectionMessage => {
  return (
    typeof message === "object" &&
    message !== null &&
    "type" in message &&
    (message as { type?: unknown }).type === COPY_SELECTION_MESSAGE
  );
};

export const isWriteClipboardMessage = (message: unknown): message is WriteClipboardMessage => {
  return (
    typeof message === "object" &&
    message !== null &&
    "type" in message &&
    (message as { type?: unknown }).type === WRITE_CLIPBOARD_MESSAGE &&
    typeof (message as { text?: unknown }).text === "string"
  );
};

export const createCopySelectionMessage = (): CopySelectionMessage => {
  return { type: COPY_SELECTION_MESSAGE };
};

export const createWriteClipboardMessage = (text: string): WriteClipboardMessage => {
  return { type: WRITE_CLIPBOARD_MESSAGE, text };
};
