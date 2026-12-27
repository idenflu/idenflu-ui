import {
  cleanText,
  createDocument,
  isTextBlock,
  join,
  lengthOf,
  markNames,
  marksOf,
  maxDepth,
  paragraph,
  slice,
  textOf,
  type Marks,
  type RichTextBlock,
  type RichTextContent,
  type RichTextDocument,
  type RichTextHeadingLevel,
  type RichTextImage,
  type RichTextMark,
  type RichTextTable,
  type TextBlock,
} from "./model";

/** A caret place. row and col are 0 outside tables; an image has offset 0 before and 1 after it. */
export interface Point {
  block: number;
  row: number;
  col: number;
  offset: number;
}
export interface Selection {
  anchor: Point;
  focus: Point;
}
export interface Edit {
  doc: RichTextDocument;
  selection: Selection;
}
export type BlockKind = "paragraph" | "quote" | `heading-${RichTextHeadingLevel}`;
export type TableAction =
  | "row-above"
  | "row-below"
  | "column-before"
  | "column-after"
  | "header-row"
  | "delete-row"
  | "delete-column"
  | "delete-table";

export const point = (block: number, offset = 0, row = 0, col = 0): Point => ({ block, row, col, offset });
export const collapse = (at: Point): Selection => ({ anchor: at, focus: at });
export const comparePoints = (a: Point, b: Point) =>
  a.block - b.block || a.row - b.row || a.col - b.col || a.offset - b.offset;
export const isCollapsed = ({ anchor, focus }: Selection) => comparePoints(anchor, focus) === 0;
export const ordered = ({ anchor, focus }: Selection): readonly [Point, Point] =>
  comparePoints(anchor, focus) <= 0 ? [anchor, focus] : [focus, anchor];
export const sameLeaf = (a: Point, b: Point) => a.block === b.block && a.row === b.row && a.col === b.col;

/** Text under a point, or null on an image. */
export function contentAt(doc: RichTextDocument, at: Point): RichTextContent | null {
  const block = doc.blocks[at.block];
  if (!block || block.type === "image") return null;
  return block.type === "table" ? block.rows[at.row]?.[at.col] ?? null : block.content;
}

function withContent(block: RichTextBlock, at: Point, content: RichTextContent): RichTextBlock {
  if (block.type === "image") return block;
  if (block.type !== "table") return { ...block, content };
  return {
    ...block,
    rows: block.rows.map((row, r) =>
      r === at.row ? row.map((cell, c) => (c === at.col ? content : cell)) : row
    ),
  };
}

const splice = (doc: RichTextDocument, start: number, count: number, ...blocks: RichTextBlock[]) =>
  createDocument([...doc.blocks.slice(0, start), ...blocks, ...doc.blocks.slice(start + count)]);
const setContent = (doc: RichTextDocument, at: Point, content: RichTextContent) =>
  splice(doc, at.block, 1, withContent(doc.blocks[at.block], at, content));

/** Last place inside a block. */
export function endOf(doc: RichTextDocument, index: number): Point {
  const block = doc.blocks[index];
  if (block.type === "image") return point(index, 1);
  if (block.type !== "table") return point(index, lengthOf(block.content));
  const row = block.rows.length - 1, col = block.rows[row].length - 1;
  return point(index, lengthOf(block.rows[row][col]), row, col);
}

/** Moves a point into a document that may have become shorter. */
export function clampPoint(doc: RichTextDocument, at: Point): Point {
  const index = Math.min(at.block, doc.blocks.length - 1);
  if (index < at.block) return endOf(doc, index);
  const block = doc.blocks[index];
  if (block.type === "image") return point(index, Math.min(at.offset, 1));
  const row = block.type === "table" ? Math.min(at.row, block.rows.length - 1) : 0;
  const col = block.type === "table" ? Math.min(at.col, block.rows[row].length - 1) : 0;
  const next = point(index, 0, row, col);
  return { ...next, offset: Math.min(at.offset, lengthOf(contentAt(doc, next) ?? [])) };
}
export const clampSelection = (doc: RichTextDocument, { anchor, focus }: Selection): Selection => ({
  anchor: clampPoint(doc, anchor),
  focus: clampPoint(doc, focus),
});

