import { mkdirSync, writeFileSync, readFileSync, existsSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { Window } from "happy-dom";
import {
  convertHTMLToMarkdown,
  type ConversionOptions,
} from "../src/index.js";

export type FixtureMeta = {
  sourceUrl: string;
  capturedAt: string;
  selector: string;
  pageUrl: string;
  pageTitle: string;
  profileId?: "ai-ready" | "faithful" | "referenced";
  maxChars: number;
  mustInclude: string[];
  mustNotInclude: string[];
  expectSourceNote: boolean;
  expectTableFallback: boolean;
  captureNote?: string;
};

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..", "test", "fixtures", "real-world");

export const fixtureDir = (id: string): string => join(ROOT, id);

export const loadMeta = (id: string): FixtureMeta => {
  const path = join(fixtureDir(id), "meta.json");
  return JSON.parse(readFileSync(path, "utf8")) as FixtureMeta;
};

export const normalizeMarkdown = (markdown: string): string => {
  return markdown
    .replace(/\r\n/g, "\n")
    .replace(/[ \t]+\n/g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
};

export const convertSelectionHtml = async (
  html: string,
  meta: FixtureMeta
): Promise<{ markdown: string; report: NonNullable<Awaited<ReturnType<typeof convertHTMLToMarkdown>>>["report"] }> => {
  const window = new Window({ url: meta.pageUrl });
  window.document.body.innerHTML = html;
  const root = window.document.body;

  const options: ConversionOptions = {
    profileId: meta.profileId ?? "ai-ready",
  };

  const result = await convertHTMLToMarkdown(root as unknown as HTMLElement, {
    pageUrl: meta.pageUrl,
    pageTitle: meta.pageTitle,
    options,
  });

  if (!result) {
    throw new Error("Conversion returned null for fixture HTML");
  }

  return {
    markdown: normalizeMarkdown(result.markdown),
    report: result.report,
  };
};

const main = async (): Promise<void> => {
  const args = process.argv.slice(2).filter((arg) => arg !== "--");
  const lockGolden = args.includes("--lock-golden");
  const id = args.find((arg) => !arg.startsWith("--"));

  if (!id) {
    console.error("Usage: pnpm convert-fixture -- <fixture-id> [--lock-golden]");
    process.exit(1);
  }

  const dir = fixtureDir(id);
  const selectionPath = join(dir, "selection.html");
  if (!existsSync(selectionPath)) {
    console.error(`Missing ${selectionPath}`);
    process.exit(1);
  }

  const meta = loadMeta(id);
  const html = readFileSync(selectionPath, "utf8");
  const { markdown, report } = await convertSelectionHtml(html, meta);

  mkdirSync(dir, { recursive: true });
  const candidatePath = join(dir, "candidate.md");
  writeFileSync(candidatePath, `${markdown}\n`, "utf8");

  console.log(`Wrote ${candidatePath}`);
  console.log(`chars=${markdown.length} maxChars=${meta.maxChars}`);
  console.log(
    `imagesSummarized=${report.imagesSummarized} linksCleaned=${report.linksCleaned} sourceNoteNeeded=${report.sourceNoteNeeded}`
  );
  console.log(
    `keptImages=${report.keptImageCount} summarizedImages=${report.summarizedImageCount} removedImages=${report.removedImageCount}`
  );

  if (markdown.length > meta.maxChars) {
    console.warn(`WARNING: markdown exceeds maxChars (${markdown.length} > ${meta.maxChars})`);
  }

  if (lockGolden) {
    const goldenPath = join(dir, "golden.md");
    writeFileSync(goldenPath, `${markdown}\n`, "utf8");
    console.log(`Locked golden at ${goldenPath}`);
  }
};

const isCli =
  process.argv[1]?.includes("convert-fixture") ||
  import.meta.url === `file://${process.argv[1]}`;

if (isCli) {
  main().catch((error) => {
    console.error(error);
    process.exit(1);
  });
}
