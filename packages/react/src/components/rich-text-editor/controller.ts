import {
  activeMarks,
  canIndent,
  clampSelection,
  collapse,
  comparePoints,
  contentAt,
  currentTable,
  deleteFromCaret,
  deleteSelection,
  endOf,
  formatSelection,
  indent,
  insertBlocks,
  insertLineAbove,
  insertText,
  isCollapsed,
  moveCell,
  ordered,
  point,
  sameLeaf,
  selectedBlocks,
  selectedImage,
  setKind,
  snapSelection,
  splitBlock,
  toggleList,
  withMark,
  type Edit,
  type Point,
  type Selection,
} from "./edits";
import {
  createDocument,
  isTextBlock,
  lengthOf,
  normalizeDocument,
  richTextToText,
  safeLink,
  same,
  type Marks,
  type RichTextDocument,
  type RichTextHeadingLevel,
  type RichTextMark,
} from "./model";
import { htmlToBlocks, textToBlocks } from "./parse";
import { blocksToHtml } from "./render";
import { EditorView } from "./view";

interface Snapshot {
  doc: RichTextDocument;
  selection: Selection;
}
/** Everything an owner's answer to a change can bring back. */
interface State extends Snapshot {
  undo: readonly Snapshot[];
  redo: readonly Snapshot[];
}
/** A place that follows its block while the document changes, for work that ends later. */
export interface Bookmark {
  block: number;
}
export interface ControllerOptions {
  editable: () => boolean;
  disabled: boolean;
  allowImages: boolean;
  maxImageBytes: number;
  /** Base64 images from the clipboard go through the app's upload when it has one. */
  uploadsImages: boolean;
  onChange: (doc: RichTextDocument) => void;
  onFiles: (files: File[]) => void;
  /** Images in pasted content that the editor could not keep. */
  onImagesDropped: () => void;
  onImageTooLarge: (name: string) => void;
  /** The owner switched to another document, so work started for the old one ends. */
  onReplace: () => void;
  onLink: () => void;
  onToolbar: () => void;
}

const historyLimit = 100;
const typingPause = 1000;
const start = /* @__PURE__ */ point(0);

const imageFiles = (data: DataTransfer | null) =>
  Array.from(data?.files ?? []).filter((file) => file.type.startsWith("image/"));

const dataType = (src: string) => src.slice(5, src.indexOf(";")).toLowerCase();
/** Bytes in a base64 address, counted without decoding it. */
const dataSize = (src: string) => {
  const length = src.length - src.indexOf(",") - 1;
  return Math.floor((length * 3) / 4) - (src.endsWith("==") ? 2 : src.endsWith("=") ? 1 : 0);
};
function dataFile({ src, name }: { src: string; name: string }): File {
  const bytes = Uint8Array.from(atob(src.slice(src.indexOf(",") + 1)), (letter) => letter.charCodeAt(0));
  return new File([bytes], name, { type: dataType(src) });
}

/**
 * Turns input into edits of the document and keeps the history. The browser only writes into
 * the page by itself while an input method composes; that text is read back.
 */
export class EditorController {
  options!: ControllerOptions;
  selection: Selection = collapse(start);
  composing = false;
  /** Marks chosen at a caret for the next letter. */
  pending: Marks | null = null;
  readonly bookmarks = new Set<Bookmark>();
  private view: EditorView | null = null;
  private undoStack: readonly Snapshot[] = [];
  private redoStack: readonly Snapshot[] = [];
  private group = "";
  private groupTime = 0;
  /** State before changes that a controlled owner has not accepted yet. */
  private unconfirmed: State | null = null;
  /** Changes reported to the owner and not seen in its value yet. The value may follow some renders later. */
  private reported: readonly State[] = [];
  private received: unknown;
  private leaveWithTab = false;

  constructor(public doc: RichTextDocument, private readonly notify: () => void) {}

  get canUndo() {
    return this.undoStack.length > 0;
  }
  get canRedo() {
    return this.redoStack.length > 0;
  }
  get marks(): Marks {
    return this.pending ?? activeMarks(this);
  }