/** Selects an image whole: a caret beside it has no place on screen. */
export function snapSelection(doc: RichTextDocument, selection: Selection): Selection {
  const { anchor, focus } = clampSelection(doc, selection);
  return anchor.block === focus.block && doc.blocks[anchor.block].type === "image"
    ? { anchor: point(anchor.block, 0), focus: point(anchor.block, 1) }
    : { anchor, focus };
}

/** The block when the selection is exactly one image. */
export function selectedImage({ doc, selection }: Edit): RichTextImage | null {
  const block = doc.blocks[selection.anchor.block];
  return block?.type === "image" && selection.focus.block === selection.anchor.block ? block : null;
}
export function currentTable({ doc, selection }: Edit): RichTextTable | null {
  const block = doc.blocks[selection.focus.block];
  return block?.type === "table" && selection.anchor.block === selection.focus.block ? block : null;
}

/** Runs over the selected part of every text in the range. */
function mapText(
  doc: RichTextDocument,
  [from, to]: readonly [Point, Point],
  change: (content: RichTextContent, start: number, end: number) => RichTextContent
): RichTextDocument {
  return createDocument(
    doc.blocks.map((block, index) => {
      if (index < from.block || index > to.block || block.type === "image") return block;
      const apply = (content: RichTextContent, row: number, col: number) => {
        const start = point(index, 0, row, col), end = point(index, lengthOf(content), row, col);
        if (comparePoints(end, from) < 0 || comparePoints(start, to) > 0) return content;
        return change(
          content,
          sameLeaf(start, from) ? from.offset : 0,
          sameLeaf(start, to) ? to.offset : end.offset
        );
      };
      return block.type === "table"
        ? { ...block, rows: block.rows.map((row, r) => row.map((cell, c) => apply(cell, r, c))) }
        : { ...block, content: apply(block.content, 0, 0) };
    })
  );
}

/** Joins text blocks, keeps the cells of a partly selected table and removes the rest. */
export function deleteSelection(edit: Edit): Edit {
  if (isCollapsed(edit.selection)) return edit;
  const { doc } = edit;
  const [from, to] = ordered(edit.selection);
  const first = doc.blocks[from.block], last = doc.blocks[to.block];
  const cut = (content: RichTextContent, start: number, end: number) =>
    join(slice(content, 0, start), slice(content, end));
  if (from.block === to.block) {
    if (first.type === "image")
      return { doc: splice(doc, from.block, 1, paragraph()), selection: collapse(point(from.block)) };
    return { doc: mapText(doc, [from, to], cut), selection: collapse(from) };
  }
  const partOf = (block: RichTextBlock, whole: boolean, range: readonly [Point, Point]) =>
    whole ? null : mapText(doc, range, cut).blocks[range[0].block];
  const head = partOf(
    first,
    first.type === "image" ? from.offset === 0 : first.type === "table" && comparePoints(from, point(from.block)) === 0,
    [from, endOf(doc, from.block)]
  );
  const tail = partOf(
    last,
    last.type === "image" ? to.offset === 1 : last.type === "table" && comparePoints(to, endOf(doc, to.block)) === 0,
    [point(to.block), to]
  );
  const count = to.block - from.block + 1;
  if (head && tail && isTextBlock(head) && isTextBlock(tail))
    return {
      doc: splice(doc, from.block, count, { ...head, content: join(head.content, tail.content) }),
      selection: collapse(from),
    };
  const kept = [head, tail].filter((block): block is RichTextBlock => !!block);
  if (!kept.some(isTextBlock)) kept.splice(head ? 1 : 0, 0, paragraph());
  const next = splice(doc, from.block, count, ...kept);
  const caret = head && head.type !== "image" ? from : point(from.block + kept.findIndex(isTextBlock));
  return { doc: next, selection: collapse(clampPoint(next, caret)) };
}

/** Marks for text typed at the caret. A link ends with its last letter. */
export function marksAt(doc: RichTextDocument, at: Point): Marks {
  const content = contentAt(doc, at) ?? [];
  const before = slice(content, at.offset - 1, at.offset)[0];
  const after = slice(content, at.offset, at.offset + 1)[0];
  const source = at.offset > 0 && before && before.text !== "\n" ? before : after;
  if (!source) return {};
  const { link, ...marks } = marksOf(source);
  return link && before?.link === link && after?.link === link ? { ...marks, link } : marks;
}

