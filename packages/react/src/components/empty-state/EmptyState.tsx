import * as React from "react";
import { cva } from "class-variance-authority";
import type { Size } from "../../shared/types";

export interface EmptyStateProps
  extends Omit<React.HTMLAttributes<HTMLDivElement>, "title" | "children"> {
  /** 비어 있는 이유를 알리는 제목입니다. */
  title: React.ReactNode;
  /**
   * 문서 구조에 맞는 제목 태그입니다. 표나 좁은 패널처럼 제목 단계가 필요 없으면 'p'를 지정합니다. 글자 크기는
   * size로 정합니다.
   * @defaultValue 'h3'
   */
  titleAs?: "h1" | "h2" | "h3" | "h4" | "h5" | "h6" | "p";
  /**
   * 제목 위에 표시하는 장식 아이콘입니다. 보조 기술에는 전달하지 않습니다. size를 지정하지 않은 Icon은 단계에 맞는
   * 크기로 표시합니다.
   * @defaultValue undefined
   */
  icon?: React.ReactNode;
  /**
   * 다음에 할 일을 알려주는 설명입니다.
   * @defaultValue undefined
   */
  description?: React.ReactNode;
  /**
   * 등록이나 조건 초기화처럼 바로 실행할 버튼과 링크입니다. 한 줄에 들어가지 않으면 다음 줄에 배치합니다.
   * @defaultValue undefined
   */
  actions?: React.ReactNode;
  /**
   * 여백, 아이콘과 제목의 크기입니다. sm은 표와 좁은 패널, md는 카드와 목록, lg는 페이지 전체에 사용합니다.
   * @defaultValue 'md'
   */
  size?: Size;
}

const emptyStateClasses = cva("idsEmptyState-root", {
  variants: {
    size: {
      sm: "idsEmptyState-sm",
      md: "idsEmptyState-md",
      lg: "idsEmptyState-lg",
    },
  },
});

/**
 * 비어 있는 이유와 다음에 할 일을 안내합니다. 표시만 담당하므로 조회와 재시도는 DataState나 앱에서 관리하고, 결과가 바뀐
 * 사실은 계속 화면에 있는 role="status" 요소로 알립니다.
 */
export const EmptyState = React.forwardRef<HTMLDivElement, EmptyStateProps>(
  function EmptyState({
    title,
    titleAs: Title = "h3",
    icon,
    description,
    actions,
    size = "md",
    className,
    ...props
  }, ref) {
    return (
      <div {...props} ref={ref} className={emptyStateClasses({ size, className })}>
        {icon && (
          <span className="idsEmptyState-icon" aria-hidden="true">
            {icon}
          </span>
        )}
        <Title className="idsEmptyState-title">{title}</Title>
        {description && (
          <div className="idsEmptyState-description">{description}</div>
        )}
        {actions && <div className="idsEmptyState-actions">{actions}</div>}
      </div>
    );
  }
);
