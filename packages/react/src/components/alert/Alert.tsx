import * as React from "react";
import { cva } from "class-variance-authority";
import { feedbackIconNames } from "../../shared/status-icons";
import { Icon } from "../icon/Icon";

export type AlertSeverity = "info" | "success" | "warning" | "danger";
export type AlertVariant = "default" | "outline";

export interface AlertProps
  extends Omit<React.HTMLAttributes<HTMLDivElement>, "color"> {
  severity?: AlertSeverity;
  variant?: AlertVariant;
  icon?: React.ReactNode;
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