export function insertContent(edit: Edit, added: RichTextContent): Edit {
  // Cleaned as values are, so a copy of the document that an app hands back is equal to it.
  const content = added.map((span) => ({ ...span, text: cleanText(span.text) }));
  const { doc, selection } = deleteSelection(edit);
  const at = selection.focus;
  const current = contentAt(doc, at);
  if (!current) return { doc, selection };
  const next = join(slice(current, 0, at.offset), content, slice(current, at.offset));
  return {
    doc: setContent(doc, at, next),
    selection: collapse({ ...at, offset: at.offset + lengthOf(content) }),
  };
}

export const insertText = (edit: Edit, text: string, marks?: Marks) => {
  const [from] = ordered(edit.selection);
  // Replacing a selection keeps the look of its first letter.
  const own = isCollapsed(edit.selection) ? from : { ...from, offset: from.offset + 1 };
  return insertContent(edit, [{ ...(marks ?? marksAt(edit.doc, own)), text }]);
};

/** Text for one cell: blocks become lines and table cells are separated by tabs. */
const asLines = (blocks: readonly RichTextBlock[]): RichTextContent =>
  join(
    ...blocks.flatMap((block, index) => {
      const content: RichTextContent =
        block.type === "image"
          ? []
          : block.type === "table"
          ? block.rows.flatMap((row, r) => [
              ...(r ? [{ text: "\n" }] : []),
              ...row.flatMap((cell, c) => (c ? [{ text: "\t" }, ...cell] : cell)),
            ])
          : block.content;
      return index ? [[{ text: "\n" }], content] : [content];
    })
  );

export function insertBlocks(edit: Edit, blocks: readonly RichTextBlock[]): Edit {
  if (!blocks.length) return edit;
  const { doc, selection } = deleteSelection(edit);
  const at = selection.focus;
  const target = doc.blocks[at.block];
  if (target.type === "table") return insertContent({ doc, selection }, asLines(blocks));
  // A drop can land on an image, which stays where it is.
  if (!isTextBlock(target)) {
    const next = splice(doc, at.block + 1, 0, ...blocks);
    return { doc: next, selection: collapse(endOf(next, at.block + blocks.length)) };
  }
  const single = blocks[0];
  if (blocks.length === 1 && single.type === "paragraph") return insertContent({ doc, selection }, single.content);
  const before = slice(target.content, 0, at.offset), after = slice(target.content, at.offset);
  const next = [...blocks];
  const firstBlock = next[0], lastIndex = next.length - 1, lastBlock = next[lastIndex];
  // An empty line takes the kind of the first pasted block; text keeps its own.
  if (isTextBlock(firstBlock) && before.length)
    next[0] = { ...target, content: join(before, firstBlock.content) };
  else if (before.length) next.unshift({ ...target, content: before });
  const end = next.length - 1, tail = next[end];
  if (isTextBlock(lastBlock) && isTextBlock(tail)) {
    next[end] = { ...tail, content: join(tail.content, after) };
    return {
      doc: splice(doc, at.block, 1, ...next),
      selection: collapse(point(at.block + end, lengthOf(tail.content))),
    };
  }
  next.push(after.length ? { ...target, content: after } : paragraph());
  return { doc: splice(doc, at.block, 1, ...next), selection: collapse(point(at.block + end + 1)) };
}

export function splitBlock(edit: Edit): Edit {
  const image = selectedImage(edit);
  if (image) {
    const index = edit.selection.anchor.block + 1;
    return { doc: splice(edit.doc, index, 0, paragraph()), selection: collapse(point(index)) };
  }
  const { doc, selection } = deleteSelection(edit);
  const at = selection.focus, block = doc.blocks[at.block];
  if (!isTextBlock(block)) return insertText({ doc, selection }, "\n");
  const length = lengthOf(block.content);
  if (!length && block.type !== "paragraph") return liftBlock({ doc, selection });
  const rest = slice(block.content, at.offset);
  const next = block.type === "heading" && at.offset === length ? paragraph() : { ...block, content: rest };
  return {
    doc: splice(doc, at.block, 1, { ...block, content: slice(block.content, 0, at.offset) }, next),
    selection: collapse(point(at.block + 1)),
  };
}