  attach(root: HTMLElement): () => void {
    const page = root.ownerDocument;
    const view = new EditorView(root, () => {
      if (this.composing) return;
      // Browser extensions and spelling fixes write without asking.
      if (this.options.editable()) this.sync();
      this.paint();
    });
    this.view = view;
    this.paint();
    const listeners: [EventTarget, string, (event: never) => void][] = [
      [root, "beforeinput", this.beforeInput],
      [root, "input", () => this.composing && this.sync()],
      [root, "compositionstart", this.compositionStart],
      [root, "compositionend", this.compositionEnd],
      [root, "keydown", this.keyDown],
      [root, "copy", this.copy],
      [root, "cut", this.copy],
      [root, "paste", this.paste],
      [root, "dragstart", (event: DragEvent) => this.options.editable() && event.preventDefault()],
      [root, "dragover", this.dragOver],
      [root, "drop", this.drop],
      [root, "mousedown", this.mouseDown],
      [root, "focus", this.focused],
      [page, "selectionchange", this.selectionChange],
    ];
    for (const [target, type, listener] of listeners) target.addEventListener(type, listener as EventListener);
    return () => {
      for (const [target, type, listener] of listeners)
        target.removeEventListener(type, listener as EventListener);
      view.destroy();
      this.view = null;
      this.composing = false;
    };
  }

  private get hasFocus() {
    const root = this.view?.root;
    return !!root && (root.getRootNode() as Document | ShadowRoot).activeElement === root;
  }

  paint(reveal = false) {
    const { view } = this;
    if (!view || this.composing) return;
    view.render(this.doc, this.options.disabled ? "disabled" : "editor");
    view.mark(this.doc, this.selection);
    if (!this.hasFocus || !this.options.editable()) return;
    view.select(this.selection);
    if (reveal) view.reveal(this.selection.focus);
  }

  /* Documents */

  /** Applies an edit. Edits of one group that follow quickly are undone together. */
  commit(edit: Edit, group = "") {
    if (edit.doc === this.doc) {
      this.setSelection(edit.selection);
      return;
    }
    const now = Date.now();
    this.holdUnconfirmed();
    if (!group || group !== this.group || now - this.groupTime > typingPause || !this.canUndo)
      this.undoStack = [...this.undoStack.slice(1 - historyLimit), { doc: this.doc, selection: this.selection }];
    this.redoStack = [];
    this.group = group;
    this.groupTime = now;
    this.replace(edit.doc, edit.selection);
    this.report();
  }

  private get state(): State {
    return { doc: this.doc, selection: this.selection, undo: this.undoStack, redo: this.redoStack };
  }
  private holdUnconfirmed() {
    this.unconfirmed ??= this.state;
  }
  private report() {
    this.reported = [...this.reported.slice(1 - historyLimit), this.state];
    this.paint(true);
    this.options.onChange(this.doc);
    this.notify();
  }

  private replace(doc: RichTextDocument, selection: Selection) {
    const before = this.doc.blocks, after = doc.blocks;
    if (this.bookmarks.size) {
      let head = 0, tail = 0;
      while (head < before.length && before[head] === after[head]) head++;
      while (
        tail < Math.min(before.length, after.length) - head &&
        before[before.length - 1 - tail] === after[after.length - 1 - tail]
      )
        tail++;
      for (const mark of this.bookmarks) {
        if (mark.block >= before.length - tail) mark.block += after.length - before.length;
        else if (mark.block >= head) mark.block = Math.max(0, Math.min(mark.block, after.length - tail - 1));
      }
    }
    this.doc = doc;
    this.selection = snapSelection(doc, selection);
    this.pending = null;
  }

