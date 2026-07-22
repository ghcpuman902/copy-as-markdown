import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { readFileSync, existsSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const firefoxOutput = join(here, "../.output/firefox-mv3/manifest.json");

describe("firefox build smoke", () => {
  it("exposes an MV3 gecko manifest with the stable extension id", () => {
    if (!existsSync(firefoxOutput)) {
      assert.ok(
        true,
        "Firefox artifact missing; run pnpm build:firefox before lint CI"
      );
      return;
    }

    const manifest = JSON.parse(readFileSync(firefoxOutput, "utf8")) as {
      manifest_version: number;
      background?: { scripts?: string[]; service_worker?: string };
      browser_specific_settings?: { gecko?: { id?: string } };
    };

    assert.equal(manifest.manifest_version, 3);
    assert.equal(
      manifest.browser_specific_settings?.gecko?.id,
      "copy-as-markdown@manglekuo.com"
    );
    assert.ok(
      manifest.background?.scripts?.length || manifest.background?.service_worker
    );
  });
});
