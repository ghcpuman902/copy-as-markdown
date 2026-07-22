import MarkdownIt from "markdown-it";
import markdownItGithubAlerts from "markdown-it-github-alerts";
import markdownItMultimdTable from "markdown-it-multimd-table";
import markdownItTaskLists from "markdown-it-task-lists";

const strikethroughPlugin = (md: MarkdownIt): void => {
  md.inline.ruler.before("emphasis", "strikethrough", (state, silent) => {
    const start = state.pos;
    if (state.src.charCodeAt(start) !== 0x7e /* ~ */) {
      return false;
    }
    if (state.src.charCodeAt(start + 1) !== 0x7e) {
      return false;
    }

    let match = start + 2;
    while (match < state.src.length) {
      if (
        state.src.charCodeAt(match) === 0x7e &&
        state.src.charCodeAt(match + 1) === 0x7e &&
        match - start > 2
      ) {
        if (!silent) {
          const token = state.push("s_open", "s", 1);
          token.markup = "~~";
          const textToken = state.push("text", "", 0);
          textToken.content = state.src.slice(start + 2, match);
          const closeToken = state.push("s_close", "s", -1);
          closeToken.markup = "~~";
        }
        state.pos = match + 2;
        return true;
      }
      match += 1;
    }

    return false;
  });
};

let tier1Renderer: MarkdownIt | null = null;
let tier2Renderer: MarkdownIt | null = null;

const createTier1Renderer = (): MarkdownIt => {
  const md = new MarkdownIt({
    html: false,
    linkify: true,
    typographer: false,
  })
    .use(strikethroughPlugin)
    .use(markdownItMultimdTable, {
      multiline: true,
      rowspan: false,
      headerless: false,
    })
    .use(markdownItTaskLists, { enabled: true, label: false });

  return md;
};

const createTier2Renderer = (): MarkdownIt => {
  return createTier1Renderer().use(markdownItGithubAlerts);
};

export const getTier1Renderer = (): MarkdownIt => {
  if (!tier1Renderer) {
    tier1Renderer = createTier1Renderer();
  }
  return tier1Renderer;
};

export const getTier2Renderer = (): MarkdownIt => {
  if (!tier2Renderer) {
    tier2Renderer = createTier2Renderer();
  }
  return tier2Renderer;
};

export const renderGfm = (markdown: string, tier: "tier1" | "tier2" = "tier1"): string => {
  const renderer = tier === "tier2" ? getTier2Renderer() : getTier1Renderer();
  return renderer.render(markdown.trim());
};
