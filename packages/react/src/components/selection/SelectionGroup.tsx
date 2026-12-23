import * as React from "react";
import { cva } from "class-variance-authority";
import { ControlSizeContext, useControlSize } from "../../shared/control-size";
import { hasFieldError } from "../../shared/field-error";
import { dataAttributes, focusWithin, type FocusWithinProps } from "../../shared/forwarded-props";
import { RequiredMark } from "../../shared/RequiredMark";
import { useFormReset } from "../../shared/use-form-reset";
import { useValue } from "../../shared/use-value";
import type { LabelPositionProps } from "../../shared/field-types";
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

interface SelectionGroupSharedProps extends FocusWithinProps, LabelPositionProps {
  /** 묶음 제목입니다. legend로 표시하며 묶음의 접근 가능한 이름이 됩니다. */
  label: React.ReactNode;
  /**
   * 묶을 항목입니다. CheckboxGroup은 Checkbox·Switch를, RadioGroup은 Radio를 받습니다.
   * 묶음이 선택을 관리하면 항목마다 고유한 value를 지정합니다.
   */
  children: React.ReactNode;
  /**
   * 제목을 화면에서 숨기고 묶음의 접근 가능한 이름으로 유지합니다.
   * @defaultValue false
   */
  hideLabel?: boolean;
  /**
   * fieldset의 id이며 제목과 설명을 연결하는 기준입니다.
   * @defaultValue 자동 생성
   */
  id?: string;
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
   * 필수 묶음의 제목 옆에 표시할 내용입니다. LocaleProvider의 requiredMark보다
   * 우선하며, false나 null은 표시와 여백을 없앱니다. 화면 표시만 바꾸며
   * CheckboxGroup의 필수 안내에는 field.required 문구를 유지합니다.
   * @defaultValue LocaleProvider의 requiredMark, 없으면 field.required 문구
   */
  requiredMark?: React.ReactNode;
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
    labelLeft: { true: "idsField-horizontal idsControl", false: null },
  },
});

const emptySelection: readonly string[] = [];

