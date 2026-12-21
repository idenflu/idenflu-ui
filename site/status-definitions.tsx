import * as React from "react";
import { Chip, type ChipProps } from "@idenflu/idf-ui-react";
import {
  CircleDashedIcon,
  CircleDotIcon,
  MinusCircleIcon,
  PauseCircleIcon,
  CheckCircleIcon,
  InfoIcon,
  WarningIcon,
  XCircleIcon,
  BanIcon,
} from "@idenflu/idf-ui-react/icons";

export const statusDefinitions = {
  pending: {
    label: "대기",
    icon: <CircleDashedIcon />,
    solidIcon: "circle-dashed",
    color: "neutral",
    description: "시작하지 않은 작업이나 준비 중인 상태",
  },
  progress: {
    label: "진행 중",
    icon: <CircleDotIcon />,
    solidIcon: "circle-dot",
    color: "info",
    description:
      "작업이 진행 중인 상태. 요청의 로딩 애니메이션은 Spinner로 표시",
  },
  review: {
    label: "검토 중",
    icon: <CircleDotIcon />,
    solidIcon: "circle-dot",
    color: "info",
    description: "검토가 진행 중인 상태. 검토가 필요한 주의 상태와 구분",
  },
  paused: {
    label: "보류",
    icon: <PauseCircleIcon />,
    solidIcon: "pause-circle",
    color: "neutral",
    description: "일시중지하거나 재개를 기다리는 상태",
  },
  inactive: {
    label: "비활성",
    icon: <MinusCircleIcon />,
    solidIcon: "minus-circle",
    color: "neutral",
    description: "적용하지 않거나 현재 사용하지 않는 상태",
  },
  success: {
    label: "완료",
    icon: <CheckCircleIcon />,
    solidIcon: "check-circle",
    color: "success",
    description: "작업을 완료하거나 성공한 결과",
  },
  info: {
    label: "안내",
    icon: <InfoIcon />,
    solidIcon: "info",
    color: "info",
    description: "사용자에게 전달하는 부가 정보",
  },
  warning: {
    label: "주의",
    icon: <WarningIcon />,
    solidIcon: "warning",
    color: "warning",
    description: "검토·확인 등 주의가 필요한 조건",
  },
  error: {
    label: "오류",
    icon: <XCircleIcon />,
    solidIcon: "x-circle",
    color: "danger",
    description: "작업 실패나 해결이 필요한 오류",
  },
  blocked: {
    label: "차단",
    icon: <BanIcon />,
    solidIcon: "ban",
    color: "danger",
    description: "허용되지 않은 접근이나 실행을 차단한 상태",
  },
} as const;
export type DemoStatus = keyof typeof statusDefinitions;

type StatusChipProps = {
  status: DemoStatus;
  /** Appearance only. Omitted, the read-only chip uses soft. */
  variant?: ChipProps["variant"];
  /** Inherits the surrounding data-size when omitted. */
  size?: ChipProps["size"];
  className?: string;
  children?: React.ReactNode;
};

/** Read-only status: a span that takes no focus and announces only its label. */
export function StatusChip({
  status,
  children,
  ...props
}: StatusChipProps) {
  const definition = statusDefinitions[status];
  return (
    <Chip {...props} color={definition.color}>
      {definition.icon}
      {children ?? definition.label}
    </Chip>
  );
}

export const projectStatusDefinitions = {
  "준비 중": "pending",
  "진행 중": "progress",
  "검토 중": "review",
  완료: "success",
  보류: "paused",
  지연: "warning",
} as const;
export function ProjectStatusChip({
  value,
  size,
}: {
  value: string;
  size?: ChipProps["size"];
}) {
  const status =
    projectStatusDefinitions[value as keyof typeof projectStatusDefinitions];
  return status ? (
    <StatusChip status={status} size={size}>
      {value}
    </StatusChip>
  ) : (
    <Chip size={size}>{value}</Chip>
  );
}
