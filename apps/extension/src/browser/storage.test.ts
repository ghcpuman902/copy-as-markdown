import assert from "node:assert/strict";
import { describe, it } from "node:test";

type StorageChangeListener = (
  changes: Record<string, { oldValue?: unknown; newValue?: unknown }>,
  areaName: string
) => void;

const createFakeSyncStorage = () => {
  const data = new Map<string, unknown>();
  const listeners = new Set<StorageChangeListener>();

  return {
    sync: {
      async get(keys: string[] | string) {
        const requested = Array.isArray(keys) ? keys : [keys];
        const result: Record<string, unknown> = {};
        requested.forEach((key) => {
          if (data.has(key)) {
            result[key] = data.get(key);
          }
        });
        return result;
      },
      async set(items: Record<string, unknown>) {
        const changes: Record<string, { oldValue?: unknown; newValue?: unknown }> = {};
        Object.entries(items).forEach(([key, value]) => {
          changes[key] = { oldValue: data.get(key), newValue: value };
          data.set(key, value);
        });
        listeners.forEach((listener) => listener(changes, "sync"));
      },
    },
    onChanged: {
      addListener(listener: StorageChangeListener) {
        listeners.add(listener);
      },
      removeListener(listener: StorageChangeListener) {
        listeners.delete(listener);
      },
    },
    __data: data,
  };
};

describe("storage adapter contract", () => {
  it("stores nested settings and notifies listeners", async () => {
    const fake = createFakeSyncStorage();
    await fake.sync.set({
      extensionSettings: {
        version: 1,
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
      },
      profileId: "ai-ready",
    });

    const stored = await fake.sync.get(["extensionSettings", "profileId"]);
    assert.equal((stored.extensionSettings as { profileId: string }).profileId, "ai-ready");
    assert.equal(stored.profileId, "ai-ready");

    let notified = false;
    fake.onChanged.addListener(() => {
      notified = true;
    });
    await fake.sync.set({ profileId: "faithful" });
    assert.equal(notified, true);
  });
});
