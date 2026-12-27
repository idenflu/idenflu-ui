/** 글자 한 구간입니다. 본문의 줄바꿈은 text에 \n으로 담습니다. */
export interface RichTextSpan {
  text: string;
  bold?: boolean;
  italic?: boolean;
  underline?: boolean;
  strike?: boolean;
  /** 연결할 주소입니다. http, https, mailto, tel과 /, ./, #으로 시작하는 주소만 남깁니다. */
  link?: string;
}

export type RichTextContent = readonly RichTextSpan[];

/** 제목 단계입니다. HTML의 h2, h3, h4와 같습니다. */
export type RichTextHeadingLevel = 2 | 3 | 4;

export interface RichTextParagraph {
  type: "paragraph";
  content: RichTextContent;
}
export interface RichTextHeading {
  type: "heading";
  level: RichTextHeadingLevel;
  content: RichTextContent;
}
export interface RichTextQuote {
  type: "quote";
  content: RichTextContent;
}
/** 목록의 항목 하나입니다. 이어진 항목이 한 목록이 되고 depth 0이 가장 바깥입니다. */
export interface RichTextListItem {
  type: "listItem";
  list: "bullet" | "ordered";
  depth: number;
  content: RichTextContent;
}
export interface RichTextImage {
  type: "image";
  /** http, https, 상대 주소와 PNG·JPEG·GIF·WebP·AVIF의 base64 데이터만 남깁니다. */
  src: string;
  /** 이미지의 내용을 설명하는 대체 텍스트입니다. */
  alt: string;
}
export interface RichTextTable {
  type: "table";
  /** 첫 행을 제목 행으로 표시합니다. */
  headerRow: boolean;
  /** 행, 열 순서로 담은 셀의 내용입니다. */
  rows: readonly (readonly RichTextContent[])[];
}

export type RichTextBlock =
  | RichTextParagraph
  | RichTextHeading
  | RichTextQuote
  | RichTextListItem
  | RichTextImage
  | RichTextTable;

/** 편집기의 값입니다. JSON으로 그대로 저장할 수 있습니다. */
export interface RichTextDocument {
  blocks: readonly RichTextBlock[];
}

export type RichTextMark = "bold" | "italic" | "underline" | "strike";
export type Marks = Omit<RichTextSpan, "text">;
export type TextBlock = Exclude<RichTextBlock, RichTextImage | RichTextTable>;

export const markNames: readonly RichTextMark[] = ["bold", "italic", "underline", "strike"];
export const maxDepth = 5;
/** One kind of line break, and no zero-width letters. */
export const cleanText = (text: string) => text.replace(/\r\n?/g, "\n").replace(/[\u200b\ufeff]/g, "");

/* Addresses */

/** Drops what browsers ignore inside an address, so "java\nscript:" cannot hide a scheme. */
const cleanAddress = (value: unknown) =>
  typeof value === "string"
    ? value.replace(/[\u0000-\u001f\u007f-\u009f\u200b\u2028\u2029\ufeff]/g, "").trim().replace(/ /g, "%20")
    : "";
const parses = (url: string) => {
  try {
    return !!new URL(url).hostname;
  } catch {
    return false;
  }
};
/** Relative to this site. "//host" and "/\host" lead to another one. */
const isRelative = (url: string) => /^\.{0,2}\/(?![/\\])/.test(url);

/** The address when a link may use it, otherwise "". */
export function safeLink(value: unknown): string {
  const url = cleanAddress(value);
  if (/^https?:\/\/[^/\\]/i.test(url)) return parses(url) ? url : "";
  if (/^mailto:[^?]/i.test(url) || /^tel:[+\d]/i.test(url)) return url;
  return isRelative(url) || /^#./.test(url) ? url : "";
}

/** The address when an image may load it, otherwise "". SVG data is left out. */
export function safeImage(value: unknown): string {
  if (typeof value === "string" && /^data:/i.test(value))
    return /^data:image\/(?:png|jpeg|gif|webp|avif);base64,[a-z\d+/]+={0,2}$/i.test(value) ? value : "";
  const url = cleanAddress(value);
  if (/^https?:\/\/[^/\\]/i.test(url)) return parses(url) ? url : "";
  return isRelative(url) ? url : "";
}

