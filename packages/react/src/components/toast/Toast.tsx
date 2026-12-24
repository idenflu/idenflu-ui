import * as React from "react";
import { cva } from "class-variance-authority";
import { feedbackIcons } from "../../shared/status-icons";
import { XIcon } from "../../icons";
import { IconButton } from "../icon-button/IconButton";
import { useLocale } from "../locale/LocaleProvider";

export interface ToastProps extends React.HTMLAttributes<HTMLDivElement> {
  /**
   * 알림의 종류입니다. danger는 alert, 나머지는 status 역할로 알립니다.
   * @defaultValue 'info'
   */
  severity?: "info" | "success" | "warning" | "danger";
  /**
   * default는 왼쪽 표시선, fill은 배경 전체에 상태 색을 씁니다.
   * @defaultValue 'default'
   */
  variant?: "default" | "fill";
  /**
   * 상태 아이콘 대신 표시할 아이콘입니다. null이면 아이콘을 숨깁니다. 장식으로
   * 처리하므로 의미는 메시지로 전달합니다.
   * @defaultValue 상태 아이콘
   */
  icon?: React.ReactNode;
  /**
   * 실행 취소나 다시 시도처럼 알림에서 바로 실행할 동작입니다.
   * @defaultValue undefined
   */
  action?: React.ReactNode;
  /**
   * 전달하면 닫기 버튼을 표시하고, 누르면 호출합니다. 알림은 앱에서 제거합니다.
   * @defaultValue undefined
   */
  onClose?: () => void;
  /**
   * 닫기 버튼의 접근 가능한 이름입니다.
   * @defaultValue LocaleProvider의 toast.dismiss, 기본 문구는 '알림 닫기'
   */
  closeLabel?: string;
}

const toastClasses = cva("idsToast-root", {
  variants: {
    severity: {
      info: "idsToast-info",
      success: "idsToast-success",
      warning: "idsToast-warning",
      danger: "idsToast-danger",
    },
    variant: {
      default: null,
      fill: "idsToast-fill",
    },
  },
});

export const Toast = React.forwardRef<
  HTMLDivElement,
  ToastProps
>(function Toast({
  children,
  severity = "info",
  variant = "default",
  icon,
  action,
  onClose,
  closeLabel,
  className,
  role,
  ...props
}, ref) {
  const { toast: text } = useLocale().messages;
  const indicator =
    icon === undefined ? React.createElement(feedbackIcons[severity]) : icon;

  return (
    <div
      aria-atomic="true"
      {...props}
      ref={ref}
      role={role || (severity === "danger" ? "alert" : "status")}
      className={toastClasses({ severity, variant, className })}
    >
      {indicator != null && indicator !== false && (
        <span className="idsToast-icon" aria-hidden="true">
          {indicator}
        </span>
      )}
      <p className="idsToast-message">{children}</p>
      {action && <div className="idsToast-action" data-ids-action={variant === "fill" ? "on-color" : "compact"}>{action}</div>}
      {onClose && (
        <IconButton
          className="idsToast-dismiss"
          data-ids-dismiss={variant === "fill" ? "on-color" : "default"}
          label={closeLabel ?? text.dismiss}
          onClick={onClose}
        >
          <XIcon />
        </IconButton>
      )}
    </div>
  );
});