/** One step back toward a plain paragraph: a nested item moves out first. */
function liftBlock({ doc, selection }: Edit): Edit {
  const index = selection.focus.block, block = doc.blocks[index] as TextBlock;
  return {
    doc: splice(
      doc,
      index,
      1,
      block.type === "listItem" && block.depth ? { ...block, depth: block.depth - 1 } : paragraph(block.content)
    ),
    selection,
  };
}

type Segmenter = new (
  locale?: string,
  options?: { granularity: "grapheme" }
) => { segment: (text: string) => Iterable<{ segment: string }> };

/** Length of the letter beside the caret, so one key removes a whole emoji. */
function letterLength(text: string, last: boolean) {
  const { Segmenter } = Intl as unknown as { Segmenter?: Segmenter };
  const part = last ? text.slice(-64) : text.slice(0, 64);
  const letters = Segmenter
    ? Array.from(new Segmenter(undefined, { granularity: "grapheme" }).segment(part), (item) => item.segment)
    : Array.from(part);
  return (last ? letters[letters.length - 1] : letters[0])?.length ?? 0;
}

/**
 * Deletes from the caret. `range` is what the browser would remove, such as a word.
 * At the edge of a block the kind of block decides instead.
 */
export function deleteFromCaret(edit: Edit, forward: boolean, range?: Selection | null): Edit {
  if (!isCollapsed(edit.selection)) return deleteSelection(edit);
  const { doc, selection } = edit;
  const at = selection.focus, block = doc.blocks[at.block], content = contentAt(doc, at);
  if (!content) return edit;
  const length = lengthOf(content);
  if (at.offset === (forward ? length : 0)) {
    if (!isTextBlock(block)) return edit;
    if (!forward && block.type !== "paragraph") return liftBlock(edit);
    const index = at.block + (forward ? 1 : -1), neighbour = doc.blocks[index];
    if (!neighbour) return edit;
    if (isTextBlock(neighbour))
      return deleteSelection({
        doc,
        selection: forward ? { anchor: at, focus: point(index) } : { anchor: endOf(doc, index), focus: at },
      });
    // An image or table is not removed at once: the caret enters it first.
    const removed = !length && at.block < doc.blocks.length - 1;
    const next = removed ? splice(doc, at.block, 1) : doc;
    const target = forward && removed ? at.block : index;
    return {
      doc: next,
      selection: snapSelection(next, collapse(forward ? point(target) : endOf(next, target))),
    };
  }
  const text = textOf(content);
  let [from, to] = forward
    ? [at.offset, at.offset + letterLength(text.slice(at.offset), false)]
    : [at.offset - letterLength(text.slice(0, at.offset), true), at.offset];
  if (range && !isCollapsed(range)) {
    const [start, end] = ordered(range);
    // Words and lines never reach into the next block. The caret itself is the other end.
    if (forward) to = Math.max(to, sameLeaf(end, at) ? end.offset : length);
    else from = Math.min(from, sameLeaf(start, at) ? start.offset : 0);
  }
  return deleteSelection({ doc, selection: { anchor: { ...at, offset: from }, focus: { ...at, offset: to } } });
}

/* Formatting */

export function activeMarks({ doc, selection }: Edit): Marks {
  if (isCollapsed(selection)) return marksAt(doc, selection.focus);
  let marks: Marks | null = null;
  mapText(doc, ordered(selection), (content, start, end) => {
    for (const span of slice(content, start, end)) {
      if (!marks) marks = marksOf(span);
      else {
        const current: Marks = marks, next: Marks = {};
        for (const name of markNames) if (current[name] && span[name]) next[name] = true;
        if (current.link && current.link === span.link) next.link = current.link;
        marks = next;
      }
    }
    return content;
  });
  return marks ?? {};
}

export function withMark(marks: Marks, name: RichTextMark, on: boolean): Marks {
  const next = { ...marks };
  if (on) next[name] = true;
  else delete next[name];
  return next;
}

export const formatSelection = ({ doc, selection }: Edit, change: (marks: Marks) => Marks): Edit => ({
  doc: mapText(doc, ordered(selection), (content, start, end) =>
    join(
      slice(content, 0, start),
      slice(content, start, end).map((span) => ({ text: span.text, ...change(marksOf(span)) })),
      slice(content, end)
    )
  ),
  selection,
});

