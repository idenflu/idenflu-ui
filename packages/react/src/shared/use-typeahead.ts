import * as React from "react";
import { searchKey } from "./search-key";

/** Marks a key of a Korean letter, so ㅎ stays apart from the g on the same key. */
const korean = "\u0000";

/**
 * Spells text as the keys that type it. Browsers report the letters of a Korean layout one
 * key at a time outside a text field, so 한 has to match ㅎ, ㅏ, ㄴ. The tables are built
 * here, not at module level, so apps without a list leave them out of their bundle.
 */
function keySpeller() {
  // From ㄱ to ㅣ in Unicode order. The parts of a syllable follow the same order.
  const letters =
    "r R rt s sw sg e E f fr fa fq ft fx fv fg a q Q qt t T d w W c z x v g k o i O j p u P h hk ho hl y n nj np nl b m ml l".split(
      " "
    );
  const consonants = letters.slice(0, 30);
  const vowels = letters.slice(30);
  const initials = consonants.filter((keys) => keys.length === 1);
  const finals = ["", ...consonants.filter((keys) => !/[EQW]/.test(keys))];
  return (text: string) =>
    searchKey(text).replace(/[ㄱ-ㅣ가-힣]/g, (char) => {
      const code = char.charCodeAt(0),
        syllable = code - 0xac00;
      const keys =
        syllable < 0
          ? letters[code - 0x3131]
          : initials[Math.floor(syllable / 588)] +
            vowels[Math.floor((syllable % 588) / 28)] +
            finals[syllable % 28];
      return keys.replace(/./g, `${korean}$&`);
    });
}
/** The same keys whatever layout is on: Windows reports g for ㅎ outside a text field. */
const anyLayout = (keys: string) =>
  keys.split(korean).join("").toLowerCase();

/**
 * Moving to an item by typing the start of its name. Text typed within half a second is one
 * word, and repeating one letter cycles through the items that start with it.
 */
export function useTypeahead() {
  const typed = React.useRef({ text: "", time: 0 });
  return {
    /** Whether the key types a letter. Space keeps its own action in lists and menus. */
    accepts: (event: React.KeyboardEvent) =>
      event.key.length === 1 &&
      event.key !== " " &&
      !event.ctrlKey &&
      !event.metaKey &&
      !event.altKey &&
      !event.nativeEvent.isComposing,
    /** The index of the name the typed text moves to, or -1. Pass -1 when no item is current. */
    find(event: React.KeyboardEvent, names: readonly string[], current: number) {
      const previous = typed.current;
      const text =
        event.timeStamp - previous.time < 500
          ? previous.text + event.key
          : event.key;
      typed.current = { text, time: event.timeStamp };
      const lower = text.toLocaleLowerCase();
      const repeated = [...lower].every((char) => char === lower[0]);
      const strokes = keySpeller();
      const query = strokes(repeated ? lower[0] : lower);
      // A longer query keeps the current item while it still matches.
      const start = current < 0 ? 0 : current + (repeated ? 1 : 0);
      const order = names.map((_, offset) => (start + offset) % names.length);
      const keys = names.map(strokes);
      return (
        order.find((index) => keys[index].startsWith(query)) ??
        order.find((index) => anyLayout(keys[index]).startsWith(anyLayout(query))) ??
        -1
      );
    },
    /** Starts a new word, as when a list opens again. */
    reset() {
      typed.current = { text: "", time: 0 };
    },
  };
}
