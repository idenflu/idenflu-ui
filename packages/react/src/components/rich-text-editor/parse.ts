import {
  createDocument,
  join,
  maxDepth,
  safeImage,
  safeLink,
  type Marks,
  type RichTextBlock,
  type RichTextContent,
  type RichTextDocument,
  type RichTextImage,
  type RichTextSpan,
  type TextBlock,
} from "./model";

type Shape<T> = T extends unknown ? Omit<T, "content"> : never;
type Kind = Shape<TextBlock>;
interface Context {
  marks: Marks;
  kind: Kind;
  /** Number of lists around the node. */
  lists: number;
  /** Inside a list item or a cell, where block tags only break the line. */
  inline: boolean;
  preserve: boolean;
}

const skipped = /* @__PURE__ */ new Set([
  "SCRIPT", "STYLE", "TEMPLATE", "NOSCRIPT", "HEAD", "TITLE", "META", "LINK", "SVG", "MATH", "IFRAME", "OBJECT",
  "EMBED", "VIDEO", "AUDIO", "CANVAS", "SELECT", "INPUT", "TEXTAREA", "BUTTON",
]);
const blockTags = /* @__PURE__ */ new Set([
  "ADDRESS", "ARTICLE", "ASIDE", "CENTER", "DD", "DETAILS", "DIV", "DL", "DT", "FIELDSET", "FIGCAPTION", "FIGURE",
  "FOOTER", "FORM", "HEADER", "HR", "MAIN", "NAV", "P", "PRE", "SECTION", "SUMMARY",
]);
const isElement = (node: Node): node is HTMLElement => node.nodeType === 1;

function marksFor(element: HTMLElement, marks: Marks): Marks {
  const next = { ...marks };
  switch (element.tagName) {
    case "B":
    case "STRONG":
      next.bold = true;
      break;
    case "I":
    case "EM":
      next.italic = true;
      break;
    case "U":
    case "INS":
      next.underline = true;
      break;
    case "S":
    case "STRIKE":
    case "DEL":
      next.strike = true;
      break;
    case "A": {
      const link = safeLink(element.getAttribute("href"));
      if (link) next.link = link;
      break;
    }
  }
  const style = element.style;
  const weight = style?.fontWeight, slant = style?.fontStyle;
  // Google Docs wraps the whole clipboard in <b style="font-weight:normal">.
  if (weight) {
    if (weight === "bold" || Number(weight) >= 600) next.bold = true;
    else if (weight === "normal" || Number(weight) < 600) delete next.bold;
  }
  if (slant === "italic") next.italic = true;
  else if (slant === "normal") delete next.italic;
  const line = `${style?.textDecoration ?? ""} ${style?.textDecorationLine ?? ""}`;
  // Links are underlined by the editor already.
  if (/underline/.test(line) && !next.link) next.underline = true;
  if (/line-through/.test(line)) next.strike = true;
  return next;
}

/**
 * Reads nodes into blocks. Only the tags, marks and addresses known here come through,
 * and nothing from the source is ever put into the page. `preserve` keeps spaces as they
 * are, for reading the editor itself.
 */