// Register after commit. A child may unmount or change value independently of
// the group, and an interrupted render must never reserve a value.
function useItemRegistration(component: string, label: React.ReactNode, onDuplicate?: () => void) {
  type Listener = (duplicate: boolean) => void;
  const name = typeof label === "string" || typeof label === "number" ? ` "${label}"` : "";
  return React.useMemo(() => {
    const items = new Map<string | undefined, Set<Listener>>();
    let reported = "";
    const check = () => {
      const missing = items.get(undefined)?.size ?? 0;
      const repeated = [...items].filter(([value, set]) => value !== undefined && set.size > 1);
      const duplicateCount = repeated.reduce((sum, [, set]) => sum + set.size - 1, 0);
      const problems = [
        missing && `value가 없는 항목 ${missing}개`,
        duplicateCount && `value가 중복된 항목 ${duplicateCount}개(${repeated.map(([v]) => JSON.stringify(v)).join(", ")})`,
      ].filter(Boolean).join("와 ");
      if (problems === reported) return;
      reported = problems;
      if (problems) console.error(
        `${component}${name}: 선택을 관리하는 묶음은 항목마다 고유한 value가 필요합니다. ` +
        `${problems}를 묶음 선택에서 제외했습니다. 같은 value는 처음 항목만 포함하며, ` +
        "제외한 항목은 각자의 checked·defaultChecked·onChange로 동작하고 선택값에 들어가지 않습니다."
      );
    };
    let scheduled = false;
    const report = () => {
      if (scheduled) return;
      scheduled = true;
      queueMicrotask(() => { scheduled = false; check(); });
    };
    return (value: string | undefined, notify: Listener) => {
      const set = items.get(value) ?? new Set<Listener>();
      items.set(value, set);
      set.add(notify);
      notify(value !== undefined && set.size > 1);
      // The browser deselects the previous radio as it inserts a second checked
      // one with the same name. Restore the original when the duplicate detaches.
      if (value !== undefined && set.size > 1) onDuplicate?.();
      if (value === undefined || set.size > 1) report();
      return () => {
        const first = set.values().next().value;
        set.delete(notify);
        if (!set.size) items.delete(value);
        else if (first === notify) set.values().next().value?.(false);
        if (reported) report();
      };
    };
  }, [component, name, onDuplicate]);
}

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
  labelPosition = "top",
  id: idProp,
  required = false,
  requiredMark,
  disabled,
  helperText,
  error,
  orientation = "vertical",
  size: sizeProp,
  className,
  classNames,
  "aria-describedby": describedBy,
  "aria-invalid": ariaInvalid,
  onFocus,
  onBlur,
  ...rest
}: SelectionGroupRootProps) {
  const root = React.useRef<HTMLFieldSetElement>(null);
  React.useImperativeHandle(forwardedRef, () => root.current!, []);
  useFormReset(root, onReset);
  const size = useControlSize(sizeProp);
  const text = useLocale().messages.field;
  const generatedId = React.useId();
  const id = idProp ?? generatedId;
  const labelId = `${id}-label`;
  const requiredId = `${id}-required`;
  const helperId = `${id}-help`;
  const errorId = `${id}-error`;
  const showError = hasFieldError(error);
  const labelLeft = labelPosition === "left" && !hideLabel;
  // A radiogroup states required with aria-required. A checkbox group's role
  // does not take it, so a hidden field.required text joins the group's
  // description. It stays the same when requiredMark changes or hides the mark.
  const describesRequired = kind === "checkbox" && required;
  const described =
    [
      describedBy,
      describesRequired && requiredId,
      helperText && helperId,
      showError && errorId,
    ]
      .filter(Boolean)
      .join(" ") || undefined;

  return (
    <SelectionGroupContext.Provider value={group}>
      <ControlSizeContext.Provider value={size}>
        <fieldset
          {...dataAttributes(rest)}
          ref={root}
          id={idProp}
          className={groupClasses({ orientation, hideLabel, labelLeft, className })}
          data-size={labelLeft ? size : undefined}
          role={kind === "radio" ? "radiogroup" : undefined}
          aria-labelledby={labelId}
          aria-describedby={described}
          aria-required={kind === "radio" && required ? true : undefined}
          aria-invalid={showError ? true : ariaInvalid}
          disabled={disabled}
          onMouseDown={(event) => {
            // Pressing an item's label drops focus until the click moves it to the item,
            // which would report leaving a group that keeps the user inside.
            const target = event.target as Element;
            if (
              target.closest("label") &&
              !target.closest("a, button, input") &&
              event.currentTarget.contains(event.currentTarget.ownerDocument.activeElement)
            )
              event.preventDefault();
          }}
          {...focusWithin({ onFocus, onBlur })}
        >
          <legend
            id={labelId}
            className={`idsField-label idsSelectionGroup-label${
              classNames?.label ? ` ${classNames.label}` : ""
            }`}
          >
            {label}
            {required && !hideLabel && <RequiredMark mark={requiredMark} />}
          </legend>
          {describesRequired && (
            <span id={requiredId} hidden>
              {text.required}
            </span>
          )}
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
 * 선택 상태를 정하고, 모두 생략하면 각 항목을 개별로 제어합니다. 묶음이 선택을
 * 정할 때는 항목마다 고유한 value가 필요합니다. value가 없거나 앞 항목과 같은
 * value를 쓰는 항목은 다른 항목과 함께 선택되지 않도록 묶음 선택에서 제외해
 * 개별 상태로 두고, 원인을 콘솔 오류로 알립니다.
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
  const register = useItemRegistration("CheckboxGroup", props.label);
  // Redraws the items after a reset so controlled inputs show the value in effect again.
  const [, redraw] = React.useReducer((count: number) => count + 1, 0);
  const group: SelectionGroupContextValue = {
    kind: "checkbox",
    name,
    ...(owned && {
      register,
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
 * 정하고, 모두 생략하면 각 항목을 개별로 제어합니다. 묶음이 선택을 정할 때
 * value가 없거나 앞 항목과 같은 value를 쓰는 Radio는 묶음 선택에서 제외하고
 * 콘솔 오류로 알립니다.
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
    const register = useItemRegistration("RadioGroup", props.label, redraw);
    const group: SelectionGroupContextValue = {
      kind: "radio",
      name: name ?? generatedName,
      required: required || undefined,
      ...(owned && {
        register,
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
