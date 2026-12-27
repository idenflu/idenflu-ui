import * as React from "react";
import { useSearchText } from "../../shared/use-search-text";

/**
 * The search text of a Select: what the input holds, what the results follow while an input
 * method composes, and the changes reported to the app.
 */
export function useSelectQuery(onQueryChange?: (query: string) => void) {
  const [query, setQuery] = React.useState("");
  const searchText = useSearchText(query);
  // The search text last reported to onQueryChange, so each change is reported once.
  const reported = React.useRef("");
  const changeQuery = (next: string) => {
    setQuery(next);
    searchText.release();
    if (reported.current === next) return;
    reported.current = next;
    onQueryChange?.(next);
  };
  return { query, searchText, changeQuery };
}
