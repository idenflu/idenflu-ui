import * as React from "react";
import type { RichTextBlock, RichTextContent, RichTextDocument, RichTextListItem } from "./model";
import { normalizeDocument } from "./model";

/** Markup as data. The same tree becomes DOM nodes, the first React render and an HTML string. */
export type Tree = string | { tag: string; attributes: Record<string, string>; children: readonly Tree[] };
const node = (tag: string, children: readonly Tree[], attributes: Record<string, string> = {}): Tree => ({
  tag,
  attributes,
  children,
});

/**
 * editor adds the wrappers that caret placement needs. disabled is the same without link
 * addresses: such a link cannot take focus or be opened in any way.
 */
export type RenderMode = "editor" | "disabled" | "html";

const external = { target: "_blank", rel: "noopener noreferrer" };

export function contentTree(content: RichTextContent, mode: RenderMode): Tree[] {
  const result: Tree[] = [];
  let spaced = true;
  // HTML collapses repeated spaces, so every second one is a no-break space there.
  const encode = (text: string) =>
    mode !== "html"
      ? text
      : text.replace(/[^]/g, (letter) => {
          const next = letter === " " && spaced ? "\u00a0" : letter;
          spaced = next === " ";
          return next;
        });
  for (let index = 0; index < content.length; ) {
    const { link } = content[index];
    const run: Tree[] = [];
    // Neighbours with one address share one link, however they look.
    do {
      const span = content[index++];
      let pieces = span.text
        .split("\n")
        .flatMap((line, i): Tree[] => {
          if (i) spaced = true;
          return [...(i ? [node("br", [])] : []), ...(line ? [encode(line)] : [])];
        });
      if (span.strike) pieces = [node("s", pieces)];
      if (span.underline) pieces = [node("u", pieces)];
      if (span.italic) pieces = [node("em", pieces)];
      if (span.bold) pieces = [node("strong", pieces)];
      run.push(...pieces);
    } while (link !== undefined && index < content.length && content[index].link === link);
    if (link === undefined) result.push(...run);
    else
      result.push(
        node("a", run, mode === "disabled" ? {} : { href: link, ...(/^https?:/i.test(link) ? external : {}) })
      );
  }
  // A last line break shows only when another one follows it.
  const last = content[content.length - 1];
  if (!last || last.text.endsWith("\n")) result.push(node("br", []));
  return result;
}

function listTree(items: readonly RichTextListItem[], depth: number, mode: RenderMode): Tree[] {
  const lists: Tree[] = [];
  for (let index = 0; index < items.length; ) {
    const { list } = items[index];
    const children: Tree[] = [];
    while (index < items.length && items[index].list === list) {
      const text = contentTree(items[index++].content, mode);
      const start = index;
      while (index < items.length && items[index].depth > depth) index++;
      children.push(
        node("li", [
          ...(mode === "html" ? text : [node("p", text)]),
          ...listTree(items.slice(start, index), depth + 1, mode),
        ])
      );
    }
    lists.push(node(list === "ordered" ? "ol" : "ul", children));
  }
  return lists;
}

/** Blocks drawn by one top-level element: a whole list, a whole quote or a single block. */
export function chunkBlocks(blocks: readonly RichTextBlock[]): RichTextBlock[][] {
  const chunks: RichTextBlock[][] = [];
  for (const block of blocks) {
    const chunk = chunks[chunks.length - 1];
    const type = chunk?.[0].type;
    if (type === block.type && (type === "listItem" || type === "quote")) chunk.push(block);
    else chunks.push([block]);
  }
  return chunks;
}

export function chunkTree(chunk: readonly RichTextBlock[], mode: RenderMode): Tree[] {
  const block = chunk[0];
  switch (block.type) {
    case "paragraph":
      return [node("p", contentTree(block.content, mode))];
    case "heading":
      return [node(`h${block.level}`, contentTree(block.content, mode))];
    case "quote":
      return [
        node("blockquote", (chunk as (typeof block)[]).map((item) => node("p", contentTree(item.content, mode)))),
      ];
    case "listItem": {
      const lists = listTree(chunk as RichTextListItem[], 0, mode);
      return mode === "html" ? lists : [node("div", lists, { "data-list": "" })];
    }
    case "image":
      return [
        node(
          "figure",
          [node("img", [], { src: block.src, alt: block.alt, ...(mode === "html" ? {} : { draggable: "false" }) })],
          mode !== "html" ? { contenteditable: "false" } : {}
        ),
      ];
    case "table": {
      const [first, ...rest] = block.rows;
      const body = block.headerRow ? rest : block.rows;
      const row = (cells: readonly RichTextContent[], tag: "th" | "td") =>
        node("tr", cells.map((cell) => node(tag, contentTree(cell, mode), tag === "th" ? { scope: "col" } : {})));
      const table = node("table", [
        ...(block.headerRow ? [node("thead", [row(first, "th")])] : []),
        ...(body.length ? [node("tbody", body.map((cells) => row(cells, "td")))] : []),
      ]);
      return [table];
    }
  }
}

export function toDom(tree: Tree, owner: Document): Node {
  if (typeof tree === "string") return owner.createTextNode(tree);
  const element = owner.createElement(tree.tag);
  for (const name in tree.attributes) element.setAttribute(name, tree.attributes[name]);
  element.append(...tree.children.map((child) => toDom(child, owner)));
  return element;
}

/** First render, also on a server. Afterwards the editor owns these nodes. */
export function toReact(trees: readonly Tree[]): React.ReactNode[] {
  return trees.map((tree, index) => {
    if (typeof tree === "string") return tree;
    const { contenteditable, ...attributes } = tree.attributes;
    return React.createElement(
      tree.tag,
      {
        key: index,
        ...attributes,
        ...(contenteditable ? { contentEditable: false } : {}),
      },
      ...(tree.children.length ? toReact(tree.children) : [])
    );
  });
}

const escape = (text: string) =>
  text.replace(/[&<>"\u00a0]/g, (letter) =>
    ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[letter] ?? "&nbsp;")
  );
const toHtml = (tree: Tree): string => {
  if (typeof tree === "string") return escape(tree);
  const attributes = Object.entries(tree.attributes)
    .map(([name, value]) => ` ${name}="${escape(value)}"`)
    .join("");
  const open = `<${tree.tag}${attributes}>`;
  return tree.tag === "br" || tree.tag === "img" ? open : `${open}${tree.children.map(toHtml).join("")}</${tree.tag}>`;
};

export const blocksToHtml = (blocks: readonly RichTextBlock[]) =>
  chunkBlocks(blocks)
    .flatMap((chunk) => chunkTree(chunk, "html"))
    .map(toHtml)
    .join("");

/**
 * 문서를 HTML 문자열로 바꿉니다. 글자와 속성은 모두 이스케이프하고 허용한 태그와 주소만 넣습니다.
 * 브라우저 API를 쓰지 않아 서버에서도 실행할 수 있습니다.
 */
export const richTextToHtml = (document: RichTextDocument) =>
  blocksToHtml(normalizeDocument(document).blocks);
