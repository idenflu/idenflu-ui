import * as React from "react";

interface Edit {
  text: string;
  caret: number;
}

/** One amount, even with its commas in the places an edit left them. */
export const groupedAmount = /^[+-]?,?\d+(?:,\d+)*,?(?:\.\d*)?$/;

const withoutCommas = (text: string) => text.replace(/,/g, "");

/** Puts a comma back every three digits and keeps the rest as typed, such as 1.50 or a lone minus. */
function regroup(text: string) {
  const [, sign, integer, fraction = ""] =
    /^([+-]?)([\d,]*)(\.\d*)?$/.exec(text) ?? [];
  if (integer == null) return text;
  return `${sign}${withoutCommas(integer).replace(/\B(?=(\d{3})+(?!\d))/g, ",")}${fraction}`;
}

function show(input: HTMLInputElement, { text, caret }: Edit) {
  input.value = text;
  input.setSelectionRange(caret, caret);
}

/**
 * Moves the commas of an amount while it is edited and keeps the caret at its digit.
 *
 * Writing the text drops the browser's history: undo would leave the amount as it is and put
 * the caret in front of it, where the next digit makes a different amount. So the edits are
 * kept here as well.
 */
export function useGroupedEdit(draft: string, setDraft: (text: string) => void) {
  // The selection before the key being handled. A phone may not report the key.
  const selection = React.useRef<readonly [number, number] | null>(null);
  const history = React.useRef({ text: draft, past: [] as Edit[], future: [] as Edit[] });
  const edits = () => {
    // A step or a value from the app is not an edit to go back over.
    if (history.current.text !== draft)
      history.current = { text: draft, past: [], future: [] };
    return history.current;
  };

  /** Shows an edited text with its commas in place and returns it. */
  const readEdit = (input: HTMLInputElement, inputType = "") => {
    const [start, end] = selection.current ?? [];
    selection.current = null;
    let text = input.value;
    let caret = input.selectionStart ?? text.length;
    const deleted = inputType.startsWith("delete");
    if (deleted && start === end && withoutCommas(text) === withoutCommas(draft)) {
      // Only a comma went, and it would come straight back. The digit beyond it goes instead.
      const index = inputType.endsWith("Forward") ? caret : caret - 1;
      if (index >= 0) {
        text = text.slice(0, index) + text.slice(index + 1);
        caret = index;
      }
    }
    // Pasted text whose commas do not separate one amount stays, so confirming it reports them.
    if (deleted || inputType === "insertText" || groupedAmount.test(text)) {
      const count = withoutCommas(text.slice(0, caret)).length;
      text = regroup(text);
      caret = 0;
      for (let seen = 0; seen < count; caret += 1)
        if (text[caret] !== ",") seen += 1;
    }
    if (text !== input.value) show(input, { text, caret });
    if (text !== draft) {
      const { past } = edits();
      past.push({ text: draft, caret: end ?? draft.length });
      history.current = { text, past, future: [] };
    }
    return text;
  };

  /** Notes the selection before an edit, and handles undo and redo. */
  const readKey = (event: React.KeyboardEvent<HTMLInputElement>) => {
    const input = event.currentTarget;
    const { selectionStart, selectionEnd } = input;
    selection.current = [selectionStart ?? 0, selectionEnd ?? 0];
    const key = event.key.toLowerCase();
    const redo = event.shiftKey ? key === "z" : event.ctrlKey && key === "y";
    if (
      !(event.metaKey || event.ctrlKey) ||
      event.altKey ||
      input.readOnly ||
      !(redo || (key === "z" && !event.shiftKey))
    )
      return;
    event.preventDefault();
    const { past, future } = edits();
    const edit = (redo ? future : past).pop();
    if (!edit) return;
    (redo ? past : future).push({ text: draft, caret: selectionEnd ?? draft.length });
    history.current.text = edit.text;
    show(input, edit);
    setDraft(edit.text);
  };

  return { readEdit, readKey };
}
