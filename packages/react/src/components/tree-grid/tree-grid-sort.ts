type SortValue = string | number | null | undefined;

// The same order as DataGrid: numbers in a text count as numbers, and letter case makes no difference.
const collator = new Intl.Collator("ko", { numeric: true, sensitivity: "base" });
/** Missing, empty and incalculable values have no order, so they come last in both directions. */
const isBlank = (value: SortValue) => value == null || value === "" || Number.isNaN(value);

/** A sorted copy of the rows of one parent. Array.sort is stable, so equal values keep the order of the data. */
export function sortSiblings<T>(rows: readonly T[], valueOf: (row: T) => SortValue, direction: "asc" | "desc"): readonly T[] {
  return rows
    .map((row) => ({ row, value: valueOf(row) }))
    .sort(({ value: a }, { value: b }) => {
      if (isBlank(a) || isBlank(b)) return Number(isBlank(a)) - Number(isBlank(b));
      const order = typeof a === "number" && typeof b === "number" ? a - b : collator.compare(String(a), String(b));
      return direction === "asc" ? order : -order;
    })
    .map(({ row }) => row);
}
