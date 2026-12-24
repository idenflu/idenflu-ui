import { CheckCircleIcon, InfoIcon, WarningIcon, XCircleIcon } from "../icons";

export const feedbackIcons = {
  info: InfoIcon,
  success: CheckCircleIcon,
  warning: WarningIcon,
  danger: XCircleIcon,
} as const;
