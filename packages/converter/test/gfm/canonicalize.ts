import { Window } from "happy-dom";
import { renderGfm } from "./renderGfm.js";

/**
 * Canonical equivalence rules (via re-rendered HTML):
 * - `**bold**` and `__bold__` normalize to the same HTML
 * - Autolinks and explicit links with identical href/text normalize the same
 * - `<li>text</li>` and `<li><p>text</p></li>` normalize to the same structure
 * - Insignificant whitespace between block elements is collapsed
 * - Task list checkbox state is preserved in normalized output
 */
export const normalizeHtml = (html: string): string => {
  const window = new Window();
  window.document.body.innerHTML = html;

  const walk = (node: Node): string => {
    if (node.nodeType === node.TEXT_NODE) {
      return (node.textContent || "").replace(/\s+/g, " ");
    }

    if (node.nodeType !== node.ELEMENT_NODE) {
      return "";
    }

    const element = node as Element;
    const tag = element.tagName.toLowerCase();

    if (tag === "script" || tag === "style") {
      return "";
    }

    const attrs: string[] = [];
    if (tag === "a") {
      const href = element.getAttribute("href");
      const title = element.getAttribute("title");
      if (href) {
        attrs.push(`href="${href}"`);
      }
      if (title) {
        attrs.push(`title="${title.replace(/"/g, "&quot;")}"`);
      }
    }
    if (tag === "img") {
      const src = element.getAttribute("src");
      const alt = element.getAttribute("alt") ?? "";
      if (src) {
        attrs.push(`src="${src}"`);
      }
      attrs.push(`alt="${alt}"`);
    }
    if (tag === "input" && element.getAttribute("type") === "checkbox") {
      const checked = element.hasAttribute("checked") ? " checked" : "";
      return `<input type="checkbox"${checked}>`;
    }
    if (tag === "code" && element.parentElement?.tagName.toLowerCase() === "pre") {
      const className = element.getAttribute("class");
      if (className) {
        attrs.push(`class="${className}"`);
      }
    }
    if (tag === "th" || tag === "td") {
      const align = element.getAttribute("align");
      if (align) {
        attrs.push(`align="${align}"`);
      }
    }

    if (tag === "li") {
      const parts = Array.from(element.childNodes)
        .map((child) => {
          if (child.nodeType === child.ELEMENT_NODE) {
            const childElement = child as Element;
            const childTag = childElement.tagName.toLowerCase();
            if (childTag === "p" || childTag === "label") {
              return Array.from(childElement.childNodes)
                .map((grandchild) => walk(grandchild))
                .join("")
                .replace(/\s+/g, " ")
                .trim();
            }
          }
          return walk(child);
        })
        .filter(Boolean);
      return `<li>${parts.join(" ").replace(/\s+/g, " ").trim()}</li>`;
    }

    if (tag === "strong" || tag === "em" || tag === "code" || tag === "del" || tag === "s") {
      const inner = Array.from(element.childNodes)
        .map((child) => walk(child))
        .join("")
        .replace(/\s+/g, " ")
        .trim();
      return `<${tag}>${inner}</${tag}>`;
    }

    if (tag === "br") {
      return "<br>";
    }

    if (
      ["area", "base", "col", "embed", "hr", "img", "input", "link", "meta", "param", "source", "track", "wbr"].includes(
        tag
      )
    ) {
      const attrString = attrs.length > 0 ? ` ${attrs.join(" ")}` : "";
      return `<${tag}${attrString}>`;
    }

    const children = Array.from(element.childNodes)
      .map((child) => walk(child))
      .join("")
      .replace(/\s+/g, " ")
      .trim();

    const attrString = attrs.length > 0 ? ` ${attrs.join(" ")}` : "";
    if (!children) {
      return `<${tag}${attrString}></${tag}>`;
    }
    return `<${tag}${attrString}>${children}</${tag}>`;
  };

  const blocks = Array.from(window.document.body.childNodes)
    .map((node) => walk(node).trim())
    .filter(Boolean);

  return blocks.join("\n");
};

export const canonicalizeMarkdown = (markdown: string, tier: "tier1" | "tier2" = "tier1"): string => {
  return normalizeHtml(renderGfm(markdown, tier));
};
