import * as React from "react";
import { cva } from "class-variance-authority";
import { useLocale } from "../locale/LocaleProvider";

export interface DescriptionListProps
  extends React.HTMLAttributes<HTMLDListElement> {
  /**
   * 이름을 값 위(top) 또는 왼쪽(left)에 둡니다. 왼쪽 이름의 너비는 필드 라벨과 같은 --ids-field-label-width로 맞추고, 값이
   * 160px보다 좁아지면 이름을 값 위로 올립니다.
   * @defaultValue 'top'
   */
  labelPosition?: "top" | "left";
  /**
   * 한 줄에 놓는 항목 수의 최댓값입니다. 화면이 아니라 목록의 너비를 기준으로, 값이 160px보다 좁아지면 수를 줄입니다.
   * @defaultValue 1
   */
  columns?: number;
  /**
   * 값이 비어 있는 항목에 표시할 내용입니다. 생략하면 —를 표시하고 보조 기술에는 '값 없음'으로 알립니다. 항목의
   * emptyValue가 우선합니다.
   * @defaultValue undefined
   */
  emptyValue?: React.ReactNode;
}

export interface DescriptionListItemProps
  extends Omit<React.HTMLAttributes<HTMLDivElement>, "children"> {
  /** 항목의 이름입니다. */
  label: React.ReactNode;
  /**
   * 항목의 값입니다. null, undefined, true·false와 공백뿐인 문자열은 빈 값으로 보고 emptyValue를 표시합니다. 0은 그대로
   * 표시합니다.
   * @defaultValue undefined
   */
  children?: React.ReactNode;
  /**
   * 주소나 메모처럼 긴 값이 한 줄 전체를 차지합니다.
   * @defaultValue false
   */
  fullWidth?: boolean;
  /**
   * 이 항목의 값이 비어 있을 때 표시할 내용입니다. 생략하면 DescriptionList의 값을 사용합니다.
   * @defaultValue undefined
   */
  emptyValue?: React.ReactNode;
  /**
   * 내부 요소에 기본 클래스 뒤로 추가할 클래스입니다. label은 이름(dt), value는 값(dd)입니다.
   * @defaultValue undefined
   */
  classNames?: { label?: string; value?: string };
}

const descriptionListClasses = cva("idsDescriptionList-root", {
  variants: {
    labelPosition: {
      top: "idsDescriptionList-labelTop",
      left: "idsDescriptionList-labelLeft",
    },
  },
});

const itemClasses = cva("idsDescriptionList-item", {
  variants: { fullWidth: { true: "idsDescriptionList-fullWidth" } },
});

const labelClasses = cva("idsDescriptionList-label");
const valueClasses = cva("idsDescriptionList-value");

const EmptyValueContext = React.createContext<React.ReactNode>(undefined);

/** Nothing would show on screen. An element is a value even if it renders nothing. */
function isEmpty(value: React.ReactNode): boolean {
  if (value == null || typeof value === "boolean") return true;
  if (typeof value === "string") return !value.trim();
  return Array.isArray(value) && value.every(isEmpty);
}

/** 상세 화면에서 항목의 이름과 값을 짝지어 표시합니다. */
export const DescriptionList = React.forwardRef<
  HTMLDListElement,
  DescriptionListProps
>(function DescriptionList(
  { labelPosition = "top", columns = 1, emptyValue, className, style, ...props },
  ref
) {
  return (
    <EmptyValueContext.Provider value={emptyValue}>
      <dl
        {...props}
        ref={ref}
        className={descriptionListClasses({ labelPosition, className })}
        style={
          {
            ...style,
            "--_ids-description-list-columns": Math.max(1, Math.floor(columns) || 1),
          } as React.CSSProperties
        }
      />
    </EmptyValueContext.Provider>
  );
});

/** DescriptionList 안에 이름 하나와 값 하나를 표시합니다. */
export const DescriptionListItem = React.forwardRef<
  HTMLDivElement,
  DescriptionListItemProps
>(function DescriptionListItem(
  { label, children, fullWidth, emptyValue, className, classNames, ...props },
  ref
) {
  const listEmptyValue = React.useContext(EmptyValueContext);
  const { noValue } = useLocale().messages.descriptionList;
  const empty = emptyValue !== undefined ? emptyValue : listEmptyValue;

  return (
    <div {...props} ref={ref} className={itemClasses({ fullWidth, className })}>
      <dt className={labelClasses({ className: classNames?.label })}>{label}</dt>
      <dd className={valueClasses({ className: classNames?.value })}>
        {isEmpty(children) ? (
          <span className="idsDescriptionList-empty">
            {empty !== undefined ? (
              empty
            ) : (
              <>
                <span aria-hidden="true">—</span>
                <span className="idsDescriptionList-emptyName">{noValue}</span>
              </>
            )}
          </span>
        ) : (
          children
        )}
      </dd>
    </div>
  );
});