  /**
   * Takes the value a controlled owner rendered with. It is the current document, a refusal of
   * the last changes, or an earlier change that arrives late: those keep the history. Only a
   * document that never came from here replaces this one.
   */
  receive(value: unknown) {
    const doc = normalizeDocument(value);
    const last = (list: readonly State[], test: (state: State) => boolean) => list.map(test).lastIndexOf(true);
    if (same(doc, this.doc)) {
      if (this.composing) return;
      this.unconfirmed = null;
      // The value of the render before says nothing about newer changes.
      if (value !== this.received)
        this.reported = this.reported.slice(last(this.reported, (state) => state.doc === this.doc) + 1);
      this.received = value;
      return;
    }
    const held = this.unconfirmed && same(this.unconfirmed.doc, doc) ? this.unconfirmed : null;
    const index = held ? -1 : last(this.reported, (state) => same(state.doc, doc));
    const known = held ?? this.reported[index];
    // Uploads stop now even if the text waits for the end of a syllable.
    if (!known) this.options.onReplace();
    if (this.composing) return;
    this.received = value;
    this.unconfirmed = null;
    if (known) {
      this.replace(known.doc, known.selection);
      this.undoStack = known.undo;
      this.redoStack = known.redo;
      this.group = "";
      this.reported = this.reported.slice(index + 1);
    } else this.load(doc);
    this.paint();
    this.notify();
  }

  /** Starts over with another document and an empty history. */
  load(doc: RichTextDocument) {
    this.replace(doc, clampSelection(doc, this.selection));
    this.undoStack = this.redoStack = [];
    this.group = "";
    this.unconfirmed = null;
    this.reported = [];
    this.paint();
  }

  travel(back: boolean) {
    const from = back ? this.undoStack : this.redoStack;
    const target = from[from.length - 1];
    if (!target) return;
    this.holdUnconfirmed();
    const here = { doc: this.doc, selection: this.selection };
    this.undoStack = back ? from.slice(0, -1) : [...this.undoStack, here];
    this.redoStack = back ? [...this.redoStack, here] : from.slice(0, -1);
    this.group = "";
    this.replace(target.doc, target.selection);
    this.report();
  }

  /** Reads what the browser wrote into the document. */
  private sync(): boolean {
    const blocks = this.view?.read();
    if (!blocks) return false;
    const next = createDocument(blocks);
    const selection = this.view!.selection(next) ?? this.selection;
    if (same(next, this.doc)) {
      this.selection = clampSelection(this.doc, selection);
      return true;
    }
    this.commit({ doc: next, selection }, "typing");
    this.view?.mark(this.doc, null);
    return true;
  }

  /* Selection */

  setSelection(selection: Selection) {
    this.selection = snapSelection(this.doc, selection);
    this.pending = null;
    this.group = "";
    this.paint(true);
    this.notify();
  }

  /** The DOM is ahead of the last selectionchange when keys follow quickly. */
  private readSelection() {
    if (!this.hasFocus) return;
    const found = this.view?.selection(this.doc);
    if (!found) return;
    const next = snapSelection(this.doc, found);
    if (same(next, this.selection)) return;
    this.selection = next;
    this.pending = null;
    this.group = "";
    this.view?.mark(this.doc, next);
  }

  private selectionChange = () => {
    if (this.composing || !this.hasFocus || !this.options.editable()) return;
    const before = this.selection;
    this.readSelection();
    if (before !== this.selection) {
      this.leaveWithTab = false;
      this.notify();
    }
  };

  focus() {
    const { view } = this;
    if (!view) return;
    const { selection } = this;
    view.root.focus({ preventScroll: true });
    this.selection = selection;
    this.paint(true);
  }

  private pressed = false;
  private focused = () => {
    // A press places the caret itself. Keyboard focus returns to the last place.
    if (!this.pressed && this.options.editable()) this.view?.select(this.selection);
  };

  private mouseDown = (event: MouseEvent) => {
    this.pressed = true;
    setTimeout(() => (this.pressed = false), 0);
    const figure = (event.target as Element).closest?.("figure");
    const root = this.view?.root;
    if (!figure || !root || !this.options.editable()) return;
    event.preventDefault();
    const at = this.view!.toPoint(this.doc, figure, 0);
    if (!at) return;
    this.selection = snapSelection(this.doc, collapse(at));
    this.focus();
    this.setSelection(this.selection);
  };

  /* Commands */

  /** Runs a toolbar command. An unfinished syllable is settled first. */
  run(change: (edit: Edit) => Edit) {
    if (!this.options.editable()) return;
    if (this.composing) {
      this.view?.root.blur();
      // Some input methods report the end only later.
      if (this.composing) this.compositionEnd();
    }
    this.commit(change(this));
    this.focus();
  }