/** The whole link around a caret, so editing it changes all of its text. */
export function linkRange({ doc, selection }: Edit): Selection {
  if (!isCollapsed(selection)) return selection;
  const at = selection.focus, content = contentAt(doc, at) ?? [];
  const link =
    slice(content, at.offset, at.offset + 1)[0]?.link ?? slice(content, at.offset - 1, at.offset)[0]?.link;
  if (!link) return selection;
  let start = at.offset, end = at.offset;
  while (start > 0 && slice(content, start - 1, start)[0]?.link === link) start--;
  while (slice(content, end, end + 1)[0]?.link === link) end++;
  return { anchor: { ...at, offset: start }, focus: { ...at, offset: end } };
}

/** Changes every selected text block outside tables. */
function mapBlocks({ doc, selection }: Edit, change: (block: TextBlock) => RichTextBlock): Edit {
  const [from, to] = ordered(selection);
  return {
    doc: createDocument(
      doc.blocks.map((block, index) =>
        index >= from.block && index <= to.block && isTextBlock(block) ? change(block) : block
      )
    ),
    selection,
  };
}
export function selectedTextBlocks({ doc, selection }: Edit): TextBlock[] {
  const [from, to] = ordered(selection);
  return doc.blocks.slice(from.block, to.block + 1).filter(isTextBlock);
}

export const kindOf = (block: TextBlock): BlockKind | "listItem" =>
  block.type === "heading" ? `heading-${block.level}` : block.type;

export const setKind = (edit: Edit, kind: BlockKind) =>
  mapBlocks(edit, ({ content }) =>
    kind === "paragraph" || kind === "quote"
      ? { type: kind, content }
      : { type: "heading", level: Number(kind.slice(-1)) as RichTextHeadingLevel, content }
  );

export function toggleList(edit: Edit, list: "bullet" | "ordered"): Edit {
  const on = selectedTextBlocks(edit).every((block) => block.type === "listItem" && block.list === list);
  return mapBlocks(edit, (block) =>
    on
      ? paragraph(block.content)
      : { type: "listItem", list, depth: block.type === "listItem" ? block.depth : 0, content: block.content }
  );
}

export function canIndent(edit: Edit, by: 1 | -1): boolean {
  const [from] = ordered(edit.selection);
  const blocks = selectedTextBlocks(edit);
  const before = edit.doc.blocks[from.block - 1];
  const first = blocks[0];
  if (first?.type !== "listItem") return false;
  if (by < 0) return blocks.some((block) => block.type === "listItem" && block.depth > 0);
  return before?.type === "listItem" && first.depth <= before.depth && first.depth < maxDepth;
}
export const indent = (edit: Edit, by: 1 | -1) =>
  mapBlocks(edit, (block) =>
    block.type === "listItem"
      ? { ...block, depth: Math.min(maxDepth, Math.max(0, block.depth + by)) }
      : block
  );

/* Images and tables */

/** Puts an image under a block, or in place of an empty line. The caret goes below it. */
export function insertImageAfter(edit: Edit, index: number, image: RichTextImage): Edit & { index: number } {
  const { doc, selection } = edit;
  const block = doc.blocks[index];
  const empty = block.type === "paragraph" && !block.content.length;
  const at = empty ? index : index + 1;
  const added = isTextBlock(doc.blocks[index + 1]) ? [image] : [image, paragraph()];
  const next = splice(doc, at, empty ? 1 : 0, ...added);
  const grown = next.blocks.length - doc.blocks.length;
  const move = (place: Point) =>
    place.block > index ? { ...place, block: place.block + grown } : place;
  const here = selection.focus.block === index && selection.anchor.block === index;
  return {
    doc: next,
    selection: here ? collapse(point(at + 1)) : { anchor: move(selection.anchor), focus: move(selection.focus) },
    index: at,
  };
}

export function updateImage(edit: Edit, alt: string): Edit {
  const image = selectedImage(edit);
  if (!image) return edit;
  return { doc: splice(edit.doc, edit.selection.anchor.block, 1, { ...image, alt }), selection: edit.selection };
}