/** Completes what people type: example.com and name@example.com. */
export function typedLink(value: string): string {
  const url = cleanAddress(value);
  const safe = safeLink(url);
  if (safe) return safe;
  if (/^[^\s@:/]+@[^\s@:/]+\.[^\s@:/]+$/.test(url)) return safeLink(`mailto:${url}`);
  // A colon followed by a digit is a port, anything else is a scheme that is not allowed.
  if (/^[a-z][a-z\d+.-]*:(?!\d)/i.test(url)) return "";
  return /^[\p{L}\p{N}-]+(?:(?:\.[\p{L}\p{N}-]+)+(?::\d+)?|:\d+)(?:[/?#]|$)/u.test(url)
    ? safeLink(`https://${url}`)
    : "";
}

/* Content of one paragraph, heading, item or cell */

export const textOf = (content: RichTextContent) => content.map((span) => span.text).join("");
export const lengthOf = (content: RichTextContent) =>
  content.reduce((sum, span) => sum + span.text.length, 0);
export const marksOf = ({ text: _, ...marks }: RichTextSpan): Marks => marks;
export const sameMarks = (a: Marks, b: Marks) =>
  a.link === b.link && markNames.every((name) => !a[name] === !b[name]);

/** Joins pieces, merging neighbours that look the same and dropping empty ones. */
export function join(...parts: readonly RichTextContent[]): RichTextContent {
  const result: RichTextSpan[] = [];
  for (const part of parts)
    for (const span of part) {
      if (!span.text) continue;
      const last = result[result.length - 1];
      if (last && sameMarks(last, span))
        result[result.length - 1] = { ...last, text: last.text + span.text };
      else result.push(span);
    }
  return result;
}

export function slice(content: RichTextContent, start: number, end = Infinity): RichTextContent {
  const result: RichTextSpan[] = [];
  let at = 0;
  for (const span of content) {
    const text = span.text.slice(Math.max(0, start - at), Math.max(0, end - at));
    if (text) result.push({ ...span, text });
    at += span.text.length;
  }
  return result;
}

function cleanContent(value: unknown): RichTextContent {
  if (!Array.isArray(value)) return [];
  return join(
    value.map((span: Partial<RichTextSpan> | null) => {
      const next: RichTextSpan = {
        text: typeof span?.text === "string" ? cleanText(span.text) : "",
      };
      for (const name of markNames) if (span?.[name] === true) next[name] = true;
      const link = safeLink(span?.link);
      if (link) next.link = link;
      return next;
    })
  );
}

/* Documents */

export const paragraph = (content: RichTextContent = []): RichTextParagraph => ({ type: "paragraph", content });
export const isTextBlock = (block: RichTextBlock | undefined): block is TextBlock =>
  !!block && block.type !== "image" && block.type !== "table";

const clean = /* @__PURE__ */ new WeakSet<object>();

/**
 * Builds a document from blocks that are already valid. A list starts at depth 0 and
 * deepens one step at a time, and text always follows a table or an image, so the
 * caret has somewhere to go.
 */
export function createDocument(blocks: readonly RichTextBlock[]): RichTextDocument {
  const next: RichTextBlock[] = [];
  for (const block of blocks) {
    const last = next[next.length - 1];
    const limit = last?.type === "listItem" ? last.depth + 1 : 0;
    next.push(block.type === "listItem" && block.depth > limit ? { ...block, depth: limit } : block);
  }
  if (!isTextBlock(next[next.length - 1])) next.push(paragraph());
  const document = { blocks: next };
  clean.add(document);
  return document;
}

function cleanBlock(value: unknown): RichTextBlock | null {
  if (!value || typeof value !== "object") return null;
  const block = value as Record<string, unknown>;
  const content = () => cleanContent(block.content);
  switch (block.type) {
    case "paragraph":
    case "quote":
      return { type: block.type, content: content() };
    case "heading":
      return {
        type: "heading",
        level: block.level === 3 || block.level === 4 ? block.level : 2,
        content: content(),
      };
    case "listItem":
      return {
        type: "listItem",
        list: block.list === "ordered" ? "ordered" : "bullet",
        depth: Math.min(maxDepth, Math.max(0, Math.trunc(Number(block.depth)) || 0)),
        content: content(),
      };
    case "image": {
      const src = safeImage(block.src);
      return src ? { type: "image", src, alt: typeof block.alt === "string" ? block.alt : "" } : null;
    }
    case "table": {
      const rows = (Array.isArray(block.rows) ? block.rows : [])
        .filter(Array.isArray)
        .map((row: unknown[]) => row.map(cleanContent));
      const columns = Math.max(0, ...rows.map((row) => row.length));
      if (!columns) return null;
      return {
        type: "table",
        headerRow: block.headerRow === true,
        rows: rows.map((row) => [...row, ...Array.from({ length: columns - row.length }, () => [])]),
      };
    }
    default:
      return null;
  }
}

/** Keeps only what the editor supports. Values it made itself pass through untouched. */
export function normalizeDocument(value: unknown): RichTextDocument {
  if (value && typeof value === "object" && clean.has(value)) return value as RichTextDocument;
  const blocks = (value as Partial<RichTextDocument> | null | undefined)?.blocks;
  return createDocument(
    (Array.isArray(blocks) ? blocks : [])
      .map(cleanBlock)
      .filter((block): block is RichTextBlock => block !== null)
  );
}

/** Deep comparison that skips the parts two documents share. */
export function same(a: unknown, b: unknown): boolean {
  if (a === b) return true;
  if (!a || !b || typeof a !== "object" || typeof b !== "object") return false;
  if (Array.isArray(a) !== Array.isArray(b)) return false;
  const left = a as Record<string, unknown>, right = b as Record<string, unknown>;
  const keys = Object.keys(left);
  return keys.length === Object.keys(right).length && keys.every((key) => same(left[key], right[key]));
}

const isBlank = (content: RichTextContent) => !textOf(content).trim();

/** 글자, 이미지, 표가 하나도 없는지 확인합니다. 공백과 빈 줄만 있어도 비어 있는 것으로 봅니다. */
export const isRichTextEmpty = (document: RichTextDocument) =>
  normalizeDocument(document).blocks.every((block) => isTextBlock(block) && isBlank(block.content));

/** 서식을 뺀 글자만 돌려줍니다. 블록은 줄바꿈으로, 표의 셀은 탭으로 나눕니다. 글자 수를 셀 때 씁니다. */
export const richTextToText = (document: RichTextDocument) =>
  normalizeDocument(document)
    .blocks.map((block) =>
      block.type === "image"
        ? block.alt
        : block.type === "table"
        ? block.rows.map((row) => row.map((cell) => textOf(cell).replace(/\n/g, " ")).join("\t")).join("\n")
        : textOf(block.content)
    )
    .join("\n")
    .replace(/\n+$/, "");
