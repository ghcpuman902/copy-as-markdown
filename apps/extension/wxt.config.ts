import { defineConfig } from "wxt";
import tailwindcss from "@tailwindcss/vite";

export default defineConfig({
  // Visible in Chrome "Load unpacked" (macOS hides dot-folders like `.output`).
  outDir: "dist",
  srcDir: "src",
  entrypointsDir: "entrypoints",
  vite: () => ({
    plugins: [tailwindcss()],
    build: {
      target: "esnext",
    },
  }),
  manifest: {
    name: "Copy as Markdown",
    version: "0.1.0", // x-release-please-version
    description:
      "Select web content, press Option+C (or Alt+C), and paste structured Markdown—links, tables, images—converted locally on your device.",
    author: "Mangle Kuo",
    homepage_url: "https://github.com/ghcpuman902/copy-as-markdown",
    icons: {
      "16": "icon-16.png",
      "32": "icon-32.png",
      "48": "icon-48.png",
      "128": "icon-128.png",
    },
    permissions: ["activeTab", "clipboardWrite", "storage"],
    commands: {
      convert_html_to_markdown: {
        suggested_key: {
          default: "Alt+C",
          mac: "Alt+C",
          windows: "Alt+C",
        },
        description: "Copy selection as Markdown",
      },
    },
    browser_specific_settings: {
      gecko: {
        id: "copy-as-markdown@manglekuo.com",
        // Required by future AMO / Firefox data-consent rules; not yet in WXT typings.
        data_collection_permissions: {
          required: ["none"],
        },
      } as {
        id: string;
        data_collection_permissions: { required: string[] };
      },
    },
  },
});
