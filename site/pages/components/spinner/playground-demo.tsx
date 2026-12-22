import { Box, Spinner, type SpinnerProps } from "@idenflu/idf-ui-react";
import { Section } from "../../../components/Section";
import {
  PropsPlayground,
  jsxAttributes,
  type PlaygroundControl,
} from "../../../components/PropsPlayground";

type SpinnerPlaygroundValues = Required<Pick<SpinnerProps, "variant" | "size" | "color">> & {
  speed: string;
  delay: string;
  thickness: string;
  track: "auto" | "on" | "off";
};

export const spinnerPlaygroundDefaults: SpinnerPlaygroundValues = {
  variant: "ring",
  size: "md",
  color: "primary",
  speed: "1000",
  delay: "0",
  thickness: "auto",
  track: "auto",
};

export const spinnerPlaygroundControls: readonly PlaygroundControl<SpinnerPlaygroundValues>[] = [
  { name: "variant", options: [{ value: "ring" }, { value: "dual" }, { value: "dots" }, { value: "bars" }] },
  { name: "size", options: [{ value: "sm" }, { value: "md" }, { value: "lg" }, { value: "xl" }] },
  { name: "color", options: [
    { value: "primary", label: "기본" },
    { value: "neutral", label: "중립" },
    { value: "inverse", label: "반전" },
    { value: "inherit", label: "글자색" },
  ] },
  { name: "speed", label: "speed (ms)", options: [{ value: "700" }, { value: "1000" }, { value: "1500" }] },
  { name: "delay", label: "delay (ms)", options: [{ value: "0" }, { value: "200" }, { value: "500" }] },
  { name: "thickness", label: "thickness (px)", options: [{ value: "auto" }, { value: "2" }, { value: "3" }, { value: "4" }] },
  { name: "track", options: [{ value: "auto" }, { value: "on" }, { value: "off" }] },
];

function spinnerPlaygroundProps(values: SpinnerPlaygroundValues) {
  const defaults = spinnerPlaygroundDefaults;
  const circular = values.variant === "ring" || values.variant === "dual";
  const showTrack = values.track === "on";
  return {
    variant: values.variant === defaults.variant ? undefined : values.variant,
    size: values.size === defaults.size ? undefined : values.size,
    color: values.color === defaults.color ? undefined : values.color,
    speed: values.speed === defaults.speed ? undefined : Number(values.speed),
    delay: values.delay === defaults.delay ? undefined : Number(values.delay),
    thickness: circular && values.thickness !== "auto" ? Number(values.thickness) : undefined,
    track: circular && values.track !== "auto" && showTrack !== (values.variant === "ring") ? showTrack : undefined,
    label: "주문 조회 중",
  };
}

function background(values: SpinnerPlaygroundValues) {
  return {
    display: "flex" as const,
    justifyContent: "center" as const,
    alignItems: "center" as const,
    padding: "var(--space-05)",
    backgroundColor: values.color === "inverse" ? "var(--surface-inverse)" : undefined,
    color: values.color === "inherit" ? "var(--text-secondary)" : undefined,
  };
}

export function SpinnerPlaygroundExample({ values }: { values: SpinnerPlaygroundValues }) {
  return (
    <Box {...background(values)}>
      <Spinner key={values.delay} {...spinnerPlaygroundProps(values)} />
    </Box>
  );
}

export function spinnerPlaygroundCode(values: SpinnerPlaygroundValues) {
  return [
    "import { Box, Spinner } from '@idenflu/idf-ui-react';",
    "import '@idenflu/idf-ui-react/styles.css';",
    "",
    "export function SpinnerExample() {",
    "  return (",
    '    <Box' + jsxAttributes(background(values)) + '>',
    '      <Spinner' + jsxAttributes(spinnerPlaygroundProps(values)) + ' />',
    "    </Box>",
    "  );",
    "}",
  ].join("\n");
}

export function SpinnerPlaygroundDemos() {
  return (
    <Section
      id="spinner-playground"
      numbered={false}
      title="조합 편집기"
      description="모양과 속도를 바꾸면 미리보기와 코드가 함께 바뀝니다. delay를 바꾸면 표시 전 대기 시간을 다시 확인할 수 있습니다. 선 두께와 배경 원은 ring과 dual에만 적용됩니다."
    >
      <PropsPlayground
        label="Spinner"
        controls={spinnerPlaygroundControls}
        defaults={spinnerPlaygroundDefaults}
        code={spinnerPlaygroundCode}
      >
        {(values) => <SpinnerPlaygroundExample values={values} />}
      </PropsPlayground>
    </Section>
  );
}