export function insertTable(edit: Edit, rows: number, columns: number, headerRow: boolean): Edit {
  const cleared = deleteSelection(edit);
  const index = cleared.selection.focus.block;
  const block = cleared.doc.blocks[index];
  const table: RichTextTable = {
    type: "table",
    headerRow,
    rows: Array.from({ length: rows }, () => Array.from({ length: columns }, () => [])),
  };
  const empty = isTextBlock(block) && !block.content.length;
  const at = empty ? index : index + 1;
  return { doc: splice(cleared.doc, at, empty ? 1 : 0, table), selection: collapse(point(at)) };
}

const inserted = <T,>(items: readonly T[], index: number, item: T) => [
  ...items.slice(0, index),
  item,
  ...items.slice(index),
];
const removed = <T,>(items: readonly T[], index: number) => items.filter((_, i) => i !== index);

export function changeTable(edit: Edit, action: TableAction): Edit {
  const table = currentTable(edit);
  if (!table) return edit;
  const { doc } = edit;
  const { block, row, col } = edit.selection.focus;
  const { rows } = table;
  const update = (next: Partial<RichTextTable>, r = row, c = col): Edit => {
    const changed = splice(doc, block, 1, { ...table, ...next });
    return { doc: changed, selection: collapse(clampPoint(changed, point(block, 0, r, c))) };
  };
  const emptyRow = rows[0].map(() => []);
  switch (action) {
    case "row-above":
      return update({ rows: inserted(rows, row, emptyRow) });
    case "row-below":
      return update({ rows: inserted(rows, row + 1, emptyRow) }, row + 1);
    case "column-before":
      return update({ rows: rows.map((cells) => inserted(cells, col, [])) });
    case "column-after":
      return update({ rows: rows.map((cells) => inserted(cells, col + 1, [])) }, row, col + 1);
    case "header-row":
      return { ...update({ headerRow: !table.headerRow }), selection: edit.selection };
    case "delete-row":
      if (rows.length > 1) return update({ rows: removed(rows, row) });
      break;
    case "delete-column":
      if (rows[0].length > 1) return update({ rows: rows.map((cells) => removed(cells, col)) });
      break;
  }
  return { doc: splice(doc, block, 1, paragraph()), selection: collapse(point(block)) };
}

/** The next or previous cell with its text selected, or null past the ends of the table. */
export function moveCell(edit: Edit, by: 1 | -1): Selection | null {
  const table = currentTable(edit);
  if (!table) return null;
  const { block, row, col } = edit.selection.focus;
  const columns = table.rows[0].length, index = row * columns + col + by;
  if (index < 0 || index >= table.rows.length * columns) return null;
  const at = point(block, 0, Math.floor(index / columns), index % columns);
  return { anchor: at, focus: { ...at, offset: lengthOf(contentAt(edit.doc, at) ?? []) } };
}

/** Adds an empty line above the first block, which a table or image otherwise blocks. */
export const insertLineAbove = (edit: Edit): Edit => ({
  doc: splice(edit.doc, 0, 0, paragraph()),
  selection: collapse(point(0)),
});

/** The selected part of the document, for the clipboard. */
export function selectedBlocks({ doc, selection }: Edit): RichTextBlock[] {
  const range = ordered(selection), [from, to] = range;
  const kept = mapText(doc, range, slice);
  return kept.blocks.slice(from.block, to.block + 1).flatMap((block, i): RichTextBlock[] => {
    const index = from.block + i;
    if (block.type === "image")
      return (index === from.block && from.offset > 0) || (index === to.block && to.offset < 1) ? [] : [block];
    if (block.type !== "table") return [block];
    if (index === from.block && index === to.block && sameLeaf(from, to))
      return [paragraph(block.rows[from.row][from.col])];
    const outside = (r: number, c: number) =>
      (index === from.block && (r < from.row || (r === from.row && c < from.col))) ||
      (index === to.block && (r > to.row || (r === to.row && c > to.col)));
    const rows = block.rows
      .map((row, r) => row.map((cell, c) => (outside(r, c) ? null : cell)))
      .filter((row) => row.some((cell) => cell !== null))
      .map((row) => row.map((cell) => cell ?? []));
    return [{ ...block, headerRow: block.headerRow && (index !== from.block || from.row === 0), rows }];
  });
}
