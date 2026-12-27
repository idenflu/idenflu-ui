import { chunkBlocks, chunkTree, contentTree, toDom, type RenderMode } from "./render";
import { join, lengthOf, slice, type Marks, type RichTextBlock, type RichTextContent, type RichTextDocument } from "./model";
import { parseNodes } from "./parse";
import { comparePoints, contentAt, isCollapsed, ordered, point, sameLeaf, type Point, type Selection } from "./edits";
import { setDataFlag } from "../../shared/data-flag";

interface Chunk {
  blocks: readonly RichTextBlock[];
  element: HTMLElement;
  /** Elements that hold text, in reading order. */
  texts: HTMLElement[];
  signature: string;
}

const signatureOf = (blocks: readonly RichTextBlock[]) =>
  JSON.stringify(
    blocks.map((block) => {
      switch (block.type) {
        case "heading":
          return block.level;
        case "listItem":
          return [block.list, block.depth];
        case "image":
          return [block.src, block.alt];
        case "table":
          return [block.headerRow, block.rows.length, block.rows[0].length];
        default:
          return block.type;
      }
    })
  );
const contentsOf = (blocks: readonly RichTextBlock[]): readonly RichTextContent[] =>
  blocks.flatMap((block) =>
    block.type === "image" ? [] : block.type === "table" ? block.rows.flat() : [block.content]
  );
const textLength = (node: Text) => node.data.replace(/[\u200b\ufeff]/g, "").length;

/**
 * The editable DOM. Only this file touches it: it draws a document, reads back what an input
 * method or the browser wrote, and converts between DOM positions and document points.
 */
export class EditorView {
  private chunks: Chunk[] = [];
  private changed = new Set<Node>();
  private observer: MutationObserver | null;
  private mode: RenderMode = "editor";

  constructor(readonly root: HTMLElement, onForeignChange: () => void) {
    const { MutationObserver: Observer } = root.ownerDocument.defaultView!;
    this.observer = new Observer((records) => {
      this.collect(records);
      if (this.changed.size) onForeignChange();
    });
    root.replaceChildren();
    this.observer.observe(root, { childList: true, characterData: true, subtree: true });
  }

  destroy() {
    this.observer?.disconnect();
    this.observer = null;
  }

  private collect(records: readonly MutationRecord[]) {
    for (const { target } of records) {
      let node: Node = target;
      while (node !== this.root && node.parentNode && node.parentNode !== this.root) node = node.parentNode;
      this.changed.add(node);
    }
  }

  private build(blocks: readonly RichTextBlock[], signature = signatureOf(blocks)): Chunk {
    const element = toDom(chunkTree(blocks, this.mode)[0], this.root.ownerDocument) as HTMLElement;
    const type = blocks[0].type;
    const texts =
      type === "image"
        ? []
        : type === "paragraph" || type === "heading"
        ? [element]
        : Array.from(element.querySelectorAll<HTMLElement>(type === "table" ? "th, td" : "p"));
    return { blocks, element, texts, signature };
  }

  private fill(element: HTMLElement, content: RichTextContent) {
    const next = contentTree(content, this.mode).map((tree) => toDom(tree, this.root.ownerDocument));
    element.normalize();
    next.forEach((node, index) => {
      const current = element.childNodes[index];
      if (!current) element.append(node);
      // Untouched nodes keep the caret, the input method and spelling marks in place.
      else if (current.isEqualNode(node)) return;
      else if (current.nodeType === 3 && node.nodeType === 3) current.nodeValue = node.nodeValue;
      else current.replaceWith(node);
    });
    while (element.childNodes.length > next.length) element.lastChild!.remove();
  }

  /** Redraws what differs from the document, including anything the browser changed. */
  render(doc: RichTextDocument, mode: RenderMode) {
    this.collect(this.observer?.takeRecords() ?? []);
    if (mode !== this.mode) {
      this.mode = mode;
      for (const { element } of this.chunks) this.changed.add(element);
    }
    const next = chunkBlocks(doc.blocks);
    const old = this.chunks;
    const unchanged = (chunk: Chunk | undefined, blocks: readonly RichTextBlock[] | undefined) =>
      !!chunk &&
      !!blocks &&
      !this.changed.has(chunk.element) &&
      chunk.blocks.length === blocks.length &&
      chunk.blocks.every((block, index) => block === blocks[index]);
    let head = 0, tail = 0;
    while (unchanged(old[head], next[head])) head++;
    while (
      tail < Math.min(old.length, next.length) - head &&
      unchanged(old[old.length - 1 - tail], next[next.length - 1 - tail])
    )
      tail++;
    const middle = old.slice(head, old.length - tail);
    this.chunks = next.map((blocks, index) => {
      if (index < head) return old[index];
      if (index >= next.length - tail) return old[old.length - next.length + index];
      const previous = middle[index - head];
      if (unchanged(previous, blocks)) return previous;
      const signature = signatureOf(blocks);
      if (previous?.signature !== signature) return this.build(blocks, signature);
      const dirty = this.changed.has(previous.element);
      const before = contentsOf(previous.blocks);
      contentsOf(blocks).forEach((content, i) => {
        if (dirty || content !== before[i]) this.fill(previous.texts[i], content);
      });
      if (dirty) {
        const fresh = this.build(blocks, signature);
        const drawn = previous.element.cloneNode(true) as Element;
        for (const item of [drawn, ...Array.from(drawn.querySelectorAll("*"))]) item.removeAttribute("data-selected");
        if (!drawn.isEqualNode(fresh.element)) return fresh;
      }
      return { ...previous, blocks };
    });
    this.chunks.forEach(({ element }, index) => {
      const current = this.root.childNodes[index];
      if (current !== element) this.root.insertBefore(element, current ?? null);
    });
    while (this.root.childNodes.length > this.chunks.length) this.root.lastChild!.remove();
    this.changed.clear();
    this.observer?.takeRecords();
  }