  toggleMark(name: RichTextMark) {
    const on = !this.marks[name];
    if (!isCollapsed(this.selection))
      return this.run((edit) => formatSelection(edit, (marks) => withMark(marks, name, on)));
    if (this.composing || !this.options.editable()) return;
    const pending = withMark(this.marks, name, on);
    this.focus();
    this.pending = pending;
    this.notify();
  }

  /* Events */

  private beforeInput = (event: InputEvent) => {
    const { inputType } = event;
    if (!this.options.editable()) return event.preventDefault();
    if (this.composing || event.isComposing || /Composition/.test(inputType)) return;
    event.preventDefault();
    this.readSelection();
    const range = event.getTargetRanges?.()[0];
    const target = range ? this.view!.range(this.doc, range) : null;
    switch (inputType) {
      case "insertText":
      case "insertReplacementText":
      case "insertFromYank": {
        const text = event.data ?? event.dataTransfer?.getData("text/plain") ?? "";
        if (!text) return;
        // Spelling fixes and double-space periods replace text beside the caret.
        const [from, to] = target ? ordered(target) : ordered(this.selection);
        // A collapsed range is ignored: Chromium reports it before the space that was just typed.
        const replaces = target && !isCollapsed(target) && sameLeaf(from, to) && isCollapsed(this.selection);
        const selection = replaces ? target : this.selection;
        return this.commit(
          insertText({ doc: this.doc, selection }, text, this.pending ?? undefined),
          isCollapsed(this.selection) ? "typing" : ""
        );
      }
      case "insertParagraph":
        return this.commit(splitBlock(this));
      case "insertLineBreak":
        return this.commit(
          selectedImage(this) ? splitBlock(this) : insertText(this, "\n", this.pending ?? undefined)
        );
      case "formatBold":
        return this.toggleMark("bold");
      case "formatItalic":
        return this.toggleMark("italic");
      case "formatUnderline":
        return this.toggleMark("underline");
      case "formatStrikeThrough":
        return this.toggleMark("strike");
      case "historyUndo":
        return this.travel(true);
      case "historyRedo":
        return this.travel(false);
    }
    if (/^delete/.test(inputType) && !/^deleteBy/.test(inputType))
      this.commit(
        deleteFromCaret(this, /Forward$/.test(inputType), target),
        isCollapsed(this.selection) ? inputType : ""
      );
  };

  private compositionStart = () => {
    if (!this.options.editable()) return;
    this.readSelection();
    const [from, to] = ordered(this.selection);
    const marks = this.pending;
    // The browser would merge blocks or replace an image by itself.
    if (!isCollapsed(this.selection) && (!sameLeaf(from, to) || selectedImage(this)))
      this.commit(deleteSelection(this));
    this.composing = true;
    if (marks && isCollapsed(this.selection)) this.view?.openMarks(this.doc, this.selection.focus, marks);
  };

  private compositionEnd = () => {
    if (!this.composing) return;
    this.sync();
    this.composing = false;
    this.paint();
    // A controlled value that arrived meanwhile is compared on the next render.
    this.notify();
  };

