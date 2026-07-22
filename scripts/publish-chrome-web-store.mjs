#!/usr/bin/env node
/**
 * Chrome Web Store upload using the Publish API v2.
 * Do not use the retired v1 upload endpoints (retirement: 2026-10-15).
 *
 * Required env:
 *   CWS_PUBLISHER_ID
 *   CWS_EXTENSION_ID
 *   CWS_CLIENT_ID
 *   CWS_CLIENT_SECRET
 *   CWS_REFRESH_TOKEN
 * Optional:
 *   CWS_ZIP_PATH
 *   CWS_PUBLISH_TYPE (DEFAULT_PUBLISH | STAGED_PUBLISH) — prefer STAGED_PUBLISH first
 */

import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";

const {
  CWS_PUBLISHER_ID,
  CWS_EXTENSION_ID,
  CWS_CLIENT_ID,
  CWS_CLIENT_SECRET,
  CWS_REFRESH_TOKEN,
  CWS_ZIP_PATH,
  CWS_PUBLISH_TYPE = "STAGED_PUBLISH",
} = process.env;

const requireEnv = (name, value) => {
  if (!value) {
    throw new Error(`Missing required env ${name}`);
  }
  return value;
};

const publisherId = requireEnv("CWS_PUBLISHER_ID", CWS_PUBLISHER_ID);
const extensionId = requireEnv("CWS_EXTENSION_ID", CWS_EXTENSION_ID);
const clientId = requireEnv("CWS_CLIENT_ID", CWS_CLIENT_ID);
const clientSecret = requireEnv("CWS_CLIENT_SECRET", CWS_CLIENT_SECRET);
const refreshToken = requireEnv("CWS_REFRESH_TOKEN", CWS_REFRESH_TOKEN);

const resolveZipPath = () => {
  if (CWS_ZIP_PATH) {
    return CWS_ZIP_PATH;
  }
  const outputDir = join(process.cwd(), "apps/extension/.output");
  const zip = readdirSync(outputDir).find(
    (name) => name.includes("chrome") && name.endsWith(".zip")
  );
  if (!zip) {
    throw new Error(`No Chrome zip found in ${outputDir}`);
  }
  return join(outputDir, zip);
};

const getAccessToken = async () => {
  const body = new URLSearchParams({
    client_id: clientId,
    client_secret: clientSecret,
    refresh_token: refreshToken,
    grant_type: "refresh_token",
  });
  const response = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body,
  });
  if (!response.ok) {
    throw new Error(`Token refresh failed: ${response.status} ${await response.text()}`);
  }
  const json = await response.json();
  if (!json.access_token) {
    throw new Error("Token refresh response missing access_token");
  }
  return json.access_token;
};

const uploadAndPublish = async (accessToken, zipPath) => {
  const zipBytes = readFileSync(zipPath);
  const itemName = `publishers/${publisherId}/items/${extensionId}`;

  const uploadUrl = `https://chromewebstore.googleapis.com/upload/v2/${itemName}:upload`;
  const uploadResponse = await fetch(uploadUrl, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${accessToken}`,
      "Content-Type": "application/zip",
      "x-goog-upload-protocol": "raw",
    },
    body: zipBytes,
  });

  if (!uploadResponse.ok) {
    throw new Error(
      `CWS v2 upload failed: ${uploadResponse.status} ${await uploadResponse.text()}`
    );
  }

  const publishUrl = `https://chromewebstore.googleapis.com/v2/${itemName}:publish`;
  const publishResponse = await fetch(publishUrl, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${accessToken}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      publishType: CWS_PUBLISH_TYPE,
    }),
  });

  if (!publishResponse.ok) {
    throw new Error(
      `CWS v2 publish failed: ${publishResponse.status} ${await publishResponse.text()}`
    );
  }

  console.log("Chrome Web Store v2 upload/publish completed:", await publishResponse.text());
};

const main = async () => {
  const zipPath = resolveZipPath();
  const accessToken = await getAccessToken();
  await uploadAndPublish(accessToken, zipPath);
};

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
