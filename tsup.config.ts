import { defineConfig } from "tsup";

export default defineConfig({
  entry: ["src/background.ts", "src/content-script.ts", "src/manifest.json"],
  outDir: "dist",
  format: ["esm"],
  target: "esnext",
  splitting: false,
  sourcemap: true,
  clean: true,
  bundle: true,
  outExtension() {
    return { js: ".mjs" };
  },
  noExternal: [
    "prosemirror-model",
    "prosemirror-schema-basic",
    "prosemirror-schema-list",
    "prosemirror-markdown",
    "prosemirror-tables",
  ],
  esbuildOptions(options) {
    options.loader = {
      ".json": "copy",
      ".png": "copy",
    };
  },
});
