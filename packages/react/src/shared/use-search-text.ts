import * as React from "react";

/** A Korean letter that has not formed a syllable yet, such as ㄱ before 기. */
const looseLetter = /[\u3131-\u318e]$/;

/**
 * The text search results follow. While an input method composes a loose Korean
 * letter no label can match it yet, so results stay on the text before it instead
 * of disappearing between syllables. The letter counts once the composition ends.
 */
export function useSearchText(query: string) {
  const [held, setHeld] = React.useState<string | null>(null);
  const text = held ?? query;
  return {
    text,
    /** Reads an input event and returns the text the results follow from now on. */
    read(event: React.ChangeEvent<HTMLInputElement>) {
      const { isComposing, data } = event.nativeEvent as InputEvent;
      const hold = isComposing && looseLetter.test(data ?? "");
      setHeld(hold ? text : null);
      return hold ? text : event.target.value;
    },
    /** Follows the query again. Call when the composition ends or the query changes by itself. */
    release() {
      setHeld(null);
    },
  };
}
