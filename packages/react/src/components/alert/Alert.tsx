import * as React from "react";
import { cva } from "class-variance-authority";
import { feedbackIconNames } from "../../shared/status-icons";
import { Icon } from "../icon/Icon";

export type AlertSeverity = "info" | "success" | "warning" | "danger";
export type AlertVariant = "default" | "outline";

export interface AlertProps
  extends Omit<React.HTMLAttributes<HTMLDivElement>, "color"> {
  /**
   * 상태 색과 기본 아이콘을 정합니다. 색과 아이콘은 보조 기술에 전달되지 않으므로 메시지에도
   * 상태를 적습니다.
   * @defaultValue 'info'
   */
  severity?: AlertSeverity;
  /**
   * default는 연한 상태 배경, outline은 투명한 배경에 상태 색 테두리로 표시합니다.
   * @defaultValue 'default'
   */
  variant?: AlertVariant;
  /**
   * 기본 상태 아이콘 대신 표시할 장식 아이콘입니다. null이면 아이콘과 간격을 없앱니다.
   * @defaultValue severity에 맞는 상태 아이콘
   */
  icon?: React.ReactNode;
  /**
   * 본문 아래에 놓을 버튼이나 링크입니다.
   * @defaultValue undefined
   */
  action?: React.ReactNode;
}

const alertClasses = cva("idsAlert-root", {
  variants: {
    variant: {
      default: null,
      outline: "idsAlert-outline",
    },
    severity: {
      info: "idsAlert-info",
      success: "idsAlert-success",
      warning: "idsAlert-warning",
      danger: "idsAlert-danger",
    },
  },
});

export const Alert = React.forwardRef<
  HTMLDivElement,
  AlertProps
>(function Alert({
  severity = "info",
  variant = "default",
  icon,
  action,
  children,
  className,
  dangerouslySetInnerHTML,
  ...props
}, ref) {
  const indicator =
    icon === undefined ? <Icon name={feedbackIconNames[severity]} /> : icon;

  return (
    <div {...props} ref={ref} className={alertClasses({ variant, severity, className })}>
      {indicator != null && typeof indicator !== "boolean" && (
        <span className="idsAlert-icon" aria-hidden="true">
          {indicator}
        </span>
      )}
      <div className="idsAlert-body">
        {dangerouslySetInnerHTML == null ? children : (
          <div dangerouslySetInnerHTML={dangerouslySetInnerHTML} />
        )}
        {action != null && typeof action !== "boolean" && (
          <div className="idsAlert-action">{action}</div>
        )}
      </div>
    </div>
  );
});

const alertTitleClasses = cva("idsAlert-title");
const alertDescriptionClasses = cva("idsAlert-description");

export interface AlertTitleProps extends React.HTMLAttributes<HTMLElement> {
  /**
   * 제목 태그입니다. 문서의 제목 구조에 포함하려면 h1부터 h6까지 지정합니다.
   * @defaultValue 'strong'
   */
  as?: "strong" | "h1" | "h2" | "h3" | "h4" | "h5" | "h6";
}

export const AlertTitle = React.forwardRef<
  HTMLElement,
  AlertTitleProps
>(function AlertTitle({
  as: Title = "strong",
  className,
  ...props
}, ref) {
  // strong and h1-h6 share HTMLElement; the cast only satisfies the heading union.
  return (
    <Title
      {...props}
      ref={ref as React.Ref<HTMLHeadingElement>}
      className={alertTitleClasses({ className })}
    />
  );
});

export const AlertDescription = React.forwardRef<
  HTMLParagraphElement,
  React.HTMLAttributes<HTMLParagraphElement>
>(function AlertDescription({
  className,
  ...props
}, ref) {
  return (
    <p {...props} ref={ref} className={alertDescriptionClasses({ className })} />
  );
});
