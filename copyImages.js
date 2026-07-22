import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

const copyFolderSync = (from, to) => {
  fs.mkdirSync(to, { recursive: true });
  for (const element of fs.readdirSync(from)) {
    const fromPath = path.join(from, element);
    const toPath = path.join(to, element);
    if (fs.lstatSync(fromPath).isFile()) {
      fs.copyFileSync(fromPath, toPath);
      continue;
    }
    copyFolderSync(fromPath, toPath);
  }
};

const srcDir = path.resolve(__dirname, "src/images");
const destDir = path.resolve(__dirname, "dist/images");

copyFolderSync(srcDir, destDir);
console.log("Images folder copied to dist");
