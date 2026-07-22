# Fixture acceptance criteria

Run each fragment with the page URL and title supplied by the test. Assertions must inspect Markdown semantics rather than serializer whitespace that has no meaning.

## `article-with-structure.html`

- Retain the H1/H2 hierarchy, paragraph text, unordered-list items, figure image, and caption text.
- Resolve relative link and image URLs against the supplied page URL.
- Remove tracking parameters such as `utm_source`.
- Omit the `hidden` implementation note.
- Keep the described image as Markdown when it fits the image budget.

## `data-table.html`

- Emit a pipe table with a header separator because the first row uses `<th>`.
- Retain every table cell in its original row and column order.
- Preserve links in table cells as Markdown links, resolving relative URLs and removing tracking parameters.
- Escape literal pipes and flatten line breaks inside cells.
- Fall back to a row list, rather than misleading pipe-table output, if a future version adds merged cells.

## `code-and-lists.html`

- Retain ordered and nested unordered-list hierarchy.
- Render inline code using Markdown code delimiters.
- Render the `<pre><code>` content in a fenced block with its interior indentation unchanged.

## Universal requirements

- Do not emit `<script>`, `<style>`, source HTML tags, inline style attributes, unsafe `javascript:` URLs, or hidden content.
- Do not require a network request, browser automation, or a live source page at test time.
- Add a source note only when the converter summarizes images or materially cleans a link destination.
