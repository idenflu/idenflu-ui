import * as React from "react";
import { Button, type ButtonProps } from "../button/Button";
import { Tooltip, type TooltipProps } from "../tooltip/Tooltip";
import { cva } from "class-variance-authority";

export interface IconButtonProps
  extends Omit<
    ButtonProps,
    | "iconOnly"
    | "fullWidth"
    | "aria-label"
    | "aria-labelledby"
    | "children"
    | "variant"
    | "color"
  > {
  /** 버튼의 접근 가능한 이름입니다. 동작이 드러나는 짧은 이름을 지정합니다. */
  label: string;
  /** 버튼 안에 표시할 아이콘입니다. 장식으로 처리하고 의미는 label로 전달합니다. */
  children: React.ReactNode;
  /**
   * 강조 강도를 정합니다. 값은 Button과 같습니다.
   * @defaultValue 'ghost'
   */
  variant?: ButtonProps["variant"];
  /**
   * 색상 계열을 정합니다. 값은 Button과 같습니다.
   * @defaultValue 'secondary'
   */
  color?: ButtonProps["color"];
  /**
   * 툴팁에 표시할 내용입니다. 값 없이 tooltip만 쓰거나 true를 지정하면 label을
   * 표시합니다. label과 다른 내용은 버튼의 접근 가능한 설명으로도 연결합니다.
   * 생략하거나 false, null을 지정하면 툴팁을 표시하지 않습니다.
   * @defaultValue undefined
   */
  tooltip?: React.ReactNode;
  /**
   * 툴팁을 표시할 버튼의 방향입니다. 공간이 부족하면 반대쪽에 표시합니다.
   * @defaultValue 'top'
   */
  tooltipPlacement?: TooltipProps["placement"];
  /**
   * 포인터를 올린 뒤 툴팁을 표시하기까지의 밀리초입니다. 키보드로 포커스하면 바로
   * 표시합니다.
   * @defaultValue 0
   */
  tooltipEnterDelay?: number;
  /**
   * 포인터가 떠난 뒤 툴팁을 숨기기까지의 밀리초입니다.
   * @defaultValue 0
   */
  tooltipLeaveDelay?: number;
}

/** Square Button with a required accessible name and an optional tooltip. */
export const IconButton = React.forwardRef<HTMLButtonElement, IconButtonProps>(
  function IconButton(
    {
      label,
      tooltip,
      tooltipPlacement,
      tooltipEnterDelay,
      tooltipLeaveDelay,
      variant = "ghost",
      color = "secondary",
      children,
      className,
      ...props
    },
    ref
  ) {
    const button = (
      <Button
        {...props}
        ref={ref}
        variant={variant}
        color={color}
        iconOnly
        fullWidth={false}
        className={cva("idsIconButton-root")({ className })}
        aria-label={label}
        aria-labelledby={undefined}
      >
        <span className="idsIconButton-content" aria-hidden="true">
          {children}
        </span>
      </Button>
    );
    if (tooltip === false || tooltip == null) return button;
    return (
      <Tooltip
        content={tooltip === true ? label : tooltip}
        placement={tooltipPlacement}
        enterDelay={tooltipEnterDelay}
        leaveDelay={tooltipLeaveDelay}
      >
        {button}
      </Tooltip>
    );
  }
);
