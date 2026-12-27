import * as React from "react";
import {
  ArrowDownIcon,
  ArrowLeftIcon,
  ArrowRightIcon,
  ArrowUpIcon,
  ChevronsLeftIcon,
  ChevronsRightIcon,
  UndoIcon,
} from "../../icons";
import { cva } from "class-variance-authority";
import { ControlSizeContext, useControlSize } from "../../shared/control-size";
import { hasFieldError } from "../../shared/field-error";
import {
  dataAttributes,
  focusWithin,
  type FocusWithinProps,
} from "../../shared/forwarded-props";
import { RequiredMark } from "../../shared/RequiredMark";
import { searchKey } from "../../shared/search-key";
import type { Size } from "../../shared/types";
import { useClientLayoutEffect } from "../../shared/use-client-layout-effect";
import { useFormReset } from "../../shared/use-form-reset";
import { useValue } from "../../shared/use-value";
import { Button } from "../button/Button";
import { IconButton } from "../icon-button/IconButton";
import { useLocale } from "../locale/LocaleProvider";
import { useGroupMessages } from "../locale/locale-context";
import { enMessages, koMessages } from "../locale/transfer-list-messages";
import { NativeSelect } from "../select/NativeSelect";
import {
  activeIndexOf,
  TransferPanel,
  useListSearch,
  type ActiveItem,
  type TransferSide,
} from "./TransferPanel";
import {
  movedValues,
  sameOrder,
  shiftOrder,
  undoIndex,
  type TransferChange,
} from "./transfer-order";

/** TransferList의 항목입니다. value는 전체 항목에서 고유하고 안정적이어야 합니다. */
export interface TransferListItem {
  /** 선택과 폼 제출에 사용하는 값입니다. 비어 있지 않은 문자열을 사용합니다. */
  value: string;
  /** 항목에 표시하는 이름이며 검색 대상입니다. */
  label: string;
  /**
   * 이름 아래에 표시하는 설명입니다. 검색 대상에 포함합니다.
   * @defaultValue undefined
   */
  description?: string;
  /**
   * 현재 목록에 고정합니다. 체크하거나 다른 목록으로 옮길 수 없지만, 선택한 목록에 있으면
   * 값과 폼 제출에 포함합니다.
   * @defaultValue false
   */
  disabled?: boolean;
}

/** TransferList 내부 요소에 기본 클래스 뒤로 추가하는 클래스입니다. */
export interface TransferListClassNames {
  /** label을 표시하는 legend입니다. */
  label?: string;
  /** 항목이 스크롤되는 두 목록입니다. */
  list?: string;
  /** 두 목록의 각 항목입니다. */
  item?: string;
  /** 목록 아래의 도움말입니다. */
  helperText?: string;
  /** 목록 아래의 오류 문구입니다. */
  error?: string;
}

