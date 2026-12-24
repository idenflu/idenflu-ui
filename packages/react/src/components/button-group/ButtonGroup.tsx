import * as React from "react";
import { ButtonGroupContext } from "../../shared/button-group";
import type { Size } from "../../shared/types";
import { cva } from "class-variance-authority";

export interface ButtonGroupProps
  extends Omit<React.ComponentPropsWithoutRef<"div">, "role"> {
  /**
   * 그룹 안 버튼의 크기를 한 번에 맞춥니다. 생략하면 각 버튼의 크기를 사용합니다.
   * @defaultValue undefined
   */
  size?: Size;
}

const buttonGroupClasses = cva("idsControl idsButtonGroup-root");

export const ButtonGroup = React.forwardRef<HTMLDivElement, ButtonGroupProps>(
  function ButtonGroup({ className, size, children, ...props }, ref) {
    return (
      <div
        {...props}
        ref={ref}
        role="group"
        data-size={size}
        className={buttonGroupClasses({ className })}
      >
        <ButtonGroupContext.Provider value={{ size }}>
          {children}
        </ButtonGroupContext.Provider>
      </div>
    );
  }
);