  private keyDown = (event: KeyboardEvent) => {
    if (this.composing || event.isComposing || event.keyCode === 229) return;
    const { key, shiftKey: shift } = event;
    const command = event.ctrlKey !== event.metaKey;
    // F10 is announced to screen reader users, so it also works from a read-only editor.
    if (key === "F10" && event.altKey) {
      event.preventDefault();
      return this.options.onToolbar();
    }
    if (!this.options.editable()) return;
    const handle = (action: () => void) => {
      event.preventDefault();
      action();
    };
    this.readSelection();
    if (command) {
      // Korean layouts report ㅠ for B, so letters fall back to their place on the keyboard.
      const letter = /^[a-z]$/i.test(key) ? key.toLowerCase() : event.code.replace(/^Key|^Digit/, "").toLowerCase();
      const digit = event.code.replace(/^Digit/, "");
      if (event.altKey) {
        if (digit === "0") return handle(() => this.run((edit) => setKind(edit, "paragraph")));
        if (/^[123]$/.test(digit))
          return handle(() =>
            this.run((edit) => setKind(edit, `heading-${(Number(digit) + 1) as RichTextHeadingLevel}`))
          );
        return;
      }
      if (letter === "z") return handle(() => this.travel(!shift));
      if (letter === "y" && !shift) return handle(() => this.travel(false));
      if (letter === "x" && shift) return handle(() => this.toggleMark("strike"));
      if (shift && digit === "7") return handle(() => this.run((edit) => toggleList(edit, "ordered")));
      if (shift && digit === "8") return handle(() => this.run((edit) => toggleList(edit, "bullet")));
      if (shift) return;
      if (letter === "b") return handle(() => this.toggleMark("bold"));
      if (letter === "i") return handle(() => this.toggleMark("italic"));
      if (letter === "u") return handle(() => this.toggleMark("underline"));
      if (letter === "k") return handle(this.options.onLink);
      if (letter === "a")
        return handle(() =>
          this.setSelection({ anchor: start, focus: endOf(this.doc, this.doc.blocks.length - 1) })
        );
      return;
    }
    if (event.altKey || event.ctrlKey || event.metaKey) return;
    if (key === "Escape") {
      // Where Tab works on the text, the first Escape only releases it. A dialog around the
      // editor closes with the next one, or at once where there is nothing to release.
      if (!this.leaveWithTab && (currentTable(this) || canIndent(this, 1) || canIndent(this, -1)))
        event.preventDefault();
      this.leaveWithTab = true;
      return;
    }
    // Pressed on the way to Shift+Tab.
    if (key === "Shift") return;
    if (key === "Tab") {
      // Tab always gets out in the end: past the last cell, at the deepest level or after Escape.
      if (this.leaveWithTab) return;
      const by = shift ? -1 : 1;
      const cell = moveCell(this, by);
      if (cell) return handle(() => this.setSelection(cell));
      if (canIndent(this, by)) handle(() => this.commit(indent(this, by)));
      return;
    }
    this.leaveWithTab = false;
    if (shift) return;
    if (selectedImage(this)) {
      if (key === "Enter") return handle(() => this.commit(splitBlock(this)));
      if (key === "Backspace" || key === "Delete") return handle(() => this.commit(deleteSelection(this)));
    }
    if (/^Arrow/.test(key)) this.arrow(key, handle);
  };

  /** Steps the browser has no place for: onto an image, off it, and above a first table. */
  private arrow(key: string, handle: (action: () => void) => void) {
    const back = key === "ArrowLeft" || key === "ArrowUp", vertical = key === "ArrowUp" || key === "ArrowDown";
    const at = this.selection.focus, { blocks } = this.doc;
    const image = !!selectedImage(this);
    if (!image) {
      if (!isCollapsed(this.selection)) return;
      const edge = back ? point(at.block) : endOf(this.doc, at.block);
      const table = currentTable(this);
      if (vertical) {
        const rows = table?.rows.length ?? 1;
        if (at.row !== (back ? 0 : rows - 1) || !this.onEdgeLine(at, back)) return;
      } else if (comparePoints(at, edge)) return;
      if (blocks[at.block + (back ? -1 : 1)]?.type !== "image" && !(back && table && at.block === 0)) return;
    }
    const index = at.block + (back ? -1 : 1);
    if (index < 0) return handle(() => this.commit(insertLineAbove(this)));
    if (blocks[index])
      handle(() => this.setSelection(collapse(back ? endOf(this.doc, index) : point(index))));
  }

  /** Whether the caret is on the first or last drawn line of its text. */
  private onEdgeLine(at: Point, first: boolean) {
    const view = this.view!;
    const length = lengthOf(contentAt(this.doc, at) ?? []);
    const caret = view.caretRect(at);
    const edge = view.caretRect({ ...at, offset: first ? 0 : length });
    return !!caret && !!edge && Math.abs(caret.top - edge.top) < caret.height / 2;
  }

  /* Clipboard and files */