export interface TransferListProps extends FocusWithinProps {
  /** 고를 수 있는 모든 항목입니다. 선택한 항목도 포함합니다. */
  items: readonly TransferListItem[];
  /** 두 목록을 묶는 제목입니다. legend로 표시하며 묶음의 접근 가능한 이름이 됩니다. */
  label: React.ReactNode;
  /**
   * 제목을 화면에서 숨기고 묶음의 접근 가능한 이름으로 유지합니다.
   * @defaultValue false
   */
  hideLabel?: boolean;
  /**
   * 선택한 항목의 value 목록이며 배열 순서대로 표시합니다. 지정하면 앱이 onValueChange로
   * 받은 값을 반영합니다. items에 없는 value는 표시하거나 제출하지 않지만 배열에는 남깁니다.
   * @defaultValue undefined
   */
  value?: readonly string[];
  /**
   * 비제어형의 처음 선택 목록입니다. 폼을 초기화하면 이 값으로 돌아갑니다.
   * @defaultValue []
   */
  defaultValue?: readonly string[];
  /**
   * 추가, 제거, 순서 변경이나 되돌리기로 바뀐 전체 value 목록을 순서대로 전달합니다.
   * @defaultValue undefined
   */
  onValueChange?: (value: string[]) => void;
  /**
   * 고를 항목이 있는 목록의 이름입니다.
   * @defaultValue 현재 언어의 transferList.source 문구
   */
  sourceLabel?: string;
  /**
   * 선택한 항목이 있는 목록의 이름입니다.
   * @defaultValue 현재 언어의 transferList.target 문구
   */
  targetLabel?: string;
  /**
   * 두 목록에 검색 입력을 표시합니다.
   * @defaultValue true
   */
  searchable?: boolean;
  /**
   * 선택한 항목의 순서를 버튼과 Alt+↑·↓로 바꿀 수 있게 합니다. 순서에 뜻이 없으면
   * false를 지정합니다.
   * @defaultValue true
   */
  reorderable?: boolean;
  /**
   * fieldset의 id이며 내부 요소를 연결하는 기준입니다.
   * @defaultValue 자동 생성
   */
  id?: string;
  /**
   * 폼 제출 이름입니다. 선택한 항목마다 같은 이름으로, 표시한 순서대로 제출합니다.
   * @defaultValue undefined
   */
  name?: string;
  /**
   * 값을 바꾸는 조작과 검색을 막고 폼 제출에서 제외합니다. 목록은 스크롤해 볼 수 있습니다.
   * @defaultValue false
   */
  disabled?: boolean;
  /**
   * 값을 바꾸는 조작을 숨깁니다. 두 목록을 탐색하고 검색할 수 있으며 값은 제출합니다.
   * @defaultValue false
   */
  readOnly?: boolean;
  /**
   * 선택한 항목이 없으면 폼 제출을 막고 제목 옆에 필수 표시를 추가합니다.
   * @defaultValue false
   */
  required?: boolean;
  /**
   * 필수 제목 옆에 표시할 내용입니다. LocaleProvider의 requiredMark보다 우선하며 false나
   * null은 표시를 숨깁니다. 필수 검증에는 영향을 주지 않습니다.
   * @defaultValue LocaleProvider의 requiredMark, 없으면 현재 언어의 필수 문구
   */
  requiredMark?: React.ReactNode;
  /**
   * 검색 입력, 버튼과 항목의 높이입니다.
   * @defaultValue 상위 컨트롤 크기, 없으면 'md'
   */
  size?: Size;
  /**
   * 목록 아래에 표시하고 설명으로 연결하는 도움말입니다.
   * @defaultValue undefined
   */
  helperText?: React.ReactNode;
  /**
   * 목록 아래에 표시하는 외부 오류입니다. 필수 오류보다 우선하며 폼 제출은 막지 않습니다.
   * undefined, null, 불리언 값과 빈 문자열은 오류가 없는 것으로 봅니다.
   * @defaultValue undefined
   */
  error?: React.ReactNode;
  /**
   * 제목, 목록, 문구를 감싼 fieldset에 클래스를 추가합니다.
   * @defaultValue undefined
   */
  className?: string;
  /**
   * 내부 요소에 클래스를 추가합니다. label, list, item, helperText, error 키를 사용합니다.
   * @defaultValue undefined
   */
  classNames?: TransferListClassNames;
  /**
   * 묶음의 설명으로 함께 연결할 외부 요소 ID입니다.
   * @defaultValue undefined
   */
  "aria-describedby"?: string;
  /**
   * error 없이 오류 상태로 표시합니다. 오류 문구가 있으면 true입니다.
   * @defaultValue undefined
   */
  "aria-invalid"?: React.AriaAttributes["aria-invalid"];
}

const rootClasses = cva("idsTransferList-root", {
  variants: { hideLabel: { true: "idsField-labelHidden", false: null } },
});

const noValues: readonly string[] = [];
const historyLimit = 50;
const firstItem: ActiveItem = { value: null, index: 0 };
const noChecks: Record<TransferSide, ReadonlySet<string>> = {
  source: new Set(),
  target: new Set(),
};

/** Items the search leaves. Labels and descriptions compare without case and spaces. */
const matching = (items: readonly TransferListItem[], needle: string) =>
  needle
    ? items.filter(
        ({ label, description }) =>
          searchKey(label).includes(needle) ||
          (!!description && searchKey(description).includes(needle))
      )
    : items;

/**
 * 많은 항목에서 여러 개를 골라 다른 목록으로 옮기고 순서를 정합니다. 체크는 옮길 항목을
 * 고르는 임시 상태이며, 값은 선택한 목록의 value 배열입니다.
 * @example
 * ```tsx
 * <TransferList label="표시할 열" items={columns} value={value} onValueChange={setValue} />
 * ```
 */
export const TransferList = React.forwardRef<
  HTMLFieldSetElement,
  TransferListProps
