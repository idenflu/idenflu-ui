import * as React from "react";
import { cva } from "class-variance-authority";
import { ControlSizeContext, useControlSize } from "../../shared/control-size";
import { hasFieldError } from "../../shared/field-error";
import { useFormReset } from "../../shared/use-form-reset";
import { useValue } from "../../shared/use-value";
import type { Size } from "../../shared/types";
import { useLocale } from "../locale/LocaleProvider";
import {
  SelectionGroupContext,
  type SelectionGroupContextValue,
} from "./selection-group-context";

/**
 * Classes added to the inner elements of CheckboxGroup and RadioGroup after the
 * package classes. className targets the fieldset that holds the title, items
 * and messages, like every field.
 */
export interface SelectionGroupClassNames {
  /** The legend that shows label. */
  label?: string;
  /** helperText message below the items. */
  helperText?: string;
  /** error message below the items. */
  error?: string;
}

interface SelectionGroupSharedProps {
  /** 묶음 제목입니다. legend로 표시하며 묶음의 접근 가능한 이름이 됩니다. */
  label: React.ReactNode;
  /** 묶을 항목입니다. CheckboxGroup은 Checkbox·Switch를, RadioGroup은 Radio를 받습니다. */
  children: React.ReactNode;
  /**
   * 제목을 화면에서 숨기고 묶음의 접근 가능한 이름으로 유지합니다.
   * @defaultValue false
   */
  hideLabel?: boolean;
  /**
   * name을 지정하지 않은 항목에 전달할 제출 이름입니다.
   * @defaultValue undefined
   */
  name?: string;
  /**
   * 제목 옆에 필수 표시를 추가하고 묶음에 필수 여부를 연결합니다.
   * @defaultValue false
   */
  required?: boolean;
  /**
   * fieldset을 비활성화해 모든 항목의 조작과 제출을 막습니다.
   * @defaultValue false
   */
  disabled?: boolean;
  /**
   * 항목 아래의 도움말입니다. 묶음의 설명으로 연결합니다.
   * @defaultValue undefined
   */
  helperText?: React.ReactNode;
  /**
   * 항목 아래의 오류 문구입니다. 묶음을 aria-invalid로 표시하고 설명으로
   * 연결합니다. undefined, null, 불리언 값과 빈 문자열은 오류가 없는 것으로 봅니다.
   * @defaultValue undefined
   */
  error?: React.ReactNode;
  /**
   * vertical은 항목을 세로로 쌓고, horizontal은 가로로 놓은 뒤 공간이 모자라면
   * 다음 줄로 넘깁니다.
   * @defaultValue 'vertical'
   */
  orientation?: "vertical" | "horizontal";
  /**
   * 항목의 sm·md·lg 크기와 클릭 영역 높이입니다. 항목의 size가 우선합니다.
   * @defaultValue 상위 컨트롤 크기, 없으면 'md'
   */
  size?: Size;
  /**
   * 제목·항목·문구를 감싼 fieldset(.idsSelectionGroup-root)에 클래스를 추가합니다.
   * @defaultValue undefined
   */
  className?: string;
  /**
   * 내부 요소에 기본 클래스 뒤로 클래스를 추가합니다. label은 제목, helperText와
   * error는 아래 문구입니다.
   * @defaultValue undefined
   */
  classNames?: SelectionGroupClassNames;
  /**
   * 묶음의 설명으로 함께 연결할 외부 요소 ID입니다.
   * @defaultValue undefined
   */
  "aria-describedby"?: string;
  /**
   * error 없이 묶음을 오류 상태로 표시합니다. error가 있으면 true입니다.
   * @defaultValue undefined
   */
  "aria-invalid"?: React.AriaAttributes["aria-invalid"];
}