  private copy = (event: ClipboardEvent) => {
    if (!this.options.editable() || !event.clipboardData) return;
    this.readSelection();
    if (isCollapsed(this.selection)) return;
    const blocks = selectedBlocks(this);
    // The trailing line that a document always has is not part of a copied image or table.
    const last = blocks[blocks.length - 1];
    if (blocks.length > 1 && last.type === "paragraph" && !last.content.length) blocks.pop();
    event.preventDefault();
    event.clipboardData.setData("text/html", blocksToHtml(blocks));
    event.clipboardData.setData("text/plain", richTextToText({ blocks }));
    if (event.type === "cut") this.commit(deleteSelection(this));
  };

  private paste = (event: ClipboardEvent) => {
    event.preventDefault();
    if (!this.options.editable()) return;
    this.readSelection();
    this.insertData(event.clipboardData);
  };

  private insertData(data: DataTransfer | null) {
    if (!data) return;
    const html = data.getData("text/html"), text = data.getData("text/plain");
    const files = imageFiles(data);
    const embedded: { src: string; name: string }[] = [];
    const tooLarge: string[] = [];
    let dropped = false, found = 0;
    const { allowImages, uploadsImages, maxImageBytes } = this.options;
    const blocks = html
      ? htmlToBlocks(html, (src) => {
          if (!src || !allowImages) {
            dropped = true;
            return false;
          }
          if (!/^data:/i.test(src)) return true;
          const name = `image-${++found}.${dataType(src).slice(6)}`;
          if (dataSize(src) > maxImageBytes) {
            // An image that the document already had can be cut, copied and moved.
            if (this.has(src)) return true;
            tooLarge.push(name);
          } else if (uploadsImages) embedded.push({ src, name });
          else return true;
          return false;
        })
      : [];
    const hasText = blocks.some((block) => !isTextBlock(block) || block.content.length > 0);
    // Spreadsheets add a picture of the cells; the cells themselves are more useful.
    if (files.length && allowImages && !text.trim()) return this.options.onFiles(files);
    const selected = !isCollapsed(this.selection);
    const url = /^https?:\/\/\S+$/i.test(text.trim()) ? safeLink(text) : "";
    const [from, to] = ordered(this.selection);
    if (url && (!html || richTextToText({ blocks }).trim() === text.trim())) {
      if (selected && sameLeaf(from, to) && contentAt(this.doc, from))
        this.commit(formatSelection(this, (marks) => ({ ...marks, link: url })));
      else this.commit(insertBlocks(this, [{ type: "paragraph", content: [{ text: text.trim(), link: url }] }]));
      return;
    }
    if (hasText) this.commit(insertBlocks(this, blocks));
    else if (!embedded.length && text) this.commit(insertBlocks(this, textToBlocks(text)));
    if (embedded.length) this.options.onFiles(embedded.map(dataFile));
    if (dropped) this.options.onImagesDropped();
    tooLarge.forEach(this.options.onImageTooLarge);
  }

  /** Whether an image is in the document, or was before a change that can be undone. */
  private has(src: string) {
    return [this.doc, ...this.undoStack.map((step) => step.doc)].some((doc) =>
      doc.blocks.some((block) => block.type === "image" && block.src === src)
    );
  }

  private dragOver = (event: DragEvent) => {
    if (!this.options.editable()) return;
    event.preventDefault();
    if (event.dataTransfer) event.dataTransfer.dropEffect = "copy";
  };

  private drop = (event: DragEvent) => {
    // Without this a file dropped here would replace the page.
    event.preventDefault();
    if (!this.options.editable() || !this.view) return;
    const page = this.view.root.ownerDocument as Document & {
      caretPositionFromPoint?: (x: number, y: number) => { offsetNode: Node; offset: number } | null;
      caretRangeFromPoint?: (x: number, y: number) => Range | null;
    };
    const place = page.caretPositionFromPoint?.(event.clientX, event.clientY);
    const range = place ? null : page.caretRangeFromPoint?.(event.clientX, event.clientY);
    const at = place
      ? this.view.toPoint(this.doc, place.offsetNode, place.offset)
      : range && this.view.toPoint(this.doc, range.startContainer, range.startOffset);
    if (at) this.selection = collapse(at);
    const { dataTransfer } = event;
    const files = imageFiles(dataTransfer);
    if (files.length && this.options.allowImages) this.options.onFiles(files);
    else this.insertData(dataTransfer);
    this.focus();
  };
}
