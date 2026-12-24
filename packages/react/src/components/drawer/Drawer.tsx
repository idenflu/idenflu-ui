import * as React from "react";
import { cva } from "class-variance-authority";
import {
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  type DialogProps,
  type DialogTitleProps,
} from "../dialog/Dialog";
import { Size } from "../../shared/types";

export type DrawerSide = "right" | "left" | "top" | "bottom";

export type DrawerSize = Size | "full";

export type DrawerProps = Omit<DialogProps, "size" | "closeOnBackdrop"> & {
  /**
   * 모달 배경을 누르면 닫기를 요청합니다. 편집 중인 내용이 있다면 false로 두고
   * 닫기 버튼을 제공합니다. false여도 Escape로 닫을 수 있습니다.
   * @defaultValue true
   */
  closeOnBackdrop?: boolean;
  /**
   * 패널이 열리는 화면 가장자리입니다. 글 방향과 관계없이 물리적인 방향입니다.
   * @defaultValue 'right'
   */
  side?: DrawerSide;
  /**
   * 좌우 패널은 너비, 위아래 패널은 높이입니다. sm은 320px, md는 480px, lg는
   * 640px이고 full은 화면 전체, 숫자는 픽셀입니다.
   * @defaultValue 'md'
   */
  size?: DrawerSize | number;
};

const drawerClasses = cva("idsDrawer-root", {
  variants: {
    side: {
      right: "idsDrawer-right",
      left: "idsDrawer-left",
      top: "idsDrawer-top",
      bottom: "idsDrawer-bottom",
    },
    size: {
      sm: "idsDrawer-sm",
      md: "idsDrawer-md",
      lg: "idsDrawer-lg",
      full: "idsDrawer-full",
    },
  },
});

/** Edge-aligned modal with a dedicated scroll area in DrawerContent. ref is the dialog element. */
export const Drawer = React.forwardRef<
  HTMLDialogElement,
  DrawerProps
>(function Drawer({
  className,
  closeOnBackdrop = true,
  side = "right",
  size = "md",
  style,
  ...props
}, ref) {
  const preset = typeof size === "number" ? undefined : size;
  const customSize =
    typeof size === "number" ? { "--drawer-size": `${size}px` } : undefined;
  return (
    <Dialog
      {...props}
      ref={ref}
      closeOnBackdrop={closeOnBackdrop}
      data-side={side}
      data-drawer-size={preset}
      style={{ ...customSize, ...style }}
      className={drawerClasses({ side, size: preset, className })}
    />
  );
});

export const DrawerTitle = React.forwardRef<
  HTMLHeadingElement,
  DialogTitleProps
>(({ className, ...props }, ref) => (
  <DialogTitle
    {...props}
    ref={ref}
    className={cva("idsDrawer-title")({ className })}
  />
));

export const DrawerContent = React.forwardRef<
  HTMLDivElement,
  React.HTMLAttributes<HTMLDivElement>
>(({ className, ...props }, ref) => {
  return (
    <DialogContent
      {...props}
      ref={ref}
      className={cva("idsDrawer-content")({ className })}
    />
  );
});

export const DrawerActions = React.forwardRef<
  HTMLDivElement,
  React.HTMLAttributes<HTMLDivElement>
>(({ className, ...props }, ref) => {
  return (
    <DialogActions
      {...props}
      ref={ref}
      className={cva("idsDrawer-actions")({ className })}
    />
  );
});