export interface CheckboxGroupProps extends SelectionGroupSharedProps {
  /**
   * 선택한 항목의 value 목록입니다. 지정하면 묶음이 각 항목의 선택 상태를 정합니다.
   * @defaultValue undefined
   */
  value?: readonly string[];
  /**
   * 비제어 묶음의 처음 선택 목록입니다. 폼을 초기화하면 이 값으로 돌아갑니다.
   * @defaultValue undefined
   */
  defaultValue?: readonly string[];
  /**
   * 항목을 선택하거나 해제하면 새 선택 목록을 전달합니다.
   * @defaultValue undefined
   */
  onValueChange?: (value: string[]) => void;
}

export interface RadioGroupProps extends SelectionGroupSharedProps {
  /**
   * 선택한 항목의 value입니다. null은 선택하지 않은 상태입니다. 지정하면 묶음이
   * 각 항목의 선택 상태를 정합니다.
   * @defaultValue undefined
   */
  value?: string | null;
  /**
   * 비제어 묶음의 처음 선택값입니다. 폼을 초기화하면 이 값으로 돌아갑니다.
   * @defaultValue undefined
   */
  defaultValue?: string | null;
  /**
   * 다른 항목을 선택하면 그 value를 전달합니다.
   * @defaultValue undefined
   */
  onValueChange?: (value: string) => void;
}

const groupClasses = cva("idsSelectionGroup-root", {
  variants: {
    orientation: { vertical: null, horizontal: "idsSelectionGroup-horizontal" },
    hideLabel: { true: "idsSelectionGroup-labelHidden", false: null },
  },
});

const emptySelection: readonly string[] = [];

interface SelectionGroupRootProps extends Omit<SelectionGroupSharedProps, "name"> {
  kind: "checkbox" | "radio";
  group: SelectionGroupContextValue;
  forwardedRef: React.ForwardedRef<HTMLFieldSetElement>;
  /** Runs after a native form reset has restored each input's default. */
  onReset: () => void;
}

function SelectionGroupRoot({
  kind,
  group,
  forwardedRef,
  onReset,
  label,
  children,
  hideLabel = false,
  required = false,
  disabled,
  helperText,
  error,
  orientation = "vertical",
  size: sizeProp,
  className,
  classNames,
  "aria-describedby": describedBy,
  "aria-invalid": ariaInvalid,
}: SelectionGroupRootProps) {
  const root = React.useRef<HTMLFieldSetElement>(null);
  React.useImperativeHandle(forwardedRef, () => root.current!, []);
  useFormReset(root, onReset);
  const size = useControlSize(sizeProp);
  const text = useLocale().messages.field;
  const id = React.useId();
  const labelId = `${id}-label`;
  const requiredId = `${id}-required`;
  const helperId = `${id}-help`;
  const errorId = `${id}-error`;
  const showError = hasFieldError(error);
  // A radiogroup states required with aria-required. A checkbox group's role
  // does not take it, so the visible mark joins the group's description.
  const described =
    [
      describedBy,
      kind === "checkbox" && required && requiredId,
      helperText && helperId,
      showError && errorId,
    ]
      .filter(Boolean)
      .join(" ") || undefined;

  return (
    <SelectionGroupContext.Provider value={group}>
      <ControlSizeContext.Provider value={size}>
        <fieldset
          ref={root}
          className={groupClasses({ orientation, hideLabel, className })}
          role={kind === "radio" ? "radiogroup" : undefined}
          aria-labelledby={labelId}
          aria-describedby={described}
          aria-required={kind === "radio" && required ? true : undefined}
          aria-invalid={showError ? true : ariaInvalid}
          disabled={disabled}
        >
          <legend
            id={labelId}
            className={`idsField-label idsSelectionGroup-label${
              classNames?.label ? ` ${classNames.label}` : ""
            }`}
          >
            {label}
            {required && (
              <span id={requiredId} className="idsField-required" aria-hidden="true">
                {" "}
                {text.required}
              </span>
            )}
          </legend>
          <div className="idsControl idsSelectionGroup-items" data-size={size}>
            {children}
          </div>
          {helperText && (
            <p
              id={helperId}
              className={`idsField-helper${
                classNames?.helperText ? ` ${classNames.helperText}` : ""
              }`}
            >
              {helperText}
            </p>
          )}
          {showError && (
            <p
              id={errorId}
              className={`idsField-helper idsField-error${
                classNames?.error ? ` ${classNames.error}` : ""
              }`}
            >
              {error}
            </p>
          )}
        </fieldset>
      </ControlSizeContext.Provider>
    </SelectionGroupContext.Provider>
  );
}

