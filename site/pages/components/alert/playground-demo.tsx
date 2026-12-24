import { Alert, AlertDescription, AlertTitle, Box, type AlertSeverity, type AlertVariant } from "@idenflu/idf-ui-react";
import { BellIcon } from "@idenflu/idf-ui-react/icons";
import { Section } from "../../../components/Section";
import {
  PropsPlayground,
  jsxAttributes,
  type PlaygroundControl,
} from "../../../components/PropsPlayground";

export type AlertPlaygroundValues = {
  severity: AlertSeverity;
  variant: AlertVariant;
  icon: "default" | "custom" | "none";
};

// The public defaults of Alert. An omitted icon follows the severity.
export const alertPlaygroundDefaults: AlertPlaygroundValues = {
  severity: "info",
  variant: "default",
  icon: "default",
};

export const alertPlaygroundControls: readonly PlaygroundControl<AlertPlaygroundValues>[] = [
  { name: "severity", options: [{ value: "info" }, { value: "success" }, { value: "warning" }, { value: "danger" }] },
  { name: "variant", options: [{ value: "default" }, { value: "outline" }] },
  {
    name: "icon",
    options: [
      { value: "default", label: "기본" },
      { value: "custom", label: "교체" },
      { value: "none", label: "숨김" },
    ],
  },
];

export function alertPlaygroundProps(values: AlertPlaygroundValues) {
  return {
    severity: values.severity === alertPlaygroundDefaults.severity ? undefined : values.severity,
    variant: values.variant === alertPlaygroundDefaults.variant ? undefined : values.variant,
  };
}

export function AlertPlaygroundExample({ values }: { values: AlertPlaygroundValues }) {
  return (
    <Box width="100%" maxWidth="24rem">
      <Alert
        {...alertPlaygroundProps(values)}
        icon={values.icon === "custom" ? <BellIcon /> : values.icon === "none" ? null : undefined}
      >
        <AlertTitle>시스템 점검</AlertTitle>
        <AlertDescription>오늘 22시에 점검을 시작합니다.</AlertDescription>
      </Alert>
    </Box>
  );
}

// Lines are kept apart so the generator is not read as one copied module of this page.
export function alertPlaygroundCode(values: AlertPlaygroundValues) {
  const icon = values.icon === "custom" ? ' icon={<BellIcon />}' : values.icon === "none" ? " icon={null}" : "";
  const names = ["Alert", "AlertDescription", "AlertTitle", "Box"];
  return [
    `import { ${names.join(", ")} } from '@idenflu/idf-ui-react';`,
    ...(values.icon === "custom" ? ["import { BellIcon } from '@idenflu/idf-ui-react/icons';"] : []),
    "import '@idenflu/idf-ui-react/styles.css';",
    "",
    "export function AlertExample() {",
    "  return (",
    '    <Box width="100%" maxWidth="24rem">',
    `      <Alert${jsxAttributes(alertPlaygroundProps(values))}${icon}>`,
    "        <AlertTitle>시스템 점검</AlertTitle>",
    "        <AlertDescription>오늘 22시에 점검을 시작합니다.</AlertDescription>",
    "      </Alert>",
    "    </Box>",
    "  );",
    "}",
  ].join("\n");
}

export function AlertPlaygroundDemos() {
  return (
    // Unnumbered, so the numbered addresses of later sections stay the same.
    <Section
      id="alert-playground"
      numbered={false}
      title="조합 편집기"
      description="심각도, 외형과 아이콘을 바꿉니다. 아이콘을 지정하지 않으면 심각도에 맞는 아이콘을 표시합니다."
    >
      <PropsPlayground
        label="Alert"
        controls={alertPlaygroundControls}
        defaults={alertPlaygroundDefaults}
        code={alertPlaygroundCode}
      >
        {(values) => <AlertPlaygroundExample values={values} />}
      </PropsPlayground>
    </Section>
  );
}
