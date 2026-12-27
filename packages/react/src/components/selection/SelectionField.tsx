import { useClientLayoutEffect } from "../../shared/use-client-layout-effect";
import { useControlSize } from "../../shared/control-size";
import * as React from "react";
import { cva } from "class-variance-authority";
import type { Size } from "../../shared/types";
import { SelectionGroupContext } from "./selection-group-context";

/**
 * Checkbox, Radio, Switch의 내부 요소에 기본 클래스 뒤로 추가하는 클래스입니다.
 * className은 다른 필드처럼 바깥 요소에 적용합니다.
 */
export interface SelectionClassNames {
  /** 컨트롤과 라벨 글자를 감싼 label 요소입니다. */
  label?: string;
  /** 입력과 선택 표시를 감싼 영역입니다. */
  control?: string;
  /** 실제 input입니다. */
  input?: string;
  /** 라벨 아래의 설명입니다. */
  description?: string;
}

export interface SelectionFieldProps
  extends Omit<
    React.ComponentPropsWithoutRef<"input">,
    "children" | "role" | "size" | "type"
  > {
  /** 항목의 이름입니다. 누르면 입력을 조작합니다. */
  label: React.ReactNode;
  /**
   * 화면에서 라벨 글자를 숨기고 접근 가능한 이름은 유지합니다. 표의 행 선택처럼
   * 주변 문맥으로 목적을 알 수 있을 때 사용합니다.
   * @defaultValue false
   */
  hideLabel?: boolean;
  /**
   * 라벨 아래에 표시하고 입력의 설명으로 연결합니다.
   * @defaultValue undefined
   */
  description?: React.ReactNode;
  /**
   * 컨트롤의 크기와 클릭 영역 높이입니다. 묶음 안에서는 묶음의 size보다 우선합니다.
   * @defaultValue 상위 컨트롤 크기, 없으면 'md'
   */
  size?: Size;
  /**
   * 컨트롤, 라벨, 설명을 감싼 바깥 요소에 클래스를 추가합니다. 입력에는
   * classNames.input을 사용합니다.
   * @defaultValue undefined
   */
  className?: string;
  /**
   * 내부 요소에 클래스를 추가합니다. label, control, input, description 키를 사용합니다.
   * @defaultValue undefined
   */
  classNames?: SelectionClassNames;
}

const selectionFieldClasses = cva("idsControl idsSelection-root", {
  variants: {
    kind: {
      checkbox: "idsSelection-checkbox",
      radio: "idsSelection-radio",
      switch: "idsSelection-switch",
    },
    hideLabel: { true: "idsSelection-labelHidden", false: null },
  },
});

interface FieldProps extends SelectionFieldProps {
  kind: "checkbox" | "radio" | "switch";
  indicator?: React.ReactNode;
  inputRef: React.Ref<HTMLInputElement>;
}

export function SelectionField({
  kind,
  indicator,
  inputRef,
  label,
  hideLabel = false,
  description,
  size: sizeProp,
  className,
  classNames,
  id,
  "aria-describedby": describedBy,
  ...inputProps
}: FieldProps) {
  const size = useControlSize(sizeProp);
  const generatedId = React.useId();
  const inputId = id ?? generatedId;
  const descriptionId = description != null && `${generatedId}-description`;
  // A CheckboxGroup reaches Checkbox and Switch, a RadioGroup reaches Radio.
  const context = React.useContext(SelectionGroupContext);
  const group =
    context && (context.kind === "radio") === (kind === "radio")
      ? context
      : null;
  const itemValue =
    inputProps.value == null ? undefined : String(inputProps.value);
  // A group that owns the selection checks the item by its value. An item it cannot
  // tell apart, without a value or repeating an earlier one, keeps its own checked
  // state and native value instead of following a value shared with its siblings.
  const [duplicate, setDuplicate] = React.useState(false);
  const register = group?.register;
  useClientLayoutEffect(() => register?.(itemValue, setDuplicate), [register, itemValue]);
  const groupValue = duplicate ? undefined : itemValue;
  const groupSelection =
    group?.isSelected && groupValue !== undefined
      ? {
          checked: group.isSelected(groupValue),
          defaultChecked: undefined,
          onChange: (event: React.ChangeEvent<HTMLInputElement>) => {
            inputProps.onChange?.(event);
            group.onSelectedChange?.(groupValue, event.currentTarget.checked);
          },
        }
      : null;

  return (
    <div
      className={selectionFieldClasses({ kind, hideLabel, className })}
      data-size={size}
    >
      <label
        className={`idsSelection-label${
          classNames?.label ? ` ${classNames.label}` : ""
        }`}
        htmlFor={inputId}
      >
        <span className={`idsSelection-control${classNames?.control ? ` ${classNames.control}` : ""}`}>
          <input
            key={groupSelection ? "managed" : "individual"}
            {...inputProps}
            name={inputProps.name ?? group?.name}
            required={inputProps.required ?? group?.required}
            {...groupSelection}
            // Checkboxes and radios ignore readonly. A canceled click restores the choice.
            {...(inputProps.readOnly && {
              onClick: (event: React.MouseEvent<HTMLInputElement>) => {
                inputProps.onClick?.(event);
                event.preventDefault();
                // React read the toggled choice before the browser restored it. Writing
                // the restored value afterwards keeps the first change after readOnly.
                const input = event.currentTarget;
                const previous = !input.checked;
                setTimeout(() => {
                  input.checked = kind === "radio" ? input.checked : previous;
                });
              },
              // Keeps the app and group handlers from reporting a change that is undone.
              onChange: () => {},
            })}
            aria-readonly={
              (kind !== "radio" && inputProps.readOnly) || inputProps["aria-readonly"]
            }
            ref={inputRef}
            id={inputId}
            type={kind === "radio" ? "radio" : "checkbox"}
            role={kind === "switch" ? "switch" : undefined}
            className={`idsSelection-input${
              classNames?.input ? ` ${classNames.input}` : ""
            }`}
            aria-describedby={
              [describedBy, descriptionId].filter(Boolean).join(" ") ||
              undefined
            }
          />
          <span className="idsSelection-indicator" aria-hidden="true">
            {indicator}
          </span>
        </span>
        <span className="idsSelection-labelText">{label}</span>
      </label>
      {descriptionId && (
        <div
          id={descriptionId}
          className={`idsSelection-description${
            classNames?.description ? ` ${classNames.description}` : ""
          }`}
        >
          {description}
        </div>
      )}
    </div>
  );
}