  /** Blocks as the DOM shows them after the browser changed it, or null when it did not. */
  read(): RichTextBlock[] | null {
    this.collect(this.observer?.takeRecords() ?? []);
    if (!this.changed.size) return null;
    const known = new Map<Node, Chunk>(this.chunks.map((chunk) => [chunk.element, chunk]));
    const chunks: Chunk[] = [];
    const blocks = Array.from(this.root.childNodes).flatMap((node) => {
      const chunk = known.get(node);
      if (chunk && !this.changed.has(node)) {
        chunks.push(chunk);
        return chunk.blocks;
      }
      const parsed = parseNodes([node], { preserve: true });
      if (chunk && contentsOf(parsed).length === chunk.texts.length) chunks.push({ ...chunk, blocks: parsed });
      return parsed;
    });
    this.chunks = chunks;
    return blocks;
  }

  private *leaves(): Generator<{ at: Point; element: HTMLElement }> {
    let start = 0;
    for (const { blocks, texts, element } of this.chunks) {
      const block = blocks[0];
      if (block.type === "image") yield { at: point(start), element };
      else {
        const columns = block.type === "table" ? block.rows[0].length : 0;
        for (let index = 0; index < texts.length; index++)
          yield {
            at: columns
              ? point(start, 0, Math.floor(index / columns), index % columns)
              : point(start + index),
            element: texts[index],
          };
      }
      start += blocks.length;
    }
  }

  elementAt(at: Point): HTMLElement | null {
    for (const leaf of this.leaves()) if (sameLeaf(leaf.at, at)) return leaf.element;
    return null;
  }

  /** `end` reads a place between blocks as the end of the one before it. */
  toPoint(doc: RichTextDocument, node: Node, offset: number, end = false): Point | null {
    if (!this.root.contains(node)) return null;
    let nearest: Point | null = null;
    const next = node.childNodes[offset] as Node | undefined;
    for (const { at, element } of this.leaves()) {
      if (doc.blocks[at.block]?.type === "image") {
        if (element.contains(node)) return end ? { ...at, offset: 1 } : at;
      } else if (element.contains(node)) {
        const range = this.root.ownerDocument.createRange();
        range.setStart(element, 0);
        range.setEnd(node, offset);
        return { ...at, offset: Math.min(this.measure(range.cloneContents()), lengthOf(contentAt(doc, at) ?? [])) };
      }
      const position = next ? next.compareDocumentPosition(element) : node.compareDocumentPosition(element);
      const after = next
        ? next === element || !!(position & 4) || !!(position & 16)
        : !(position & 16) && !!(position & 4);
      if (after) return end && nearest ? nearest : at;
      const last = contentAt(doc, at);
      nearest = { ...at, offset: last ? lengthOf(last) : 1 };
    }
    return nearest;
  }

  private measure(fragment: DocumentFragment) {
    let length = 0;
    const walk = (node: Node) => {
      if (node.nodeType === 3) length += textLength(node as Text);
      else if (node.nodeName === "BR") length += 1;
      else node.childNodes.forEach(walk);
    };
    walk(fragment);
    return length;
  }

  toDom(at: Point): [Node, number] | null {
    const element = this.elementAt(at);
    if (!element) return null;
    if (element.parentNode === this.root && element.tagName === "FIGURE")
      return [this.root, Array.prototype.indexOf.call(this.root.childNodes, element) + at.offset];
    let left = at.offset;
    const find = (parent: Node): [Node, number] | null => {
      for (let index = 0; index < parent.childNodes.length; index++) {
        const child = parent.childNodes[index];
        if (child.nodeType === 3) {
          const length = (child as Text).data.length;
          // At a border the letter on the left decides, as it does for typed text.
          if (left <= length && (left > 0 || at.offset === 0 || child.previousSibling?.nodeName === "BR"))
            return [child, left];
          left -= Math.min(left, length);
        } else if (child.nodeName === "BR") {
          if (left === 0) return [parent, index];
          left -= 1;
          if (left === 0 && child.nextSibling?.nodeType !== 3) return [parent, index + 1];
        } else {
          const found = find(child);
          if (found) return found;
        }
      }
      return null;
    };
    return find(element) ?? [element, element.childNodes.length];
  }