/**
 * Checkbox·Switch를 제목·필수 여부·도움말·오류와 함께 fieldset으로 묶습니다.
 * value·defaultValue·onValueChange 중 하나를 지정하면 묶음이 항목의 value로
 * 선택 상태를 정하고, 모두 생략하면 각 항목을 개별로 제어합니다.
 * @example
 * ```tsx
 * <CheckboxGroup label="알림 채널" name="channels" required error={error}>
 *   <Checkbox label="이메일" value="email" />
 *   <Checkbox label="문자 메시지" value="sms" />
 * </CheckboxGroup>
 * ```
 */
export const CheckboxGroup = React.forwardRef<
  HTMLFieldSetElement,
  CheckboxGroupProps
>(function CheckboxGroup(
  { value, defaultValue, onValueChange, name, ...props },
  ref
) {
  const owned =
    value !== undefined ||
    defaultValue !== undefined ||
    onValueChange !== undefined;
  const [selected, setSelected, reset] = useValue<readonly string[]>(
    value,
    defaultValue ?? emptySelection,
    onValueChange && ((next) => onValueChange([...next]))
  );
  // Redraws the items after a reset so controlled inputs show the value in effect again.
  const [, redraw] = React.useReducer((count: number) => count + 1, 0);
  const group: SelectionGroupContextValue = {
    kind: "checkbox",
    name,
    ...(owned && {
      isSelected: (item: string) => selected.includes(item),
      onSelectedChange: (item: string, checked: boolean) =>
        setSelected(
          checked
            ? selected.includes(item)
              ? selected
              : [...selected, item]
            : selected.filter((current) => current !== item)
        ),
    }),
  };
  return (
    <SelectionGroupRoot
      {...props}
      kind="checkbox"
      group={group}
      forwardedRef={ref}
      onReset={() => {
        reset();
        redraw();
      }}
    />
  );
});

/**
 * Radio를 제목·필수 여부·도움말·오류와 함께 radiogroup 역할의 fieldset으로
 * 묶습니다. 항목은 같은 name을 공유하므로 방향키로 이동하고 Tab 한 번으로 묶음을
 * 벗어납니다. value·defaultValue·onValueChange 중 하나를 지정하면 묶음이 선택을
 * 정하고, 모두 생략하면 각 항목을 개별로 제어합니다.
 * @example
 * ```tsx
 * <RadioGroup label="점검 주기" name="cycle" required error={error}>
 *   <Radio label="매일" value="daily" />
 *   <Radio label="매주" value="weekly" />
 * </RadioGroup>
 * ```
 */
export const RadioGroup = React.forwardRef<HTMLFieldSetElement, RadioGroupProps>(
  function RadioGroup(
    { value, defaultValue, onValueChange, name, required, ...props },
    ref
  ) {
    // Radios need one shared name for arrow keys and a single Tab stop.
    const generatedName = React.useId();
    const owned =
      value !== undefined ||
      defaultValue !== undefined ||
      onValueChange !== undefined;
    const [selected, setSelected, reset] = useValue<string | null>(
      value,
      defaultValue ?? null,
      onValueChange &&
        ((next) => {
          if (next != null) onValueChange(next);
        })
    );
    const [, redraw] = React.useReducer((count: number) => count + 1, 0);
    const group: SelectionGroupContextValue = {
      kind: "radio",
      name: name ?? generatedName,
      required: required || undefined,
      ...(owned && {
        isSelected: (item: string) => item === selected,
        onSelectedChange: (item: string, checked: boolean) => {
          if (checked) setSelected(item);
        },
      }),
    };
    return (
      <SelectionGroupRoot
        {...props}
        required={required}
        kind="radio"
        group={group}
        forwardedRef={ref}
        onReset={() => {
          reset();
          redraw();
        }}
      />
    );
  }
);
