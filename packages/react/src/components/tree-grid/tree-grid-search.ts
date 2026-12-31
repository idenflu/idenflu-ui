import { searchKey } from "../../shared/search-key";

/** Korean letters at the end of a text that have not formed a syllable, such as ㅂ in 개ㅂ on the way to 개발. */
const looseLetters = /[\u3131-\u318e]+$/;

interface Match {
  /** The row itself has the text. */
  own: boolean;
  /** A row somewhere below it has the text. */
  inner: boolean;
}

export interface TreeSearch {
  /** The text that was searched. Empty when there is nothing to search for. */
  needle: string;
  /** Rows that have the text and their ancestors. The rest does not show, except below a row that has it. */
  matches: Map<string, Match>;
  /** Rows that have the text themselves. */
  count: number;
}

/** Finds a text in the rows of every level that the app has so far. */
export function searchTree<T>(
  rows: readonly T[],
  query: string | undefined,
  getRowId: (row: T) => string,
  getChildRows: (row: T) => readonly T[] | null | undefined,
  textsOf: (row: T) => readonly (string | number | null | undefined)[]
): TreeSearch {
  const search = (needle: string): TreeSearch => {
    const matches: TreeSearch["matches"] = new Map();
    let count = 0;
    const visit = (row: T): boolean => {
      const own = textsOf(row).some((text) => text != null && searchKey(String(text)).includes(needle));
      let inner = false;
      for (const child of getChildRows(row) ?? []) inner = visit(child) || inner;
      if (own) count++;
      if (own || inner) matches.set(getRowId(row), { own, inner });
      return own || inner;
    };
    if (needle) rows.forEach(visit);
    return { needle, matches, count };
  };
  const key = searchKey(query ?? ""), found = search(key);
  // While a syllable is composed the results stay those of the text before it.
  return key && !found.count && looseLetters.test(key) ? search(key.replace(looseLetters, "")) : found;
}