export function parseNodes(
  roots: Iterable<Node>,
  { preserve = false, onImage }: { preserve?: boolean; onImage?: (src: string) => boolean } = {}
): RichTextBlock[] {
  const blocks: RichTextBlock[] = [];
  let spans: RichTextSpan[] = [];
  let kind: Kind = { type: "paragraph" };
  // A line break asked for by a block tag is written once more text follows.
  let pendingBreak = false;

  const lastLetter = () => spans[spans.length - 1]?.text.slice(-1) ?? "";
  const take = (keepSpaces: boolean): RichTextContent => {
    const last = spans[spans.length - 1];
    if (last?.text.endsWith("\n")) last.text = last.text.slice(0, -1);
    else if (last && !keepSpaces) last.text = last.text.replace(/ $/, "");
    const content = join(
      spans.map((span) => ({ ...span, text: span.text.replace(/[\u200b\ufeff]/g, "").replace(/\u00a0/g, " ") }))
    );
    spans = [];
    pendingBreak = false;
    return content;
  };
  const flush = (force = false, keepSpaces = preserve) => {
    const had = spans.length > 0;
    const content = take(keepSpaces);
    if (content.length || (force || (had && kind.type !== "paragraph")))
      blocks.push({ ...kind, content } as TextBlock);
  };
  const write = (text: string, marks: Marks) => {
    if (!text) return;
    if (pendingBreak) {
      pendingBreak = false;
      if (spans.length && lastLetter() !== "\n") spans.push({ text: "\n" });
    }
    spans.push({ ...marks, text });
  };
  const image = (element: HTMLElement): RichTextImage | null => {
    const raw = element.getAttribute("src") ?? "";
    const src = safeImage(raw);
    if (!src || (onImage && !onImage(src))) {
      if (!src && raw) onImage?.("");
      return null;
    }
    return { type: "image", src, alt: element.getAttribute("alt") ?? "" };
  };

  function table(element: HTMLElement, context: Context) {
    const rows = Array.from(element.querySelectorAll("tr"));
    const cells = rows.map((row) =>
      Array.from(row.children).filter((cell): cell is HTMLElement => /^T[DH]$/.test(cell.tagName))
    );
    const count = cells.reduce((sum, row) => sum + row.length, 0);
    // Mail and web pages use tables for layout; their content is read as ordinary blocks.
    if (count < 2 || element.querySelector("table")) {
      for (const child of Array.from(element.childNodes)) walk(child, { ...context, inline: false });
      return;
    }
    const images: RichTextImage[] = [];
    const grid = cells.map((row) =>
      row.flatMap((cell) => {
        const own = parseNodes(cell.childNodes, { preserve: context.preserve, onImage });
        const content = own.flatMap((block): RichTextContent[] => {
          if (block.type === "image") images.push(block);
          return block.type === "image" || block.type === "table" ? [] : [block.content];
        });
        const text = join(...content.flatMap((part, i) => (i ? [[{ text: "\n" }], part] : [part])));
        // A cell that spans columns keeps the later columns in place.
        const span = Math.min(50, Math.max(1, Number(cell.getAttribute("colspan")) || 1));
        return [text, ...Array.from({ length: span - 1 }, (): RichTextContent => [])];
      })
    );
    const columns = Math.max(...grid.map((row) => row.length));
    blocks.push(
      {
        type: "table",
        headerRow: cells[0].length > 0 && cells[0].every((cell) => cell.tagName === "TH"),
        rows: grid.filter((row) => row.length).map((row) => [
          ...row,
          ...Array.from({ length: columns - row.length }, (): RichTextContent => []),
        ]),
      },
      ...images
    );
  }

  function block(element: HTMLElement, next: Kind, context: Context, force: boolean) {
    flush();
    kind = next;
    const before = blocks.length;
    for (const child of Array.from(element.childNodes)) walk(child, { ...context, kind: next });
    flush(force && blocks.length === before);
    kind = context.kind;
  }

  function walk(node: Node, context: Context) {
    if (node.nodeType === 3) {
      let text = node.nodeValue ?? "";
      if (!context.preserve) {
        text = text.replace(/[ \t\r\n\f]+/g, " ");
        if (!spans.length || pendingBreak || /[ \n]/.test(lastLetter())) text = text.replace(/^ /, "");
      } else text = text.replace(/\r\n?/g, "\n");
      write(text, context.marks);
      return;
    }
    if (!isElement(node) || skipped.has(node.tagName.toUpperCase())) return;
    const tag = node.tagName;
    const children = (next: Context) => {
      for (const child of Array.from(node.childNodes)) walk(child, next);
    };
    if (tag === "BR") return write("\n", context.marks);
    if (tag === "IMG") {
      const found = image(node);
      if (!found) return;
      flush();
      blocks.push(found);
      return;
    }
    if (tag === "TABLE") {
      flush();
      table(node, context);
      kind = context.kind;
      return;
    }
    if (tag === "UL" || tag === "OL") {
      flush();
      const list = { ...context, lists: context.lists + 1, inline: false };
      const item: Kind = {
        type: "listItem",
        list: tag === "OL" ? "ordered" : "bullet",
        depth: Math.min(maxDepth, context.lists),
      };
      for (const child of Array.from(node.childNodes)) {
        if (isElement(child) && child.tagName === "LI")
          block(child, item, { ...list, kind: item, inline: true }, true);
        else walk(child, list);
      }
      kind = context.kind;
      return;
    }
    const style = node.getAttribute("style") ?? "";
    // Word writes list items as paragraphs with the marker typed in front.
    if (/mso-list:\s*ignore/i.test(style)) return;
    const word = tag === "P" && /mso-list:[^;]*\blevel(\d)/i.exec(style);
    if (word) {
      const marker = Array.from(node.querySelectorAll("[style]")).find((item) =>
        /mso-list:\s*ignore/i.test(item.getAttribute("style") ?? "")
      );
      const next: Kind = {
        type: "listItem",
        list: /^\s*\(?[\p{L}\d]{1,4}[.)]/u.test(marker?.textContent ?? "") ? "ordered" : "bullet",
        depth: Math.min(maxDepth, Number(word[1]) - 1),
      };
      return block(node, next, context, false);
    }
    const next = {
      ...context,
      marks: marksFor(node, context.marks),
      preserve: context.preserve || tag === "PRE" || /^pre/.test(node.style?.whiteSpace ?? ""),
    };
    const heading = /^H([1-6])$/.exec(tag);
    if (context.inline) {
      const breaks = heading || tag === "BLOCKQUOTE" || blockTags.has(tag);
      if (breaks) pendingBreak = true;
      children(next);
      if (breaks) pendingBreak = true;
      return;
    }
    if (heading) {
      const level = Math.min(4, Math.max(2, Number(heading[1]))) as 2 | 3 | 4;
      return block(node, { type: "heading", level }, next, true);
    }
    if (tag === "BLOCKQUOTE") return block(node, { type: "quote" }, next, false);
    if (blockTags.has(tag)) {
      const line = tag === "P" || (tag === "DIV" && node.childNodes.length === 1 && node.firstChild?.nodeName === "BR");
      return block(node, context.kind, next, line);
    }
    children(next);
  }

  const context: Context = { marks: {}, kind, lists: 0, inline: false, preserve };
  for (const root of Array.from(roots)) walk(root, context);
  flush();
  return blocks;
}

/** Reads an HTML string in a separate document. Its nodes are only inspected and never added to the page. */
export function htmlToBlocks(html: string, onImage?: (src: string) => boolean): RichTextBlock[] {
  return parseNodes(new DOMParser().parseFromString(html, "text/html").body.childNodes, { onImage });
}

/**
 * HTML을 편집기 문서로 바꿉니다. 지원하는 구조와 서식, 안전한 주소만 남기고 스크립트, 이벤트 속성과
 * 스타일은 버립니다. DOMParser를 쓰므로 브라우저에서 실행합니다.
 */
export const richTextFromHtml = (html: string): RichTextDocument => createDocument(htmlToBlocks(html));

export const textToBlocks = (text: string): RichTextBlock[] =>
  text.split(/\r\n?|\n/).map((line) => ({
    type: "paragraph",
    content: line ? [{ text: line.replace(/[\u0000-\u0008\u000b-\u001f\u200b\ufeff]/g, "") }].filter((s) => s.text) : [],
  }));
