import * as React from "react";
import { pad, stepValues, type TimeUnit } from "./time-utils";
import { useLocale } from "../locale/LocaleProvider";

type TimeColumnsProps = {
  showSeconds: boolean;
  minuteStep: number;
  secondStep: number;
  /** Values that can be chosen in each column, in order. */
  enabled: Readonly<Record<TimeUnit, readonly number[]>>;
  /** Selected value of each column. A missing value selects nothing. */
  selected: Readonly<Partial<Record<TimeUnit, number>>>;
  onSelect: (unit: TimeUnit, value: number) => void;
  /** Gives each column label the id `${labelId}-${unit}-label`. */
  labelId?: string;
};

const listKeys = ["ArrowUp", "ArrowDown", "Home", "End", "PageUp", "PageDown"];

/** Hour, minute and optional second listboxes of the time pickers. */
export function TimeColumns({
  showSeconds,
  minuteStep,
  secondStep,
  enabled,
  selected,
  onSelect,
  labelId,
}: TimeColumnsProps) {
  const text = useLocale().messages.timePicker;
  const units: readonly TimeUnit[] = showSeconds
    ? ["hour", "minute", "second"]
    : ["hour", "minute"];
  // Arrow and page keys move through the enabled values of one column.
  const keyDown = (
    event: React.KeyboardEvent<HTMLButtonElement>,
    unit: TimeUnit,
    value: number
  ) => {
    const choices = enabled[unit],
      last = choices.length - 1;
    if (!listKeys.includes(event.key) || !choices.length) return;
    event.preventDefault();
    const index = Math.max(0, choices.indexOf(value));
    const offset =
      event.key === "ArrowUp"
        ? -1
        : event.key === "ArrowDown"
        ? 1
        : event.key === "PageUp"
        ? -5
        : 5;
    const next =
      choices[
        event.key === "Home"
          ? 0
          : event.key === "End"
          ? last
          : Math.max(0, Math.min(last, index + offset))
      ];
    onSelect(unit, next);
    event.currentTarget.parentElement
      ?.querySelector<HTMLButtonElement>(`[data-time-value="${next}"]`)
      ?.focus();
  };
  return (
    <div
      className="idsTimePicker-panel"
      data-show-seconds={showSeconds || undefined}
    >
      {units.map((unit) => {
        const label = text[unit],
          allowed = enabled[unit],
          current = selected[unit];
        const choices =
          unit === "hour"
            ? Array.from({ length: 24 }, (_, hour) => hour)
            : stepValues(unit === "minute" ? minuteStep : secondStep);
        const focusValue =
          current !== undefined && allowed.includes(current)
            ? current
            : allowed[0];
        return (
          <div className="idsTimePicker-column" key={unit}>
            <span
              className="idsTimePicker-columnLabel"
              id={labelId ? `${labelId}-${unit}-label` : undefined}
            >
              {label}
            </span>
            <div
              className="idsTimePicker-list"
              role="listbox"
              aria-label={label}
            >
              {choices.map((number) => (
                <button
                  type="button"
                  role="option"
                  className="idsTimePicker-option"
                  key={number}
                  data-time-value={number}
                  aria-selected={number === current}
                  disabled={!allowed.includes(number)}
                  tabIndex={number === focusValue ? 0 : -1}
                  onClick={() => onSelect(unit, number)}
                  onKeyDown={(event) => keyDown(event, unit, number)}
                >
                  {pad(number)}
                </button>
              ))}
            </div>
          </div>
        );
      })}
    </div>
  );
}
