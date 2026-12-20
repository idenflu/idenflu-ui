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

export type DrawerProps = Omit<DialogProps, "size"> & {
  /** Physical edge from which the panel opens. */
  side?: DrawerSide;
  /** Width for left/right, height for top/bottom. Numbers are pixels. */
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
