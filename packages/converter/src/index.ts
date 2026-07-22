export {
  convertHTMLToMarkdown,
  type ConversionContext,
  type ConversionResult,
} from "./htmlToProseMirror";

export {
  sanitizeSelection,
  buildSourceNote,
  buildImagePlaceholder,
  decideImagePolicy,
  computeImageBudget,
  computeMaxKeepCount,
  collectImageMetadata,
  type PageContext,
  type ImageMetadata,
  type SanitizeReport,
  type SanitizeResult,
  type ImagePolicyDecision,
} from "./selectionSanitizer";

export {
  resolveConversionOptions,
  DEFAULT_PROFILE_ID,
  type ConversionOptions,
  type ConversionProfileId,
  type ImageMode,
  type LinkMode,
  type SourceNoteMode,
  type ResolvedConversionOptions,
} from "./conversionOptions";

export {
  sanitizeHref,
  resolveUrl,
  isNavigableHttpUrl,
  truncateUrlForDisplay,
  estimateImageMarkdownCost,
  type UrlSanitizeResult,
  type SanitizeHrefMode,
} from "./urlUtils";
