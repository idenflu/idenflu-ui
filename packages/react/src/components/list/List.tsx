import { cva } from "class-variance-authority";
import * as React from "react";

interface ListHeightProps {
  /**
   * 목록의 최대 높이입니다. 숫자는 px이며 넘치면 목록 안에서 스크롤합니다.
   * @defaultValue undefined
   */
  maxHeight?: number | string;
  /**
   * 높이가 정해진 세로 flex 레이아웃에서 남은 높이를 채우고 목록 안에서 스크롤합니다.
   * @defaultValue false
   */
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
  return <li {...props} ref={ref} data-ids-list-row="true" className={cva("idsList-item")({ className })} />;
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
      data-ids-list-row="true"
      className={cva("idsSelectableList-item")({ className })}
    />
  );
});
