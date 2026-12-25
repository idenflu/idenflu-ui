import * as React from "react";
import { useClientLayoutEffect } from "../../shared/use-client-layout-effect";
import {
  resolveSelection,
  updateSelectionMemory,
  type SelectSearchStatus,
} from "./select-model";
import type { SelectOption } from "./Select";

/**
 * The options shown as selected. A server search remembers them, so labels and availability
 * survive results that no longer contain the selection.
 */
export function useSelectedOptions(
  server: boolean,
  custom: boolean,
  selected: ReadonlySet<string>,
  options: readonly SelectOption[],
  knownOptions: readonly SelectOption[] | undefined,
  status: SelectSearchStatus
) {
  const memory = React.useRef(new Map<string, SelectOption>());
  // The disabled flag of each saved option as last applied.
  const savedDisabled = React.useRef(new Set<string>());
  const resolved = resolveSelection(
    server,
    custom,
    selected,
    options,
    knownOptions,
    status,
    memory.current,
    savedDisabled.current
  );
  useClientLayoutEffect(() => {
    if (!server) {
      memory.current.clear();
      savedDisabled.current.clear();
      return;
    }
    updateSelectionMemory(memory.current, savedDisabled.current, selected, resolved);
  });
  /** Records options the user chooses, before the next results replace them. */
  const remember = (items: readonly SelectOption[]) => {
    if (server) for (const item of items) memory.current.set(item.value, item);
  };
  return { ...resolved, remember };
}