  /** Selection inside the editor as document points, or null when it is elsewhere. */
  selection(doc: RichTextDocument): Selection | null {
    const selection = this.root.ownerDocument.getSelection();
    if (!selection?.rangeCount || !selection.anchorNode || !selection.focusNode) return null;
    const { anchorNode, anchorOffset, focusNode, focusOffset, isCollapsed: caret } = selection;
    if (caret) {
      const at = this.toPoint(doc, anchorNode, anchorOffset);
      return at && { anchor: at, focus: at };
    }
    const range = selection.getRangeAt(0);
    const backward = range.startContainer !== anchorNode || range.startOffset !== anchorOffset;
    const anchor = this.toPoint(doc, anchorNode, anchorOffset, backward);
    const focus = this.toPoint(doc, focusNode, focusOffset, !backward);
    return anchor && focus && { anchor, focus };
  }

  range(doc: RichTextDocument, range: StaticRange): Selection | null {
    const anchor = this.toPoint(doc, range.startContainer, range.startOffset);
    const focus = this.toPoint(doc, range.endContainer, range.endOffset, true);
    return anchor && focus && { anchor, focus };
  }

  select({ anchor, focus }: Selection) {
    const from = this.toDom(anchor), to = this.toDom(focus);
    const selection = this.root.ownerDocument.getSelection();
    if (!from || !to || !selection) return;
    if (
      selection.anchorNode === from[0] && selection.anchorOffset === from[1] &&
      selection.focusNode === to[0] && selection.focusOffset === to[1]
    )
      return;
    selection.setBaseAndExtent(...from, ...to);
  }

  /** Draws the selected image and the placeholder state. */
  mark(doc: RichTextDocument, selection: Selection | null) {
    const only = doc.blocks[0];
    setDataFlag(
      this.root,
      "data-empty",
      doc.blocks.length === 1 && only.type === "paragraph" && !only.content.length
    );
    const [from, to] = selection && !isCollapsed(selection) ? ordered(selection) : [null, null];
    for (const { at, element } of this.leaves())
      if (doc.blocks[at.block]?.type === "image")
        setDataFlag(
          element,
          "data-selected",
          !!from && !!to && comparePoints(from, at) <= 0 && comparePoints(to, { ...at, offset: 1 }) >= 0
        );
  }

  /**
   * Gives an input method an element with the chosen marks to write in, so bold picked before
   * typing Korean shows from the first letter. The zero-width space is dropped when read back.
   */
  openMarks(doc: RichTextDocument, at: Point, marks: Marks) {
    const element = this.elementAt(at), content = contentAt(doc, at);
    if (!element || !content) return;
    this.fill(element, [
      ...join(slice(content, 0, at.offset)),
      { ...marks, text: "\u200b" },
      ...join(slice(content, at.offset)),
    ]);
    const walker = this.root.ownerDocument.createTreeWalker(element, 4);
    while (walker.nextNode()) {
      const text = walker.currentNode as Text;
      const index = text.data.indexOf("\u200b");
      if (index < 0) continue;
      this.root.ownerDocument.getSelection()?.collapse(text, index + 1);
      return;
    }
  }

  /** Where the caret is drawn. An empty line has no text to measure, so its element is used. */
  caretRect(at: Point): DOMRect | null {
    const place = this.toDom(at);
    if (!place) return null;
    const range = this.root.ownerDocument.createRange();
    range.setStart(...place);
    const rect = range.getClientRects?.()[0];
    if (rect) return rect;
    const child = place[0].childNodes[place[1]] as Element | undefined;
    const box = child?.getBoundingClientRect?.();
    return box?.height ? box : this.elementAt(at)?.getBoundingClientRect() ?? null;
  }

  /** Scrolls every area around the caret just enough to show it. */
  reveal(at: Point) {
    const rect = this.caretRect(at);
    if (!rect?.height) return;
    const { documentElement: page, defaultView: window } = this.root.ownerDocument;
    let { top, bottom } = rect;
    const area = this.root.getBoundingClientRect();
    if (rect.left < area.left) this.root.scrollLeft += rect.left - area.left - 16;
    else if (rect.right > area.right) this.root.scrollLeft += rect.right - area.right + 16;
    for (let box: HTMLElement | null = this.root; box && window; box = box.parentElement) {
      if (box !== page && !/auto|scroll/.test(window.getComputedStyle(box).overflowY)) continue;
      const view = box === page ? { top: 0, bottom: window.innerHeight } : box.getBoundingClientRect();
      const by = top < view.top ? top - view.top - 8 : bottom > view.bottom ? bottom - view.bottom + 8 : 0;
      if (!by) continue;
      const before = box.scrollTop;
      box.scrollTop += by;
      top -= box.scrollTop - before;
      bottom -= box.scrollTop - before;
    }
  }
}
