import type { ElementType } from "react";
import { BarsSpinner, Box, DotsSpinner, DualRingSpinner, RingSpinner, type SpinnerProps } from "@idenflu/idf-ui-react";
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
  arcLength: string;
  count: string;
  dotSize: string;
  barWidth: string;
  gap: string;
  radius: string;
  animation: "pulse" | "bounce";
};

export const spinnerPlaygroundDefaults: SpinnerPlaygroundValues = {
  variant: "ring",
  size: "md",
  color: "primary",
  speed: "1000",
  delay: "0",
  thickness: "auto",
  track: "auto",
  arcLength: "68",
  count: "3",
  dotSize: "auto",
  barWidth: "auto",
  gap: "auto",
  radius: "auto",
  animation: "pulse",
};

const shapes: Record<SpinnerPlaygroundValues["variant"], { name: string; component: ElementType }> = {
  ring: { name: "RingSpinner", component: RingSpinner },
  dual: { name: "DualRingSpinner", component: DualRingSpinner },
  dots: { name: "DotsSpinner", component: DotsSpinner },
  bars: { name: "BarsSpinner", component: BarsSpinner },
};

const optionOf = (...values: SpinnerPlaygroundValues["variant"][]) => ({ name: "variant" as const, values });

export const spinnerPlaygroundControls: readonly PlaygroundControl<SpinnerPlaygroundValues>[] = [
  // Shared links use the names and values of Spinner's variant prop.
  { name: "variant", label: "모양", options: [
    { value: "ring", label: "링" },
    { value: "dual", label: "듀얼 링" },
    { value: "dots", label: "도트" },
    { value: "bars", label: "막대" },
  ] },
  { name: "size", options: [{ value: "sm" }, { value: "md" }, { value: "lg" }, { value: "xl" }] },
  { name: "color", options: [
    { value: "primary", label: "기본" },
    { value: "neutral", label: "중립" },
    { value: "inverse", label: "반전" },
    { value: "inherit", label: "글자색" },
  ] },
  { name: "speed", label: "speed (ms)", options: [{ value: "700" }, { value: "1000" }, { value: "1500" }] },
  { name: "delay", label: "delay (ms)", options: [{ value: "0" }, { value: "200" }, { value: "500" }] },
  { name: "thickness", label: "thickness (px)", options: [{ value: "auto" }, { value: "2" }, { value: "3" }, { value: "4" }], belongsTo: optionOf("ring", "dual") },
  { name: "track", options: [{ value: "auto" }, { value: "on" }, { value: "off" }], belongsTo: optionOf("ring", "dual") },
  { name: "arcLength", label: "arcLength (%)", options: [{ value: "30" }, { value: "50" }, { value: "68" }, { value: "80" }], belongsTo: optionOf("ring") },
  { name: "count", options: [{ value: "2" }, { value: "3" }, { value: "5" }, { value: "8" }], belongsTo: optionOf("dots", "bars") },
  { name: "dotSize", label: "dotSize (px)", options: [{ value: "auto" }, { value: "3" }, { value: "5" }, { value: "8" }], belongsTo: optionOf("dots") },
  { name: "barWidth", label: "barWidth (px)", options: [{ value: "auto" }, { value: "2" }, { value: "5" }, { value: "8" }], belongsTo: optionOf("bars") },
  { name: "gap", label: "gap (px)", options: [{ value: "auto" }, { value: "2" }, { value: "4" }, { value: "8" }], belongsTo: optionOf("dual", "dots", "bars") },
  { name: "radius", label: "radius (px)", options: [{ value: "auto" }, { value: "0" }, { value: "1" }], belongsTo: optionOf("bars") },
  { name: "animation", options: [{ value: "pulse" }, { value: "bounce" }], belongsTo: optionOf("dots") },
];

/** Options of the chosen shape only; a value left at its default stays out of the code. */
function shapeProps(values: SpinnerPlaygroundValues) {
  const number = (name: "thickness" | "arcLength" | "count" | "dotSize" | "barWidth" | "gap" | "radius") =>
    values[name] === spinnerPlaygroundDefaults[name] ? undefined : Number(values[name]);
  const showTrack = values.track === "on";
  const circle = {
    thickness: number("thickness"),
    track: values.track === "auto" || showTrack === (values.variant === "ring") ? undefined : showTrack,
  };
  switch (values.variant) {
    case "ring":
      return { ...circle, arcLength: number("arcLength") };
    case "dual":
      return { ...circle, gap: number("gap") };
    case "dots":
      return {
        count: number("count"),
        dotSize: number("dotSize"),
        gap: number("gap"),
        animation: values.animation === "pulse" ? undefined : values.animation,
      };
    case "bars":
      return { count: number("count"), barWidth: number("barWidth"), gap: number("gap"), radius: number("radius") };
  }
}

function spinnerPlaygroundProps(values: SpinnerPlaygroundValues) {
  const defaults = spinnerPlaygroundDefaults;
  return {
    size: values.size === defaults.size ? undefined : values.size,
    color: values.color === defaults.color ? undefined : values.color,
    speed: values.speed === defaults.speed ? undefined : Number(values.speed),
    delay: values.delay === defaults.delay ? undefined : Number(values.delay),
    ...shapeProps(values),
    label: "주문 조회 중",
  };
}

function background(values: SpinnerPlaygroundValues) {
  return {
    display: "flex" as const,
    justifyContent: "center" as const,
    alignItems: "center" as const,
    padding: "var(--ids-space-05)",
    backgroundColor: values.color === "inverse" ? "var(--ids-surface-inverse)" : undefined,
    color: values.color === "inherit" ? "var(--ids-text-secondary)" : undefined,
  };
}

export function SpinnerPlaygroundExample({ values }: { values: SpinnerPlaygroundValues }) {
  const Shape = shapes[values.variant].component;
  return (
    <Box {...background(values)}>
      <Shape key={values.delay} {...spinnerPlaygroundProps(values)} />
    </Box>
  );
}

export function spinnerPlaygroundCode(values: SpinnerPlaygroundValues) {
  const { name } = shapes[values.variant];
  return [
    `import { ${["Box", name].sort().join(", ")} } from '@idenflu/idf-ui-react';`,
    "import '@idenflu/idf-ui-react/styles.css';",
    "",
    "export function SpinnerExample() {",
    "  return (",
    '    <Box' + jsxAttributes(background(values)) + '>',
    `      <${name}` + jsxAttributes(spinnerPlaygroundProps(values)) + ' />',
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
      description="모양을 고르면 그 모양에서 쓸 수 있는 속성만 표시합니다. 모양을 바꾸면 이전 모양의 속성은 기본값으로 돌아갑니다. 크기별 최댓값을 넘는 값은 최댓값으로 표시합니다. delay를 바꾸면 표시 전 대기 시간을 다시 확인할 수 있습니다."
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
