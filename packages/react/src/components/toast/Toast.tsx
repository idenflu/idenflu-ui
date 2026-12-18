import * as React from "react";
import { cva } from "class-variance-authority";
import { feedbackIconNames } from "../../shared/status-icons";
import { Icon } from "../icon/Icon";
import { IconButton } from "../icon-button/IconButton";
import { XIcon } from "../../icons";
import { useLocale } from "../locale/LocaleProvider";

export interface ToastProps extends React.HTMLAttributes<HTMLDivElement> {
  severity?: "info" | "success" | "warning" | "danger";
  variant?: "default" | "fill";
  icon?: React.ReactNode;
  action?: React.ReactNode;
  onDismiss?: () => void;
  /** Accessible name of the close button. Defaults to the LocaleProvider text, "알림 닫기". */
  dismissLabel?: string;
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
  onDismiss,
  dismissLabel,
  className,
  role,
  ...props
}, ref) {
  const { toast: text } = useLocale().messages;
  const indicator =
    icon === undefined ? <Icon name={feedbackIconNames[severity]} /> : icon;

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
      {action && <div className="idsToast-action">{action}</div>}
      {onDismiss && (
        <IconButton
          className="idsToast-dismiss"
          label={dismissLabel ?? text.dismiss}
          onClick={onDismiss}
        >
          <XIcon />
        </IconButton>
      )}
    </div>
  );
});
