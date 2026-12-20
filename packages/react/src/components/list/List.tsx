import { cva } from "class-variance-authority";
import * as React from "react";

interface ListHeightProps {
  /** Caps the scrollable list height. Numbers are pixels. */
  maxHeight?: number | string;
  /** Fills the remaining height of a bounded column flex layout. */
  fillHeight?: boolean;
}

export interface ListProps
  extends React.HTMLAttributes<HTMLUListElement>,
    ListHeightProps {}

const listVariants = cva("idsList-root", {
  variants: {
    fillHeight: {
      true: "idsList-fillHeight",
    },
    scrollable: {
      true: "idsList-scrollable",
    },
  },
});

export const List = React.forwardRef<HTMLUListElement, ListProps>(function List({
  className,
  maxHeight,
  fillHeight,
  style,
  tabIndex,
  ...props
}, ref) {
  const scrollable = fillHeight || maxHeight !== undefined;

  return (
    <ul
      {...props}
      ref={ref}
      className={listVariants({ className, fillHeight, scrollable })}
      style={maxHeight === undefined ? style : { ...style, maxHeight }}
      tabIndex={tabIndex ?? (scrollable ? 0 : undefined)}
    />
  );
});

export const ListItem = React.forwardRef<
  HTMLLIElement,
  React.LiHTMLAttributes<HTMLLIElement>
>(function ListItem({
  className,
  ...props
}, ref) {
  return <li {...props} ref={ref} className={cva("idsList-item")({ className })} />;
});

export interface SelectableListProps
  extends React.HTMLAttributes<HTMLDivElement>,
    ListHeightProps {}

const selectableListVariants = cva("idsSelectableList-root", {
  variants: {
    fillHeight: {
      true: "idsSelectableList-fillHeight",
    },
    scrollable: {
      true: "idsSelectableList-scrollable",
    },
  },
});

export const SelectableList = React.forwardRef<
  HTMLDivElement,
  SelectableListProps
>(function SelectableList({
  className,
  role = "group",
  maxHeight,
  fillHeight,
  style,
  ...props
}, ref) {
  const scrollable = fillHeight || maxHeight !== undefined;
  return (
    <div
      {...props}
      ref={ref}
      role={role}
      className={selectableListVariants({ className, fillHeight, scrollable })}
      style={maxHeight === undefined ? style : { ...style, maxHeight }}
    />
  );
});

export const SelectableListItem = React.forwardRef<
  HTMLButtonElement,
  React.ButtonHTMLAttributes<HTMLButtonElement>
>(function SelectableListItem({ className, type = "button", ...props }, ref) {
  return (
    <button
      {...props}
      ref={ref}
      type={type}
      className={cva("idsSelectableList-item")({ className })}
    />
  );
});
