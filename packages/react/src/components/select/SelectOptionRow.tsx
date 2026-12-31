import * as React from "react";
import { inertProps } from "../../shared/inert";
import { Checkbox } from "../selection";
import { CheckIcon, PlusIcon } from "../../icons";
import type { SelectOption, SelectOptionState } from "./Select";

interface SelectOptionRowProps {
  id: string;
  option: SelectOption;
  selected: boolean;
  active: boolean;
  checkbox: boolean;
  /** Adds the typed text as a value instead of choosing a listed one. */
  isNew: boolean;
  className: string;
  /** Place in the results and their number, when some are not in the document. -1 while the number is unknown. */
  position?: number;
  total?: number;
  renderOption?: (option: SelectOption, state: SelectOptionState) => React.ReactNode;
  /** Stable handlers, so moving through a long list renders only the rows that change. */
  onActivate: (value: string) => void;
  onSelect: (value: string) => void;
}

/** One option of an open list. */
export const SelectOptionRow = React.memo(function SelectOptionRow({
  id,
  option,
  selected,
  active,
  checkbox,
  isNew,
  className,
  position,
  total,
  renderOption,
  onActivate,
  onSelect,
}: SelectOptionRowProps) {
  const content = renderOption?.(option, {
    selected,
    active,
    disabled: Boolean(option.disabled),
  });
  return (
    <li
      id={id}
      className={className}
      data-active={active ? true : undefined}
      role="option"
      aria-selected={selected}
      aria-posinset={position}
      aria-setsize={total}
      aria-disabled={option.disabled || undefined}
      onMouseMove={() => {
        if (!option.disabled) onActivate(option.value);
      }}
      onClick={() => onSelect(option.value)}
    >
      {isNew ? (
        <PlusIcon className="idsSelect-optionNew" />
      ) : checkbox ? (
        // Detach the visual checkbox from the enclosing form so a native reset leaves it in sync with aria-selected.
        // inert keeps the native input, which forced colors draw, out of focus and the option's content.
        <Checkbox
          size="sm"
          label={null}
          checked={selected}
          disabled={option.disabled}
          readOnly
          tabIndex={-1}
          aria-hidden="true"
          {...inertProps}
          form=""
          data-ids-mark-only="true"
          className="idsSelect-optionCheckbox"
        />
      ) : (
        <CheckIcon className="idsSelect-optionCheck" />
      )}
      {content != null ? (
        <span className="idsSelect-optionContent idsSelect-customOption">
          {content}
        </span>
      ) : (
        <span className="idsSelect-optionContent">
          {option.icon && (
            <span className="idsSelect-optionIcon" aria-hidden="true">
              {option.icon}
            </span>
          )}
          <span className="idsSelect-optionCopy">
            <span className="idsSelect-optionLabel">{option.label}</span>
            {option.description && (
              <span className="idsSelect-optionDescription">
                {option.description}
              </span>
            )}
          </span>
        </span>
      )}
    </li>
  );
});
