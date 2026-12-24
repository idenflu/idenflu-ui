import * as React from "react";
import { cva } from "class-variance-authority";

export interface DividerProps
  extends Omit<React.HTMLAttributes<HTMLDivElement>, "children"> {
  /**
   * 구분선의 방향입니다. 세로 구분선은 flex나 grid 부모의 높이에 맞춰 늘어납니다.
   * @defaultValue 'horizontal'
   */
  orientation?: "horizontal" | "vertical";
  /**
   * 선의 모양입니다. solid는 실선, dashed는 점선입니다.
   * @defaultValue 'solid'
   */
  variant?: "solid" | "dashed";
  /**
   * 선 위에 label을 놓을 위치입니다.
   * @defaultValue 'center'
   */
  align?: "start" | "center" | "end";
  /**
   * true이면 보조 기술에 전달하지 않습니다. 제목이나 간격만으로 영역을 알 수 있을 때
   * 사용합니다.
   * @defaultValue false
   */
  decorative?: boolean;
  /**
   * 선과 함께 표시할 문구입니다. aria-label이나 aria-labelledby가 없으면 구분선의 접근 가능한
   * 이름으로 사용합니다.
   * @defaultValue undefined
   */
  label?: React.ReactNode;
}

const dividerClasses = cva("idsDivider-root", {
  variants: {
    orientation: {
      horizontal: "idsDivider-horizontal",
      vertical: "idsDivider-vertical",
    },
    variant: {
      solid: "idsDivider-solid",
      dashed: "idsDivider-dashed",
    },
    align: {
      start: "idsDivider-start",
      center: "idsDivider-center",
      end: "idsDivider-end",
    },
    hasLabel: {
      true: "idsDivider-labeled",
    },
  },
});

export const Divider = React.forwardRef<HTMLDivElement, DividerProps>(
  (
    {
      orientation = "horizontal",
      variant = "solid",
      align = "center",
      decorative = false,
      label,
      className,
      "aria-label": ariaLabel,
      "aria-labelledby": labelledBy,
      ...props
    },
    ref
  ) => {
    const labelId = React.useId();
    const hasLabel = label != null && label !== false && label !== "";

    return (
      <div
        {...props}
        ref={ref}
        role={decorative ? "presentation" : "separator"}
        aria-hidden={decorative || props["aria-hidden"]}
        aria-orientation={decorative ? undefined : orientation}
        aria-label={decorative ? undefined : ariaLabel}
        aria-labelledby={
          decorative
            ? undefined
            : labelledBy || (!ariaLabel && hasLabel ? labelId : undefined)
        }
        className={dividerClasses({
          orientation,
          variant,
          align,
          hasLabel,
          className,
        })}
      >
        {hasLabel && (
          <span id={labelId} className="idsDivider-label">
            {label}
          </span>
        )}
      </div>
    );
  }
);