>(function TransferList(
  {
    items,
    label,
    hideLabel = false,
    value: valueProp,
    defaultValue = noValues,
    onValueChange,
    sourceLabel,
    targetLabel,
    searchable = true,
    reorderable = true,
    id: idProp,
    name,
    disabled = false,
    readOnly = false,
    required = false,
    requiredMark,
    size: sizeProp,
    helperText,
    error,
    className,
    classNames,
    "aria-describedby": describedBy,
    "aria-invalid": ariaInvalid,
    onFocus,
    onBlur,
    ...rest
  },
  ref
) {
  const size = useControlSize(sizeProp);
  const text = useGroupMessages("transferList", koMessages, enMessages);
  const { field: fieldText } = useLocale().messages;
  const generatedId = React.useId();
  const id = idProp ?? generatedId;
  const root = React.useRef<HTMLFieldSetElement>(null);
  const lists = {
    source: React.useRef<HTMLDivElement>(null),
    target: React.useRef<HTMLDivElement>(null),
  };
  React.useImperativeHandle(ref, () => root.current!, []);

  const [rawValue, setValue, resetValue] = useValue<readonly string[]>(
    valueProp,
    defaultValue,
    onValueChange && ((next) => onValueChange([...next]))
  );
  // Values without an item stay in the array, so data that loads late is not lost.
  const value = React.useMemo(() => [...new Set(rawValue)], [rawValue]);
  const byValue = React.useMemo(
    () => new Map(items.map((item) => [item.value, item])),
    [items]
  );
  const sides = React.useMemo(() => {
    const chosen = new Set(value);
    return {
      source: items.filter((item) => !chosen.has(item.value)),
      target: value.flatMap((entry) => byValue.get(entry) ?? []),
    };
  }, [items, byValue, value]);

  const [checkedState, setChecked] = React.useState(noChecks);
  const [active, setActive] = React.useState({
    source: firstItem,
    target: firstItem,
  });
  const [history, setHistory] = React.useState<readonly TransferChange[]>([]);
  const [attempted, setAttempted] = React.useState(false);
  const [notice, setNotice] = React.useState({ id: 0, text: "" });
  // Checks and the current item belong to one side. An item that left it, for any
  // reason, or was disabled drops its check instead of getting it back later.
  const keep = (side: TransferSide) => {
    const current = checkedState[side];
    if (!current.size) return current;
    const kept = sides[side].filter(
      (item) => !item.disabled && current.has(item.value)
    );
    return kept.length === current.size
      ? current
      : new Set(kept.map((item) => item.value));
  };
  const checked = { source: keep("source"), target: keep("target") };
  if (
    checked.source !== checkedState.source ||
    checked.target !== checkedState.target
  )
    setChecked(checked);

  const restart = (side: TransferSide) => {
    setActive((current) => ({ ...current, [side]: firstItem }));
    const list = lists[side].current;
    if (list) list.scrollTop = 0;
  };
  const searches = {
    source: useListSearch(() => restart("source")),
    target: useListSearch(() => restart("target")),
  };
  const sourceNeedle = searchable ? searches.source.needle : "";
  const targetNeedle = searchable ? searches.target.needle : "";
  const shown = {
    source: React.useMemo(
      () => matching(sides.source, sourceNeedle),
      [sides.source, sourceNeedle]
    ),
    target: React.useMemo(
      () => matching(sides.target, targetNeedle),
      [sides.target, targetNeedle]
    ),
  };
  const titles = {
    source: sourceLabel ?? text.source,
    target: targetLabel ?? text.target,
  };

  const announce = (message: string) =>
    setNotice((current) => ({ id: current.id + 1, text: message }));
  // What to say and where focus goes once the value in effect is the requested one.
  const request = React.useRef<{ next: readonly string[]; text: string } | null>(
    null
  );
  const pressed = React.useRef<{
    button: HTMLButtonElement;
    side: TransferSide;
  } | null>(null);
  useClientLayoutEffect(() => {
    if (request.current && sameOrder(request.current.next, value)) {
      announce(request.current.text);
      request.current = null;
    }
    const press = pressed.current;
    if (!press) return;
    const { button, side } = press;
    const { activeElement, body } = button.ownerDocument;
    if (activeElement && activeElement !== button && activeElement !== body)
      pressed.current = null;
    else if (button.disabled) {
      // The button has nothing left to do and would drop focus to the document.
      pressed.current = null;
      lists[side].current?.focus({ preventScroll: true });
    }
  });
  React.useEffect(() => {
    if (sourceNeedle) announce(text.found(titles.source, shown.source.length));
  }, [sourceNeedle]);
  React.useEffect(() => {
    if (targetNeedle) announce(text.found(titles.target, shown.target.length));
  }, [targetNeedle]);

  const totalOf = (next: readonly string[]) =>
    next.filter((entry) => byValue.has(entry)).length;
  const undoAt = undoIndex(history, value);
  const commit = (next: readonly string[], message: string) => {
    request.current = { next, text: message };
    setHistory([
      ...history.slice(0, undoAt + 1),
      { before: value, after: next },
    ].slice(-historyLimit));
    setValue(next);
  };

  /** Checked items of a side in display order, or the current one from the keyboard. */
  const chosen = (side: TransferSide, current?: TransferListItem) =>
    checked[side].size
      ? sides[side].filter((item) => checked[side].has(item.value))
      : current && !current.disabled
      ? [current]
      : [];
  const transfer = (side: TransferSide, moved: readonly TransferListItem[]) => {
    if (!moved.length) return;
    const values = new Set(moved.map((item) => item.value));
    // Arrow keys go on from the item that takes the place of the current one.
    const index = activeIndexOf(shown[side], active[side]);
    const before = shown[side]
      .slice(0, index)
      .filter((item) => values.has(item.value)).length;
    setActive({
      ...active,
      [side]: { value: shown[side][index]?.value ?? null, index: index - before },
    });
    const next =
      side === "source"
        ? [...value, ...values]
        : value.filter((entry) => !values.has(entry));
    commit(
      next,
      (side === "source" ? text.added : text.removed)(
        values.size,
        totalOf(next)
      )
    );
  };
  const reordered = (moved: readonly TransferListItem[], step: -1 | 1) => {
    const order = sides.target.map((item) => item.value);
    const next = shiftOrder(
      order,
      new Set(moved.map((item) => item.value)),
      step
    );
    return next === order ? null : next;
  };
  const reorder = (moved: readonly TransferListItem[], step: -1 | 1) => {
    const order = reordered(moved, step);
    if (!order) return;
    let slot = 0;
    commit(
      value.map((entry) => (byValue.has(entry) ? order[slot++] : entry)),
      text.reordered(
        moved.length,
        Math.min(...moved.map((item) => order.indexOf(item.value))) + 1,
        order.length
      )
    );
  };
  // Undo restores the previous value and order. An item that was disabled or removed
  // since then cannot be moved, by undo either.
  const last = history[undoAt];
  const canUndo =
    !!last &&
    movedValues(last).every((entry) => {
      const item = byValue.get(entry);
      return item && !item.disabled;
    });
  const undo = () => {
    if (!canUndo) return;
    request.current = {
      next: last.before,
      text: text.undone(totalOf(last.before)),
    };
    setHistory(history.slice(0, undoAt));
    setValue(last.before);
  };

  useFormReset(root, () => {
    resetValue();
    setHistory([]);
    setChecked(noChecks);
    setActive({ source: firstItem, target: firstItem });
    searches.source.clear();
    searches.target.clear();
    setAttempted(false);
    request.current = null;
  });

  const requiredInvalid =
    attempted && required && !readOnly && sides.target.length === 0;
  const message = hasFieldError(error)
    ? error
    : requiredInvalid
    ? text.required
    : null;
  const invalid = message != null;
  const labelId = `${id}-label`;
  const requiredId = `${id}-required`;
  const helperId = `${id}-help`;
  const errorId = `${id}-error`;
  const described =
    [
      describedBy,
      required && requiredId,
      helperText != null && helperId,
      invalid && errorId,
    ]
      .filter(Boolean)
      .join(" ") || undefined;

  const canReorder = reorderable && !readOnly && !targetNeedle;
  const orderButton = (step: -1 | 1) => (
    <IconButton
      label={step < 0 ? text.moveUp : text.moveDown}
      tooltip
      disabled={
        disabled || !canReorder || !reordered(chosen("target"), step)
      }
      onClick={(event) => {
        pressed.current = { button: event.currentTarget, side: "target" };
        reorder(chosen("target"), step);
      }}
    >
      {step < 0 ? <ArrowUpIcon /> : <ArrowDownIcon />}
    </IconButton>
  );
  const moveButton = (
    side: TransferSide,
    moved: readonly TransferListItem[],
    visible: string,
    accessible: string,
    icon: React.ReactNode
  ) => (
    <Button
      className="idsTransferList-move"
      fullWidth
      variant="outline"
      color="secondary"
      aria-label={accessible}
      disabled={disabled || !moved.length}
      onClick={(event) => {
        pressed.current = { button: event.currentTarget, side };
        transfer(side, moved);
      }}
    >
      <span className="idsTransferList-direction" aria-hidden="true">
        {icon}
      </span>
      {visible}
    </Button>
  );
  const everyShown = {
    source: shown.source.filter((item) => !item.disabled),
    target: shown.target.filter((item) => !item.disabled),
  };
  const panel = (side: TransferSide) => ({
    id,
    side,
    title: titles[side],
    items: sides[side],
    shown: shown[side],
    checked: checked[side],
    active: active[side],
    search: searches[side],
    searchable,
    disabled,
    readOnly,
    classNames,
    listRef: lists[side],
    onActiveChange: (next: ActiveItem) =>
      setActive((current) => ({ ...current, [side]: next })),
    onCheckedChange: (next: ReadonlySet<string>) =>
      setChecked((current) => ({ ...current, [side]: next })),
    onMove: (current: TransferListItem | undefined) =>
      transfer(side, chosen(side, current)),
  });

  return (
    <ControlSizeContext.Provider value={size}>
      <fieldset
        {...dataAttributes(rest)}
        ref={root}
        id={idProp}
        className={rootClasses({ hideLabel, className })}
        data-readonly={readOnly || undefined}
        aria-labelledby={labelId}
        aria-describedby={described}
        aria-invalid={invalid ? true : ariaInvalid}
        // Each control is disabled on its own, because a disabled list still scrolls by keyboard.
        aria-disabled={disabled || undefined}
        {...focusWithin({ onFocus, onBlur })}
      >
        <legend
          id={labelId}
          className={`idsField-label${
            classNames?.label ? ` ${classNames.label}` : ""
          }`}
        >
          {label}
          {required && !hideLabel && <RequiredMark mark={requiredMark} />}
        </legend>
        {required && (
          <span id={requiredId} hidden>
            {fieldText.required}
          </span>
        )}
        <NativeSelect
          name={name}
          multiple
          required={required && !readOnly}
          disabled={disabled}
          value={sides.target.map((item) => item.value)}
          controlRef={lists.source}
          onInvalid={() => setAttempted(true)}
        >
          {sides.target.map((item) => (
            <option key={item.value} value={item.value}>
              {item.label}
            </option>
          ))}
        </NativeSelect>
        <div className="idsTransferList-body">
          <div className="idsControl idsTransferList-panels" data-size={size}>
            <TransferPanel
              {...panel("source")}
              describedBy={invalid ? errorId : undefined}
            />
            {!readOnly && (
              <div
                className="idsTransferList-actions"
                role="group"
                aria-label={text.actions}
              >
                {moveButton(
                  "source",
                  chosen("source"),
                  text.add,
                  text.addChecked(checked.source.size),
                  <ArrowRightIcon />
                )}
                {moveButton(
                  "source",
                  everyShown.source,
                  text.addAll,
                  text.addEvery(everyShown.source.length, !!sourceNeedle),
                  <ChevronsRightIcon />
                )}
                {moveButton(
                  "target",
                  chosen("target"),
                  text.remove,
                  text.removeChecked(checked.target.size),
                  <ArrowLeftIcon />
                )}
                {moveButton(
                  "target",
                  everyShown.target,
                  text.removeAll,
                  text.removeEvery(everyShown.target.length, !!targetNeedle),
                  <ChevronsLeftIcon />
                )}
                <Button
                  className="idsTransferList-move idsTransferList-undo"
                  fullWidth
                  variant="ghost"
                  color="secondary"
                  disabled={disabled || !canUndo}
                  onClick={(event) => {
                    pressed.current = {
                      button: event.currentTarget,
                      side: "target",
                    };
                    undo();
                  }}
                >
                  <UndoIcon />
                  {text.undo}
                </Button>
              </div>
            )}
            <TransferPanel
              {...panel("target")}
              note={
                reorderable && !readOnly && targetNeedle
                  ? text.reorderFiltered
                  : undefined
              }
              onReorder={
                canReorder
                  ? (current, step) => reorder(chosen("target", current), step)
                  : undefined
              }
              tools={
                reorderable &&
                !readOnly && (
                  <div className="idsTransferList-tools">
                    {orderButton(-1)}
                    {orderButton(1)}
                  </div>
                )
              }
            />
          </div>
        </div>
        <span className="idsTransferList-status" role="status">
          {notice.text && <span key={notice.id}>{notice.text}</span>}
        </span>
        {helperText != null && (
          <p
            id={helperId}
            className={`idsField-helper${
              classNames?.helperText ? ` ${classNames.helperText}` : ""
            }`}
          >
            {helperText}
          </p>
        )}
        {invalid && (
          <p
            id={errorId}
            className={`idsField-helper idsField-error${
              classNames?.error ? ` ${classNames.error}` : ""
            }`}
          >
            {message}
          </p>
        )}
      </fieldset>
    </ControlSizeContext.Provider>
  );
});
