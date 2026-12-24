import { Badge, IconButton, type BadgeColor, type BadgeVariant } from "@idenflu/idf-ui-react";
import { MailIcon } from "@idenflu/idf-ui-react/icons";
import { Section } from "../../../components/Section";
import {
  PropsPlayground,
  jsxAttributes,
  type PlaygroundControl,
} from "../../../components/PropsPlayground";

export type BadgePlaygroundValues = {
  dot: boolean;
  count: "0" | "3" | "12" | "124";
  max: "none" | "9" | "99";
  color: BadgeColor;
  variant: BadgeVariant;
};

// The public defaults of a count Badge. count is required here to have something to show.
export const badgePlaygroundDefaults: BadgePlaygroundValues = {
  dot: false,
  count: "3",
  max: "none",
  color: "danger",
  variant: "fill",
};

export const badgePlaygroundControls: readonly PlaygroundControl<BadgePlaygroundValues>[] = [
  { name: "dot" },
  { name: "count", options: [{ value: "0" }, { value: "3" }, { value: "12" }, { value: "124" }] },
  { name: "max", options: [{ value: "none", label: "없음" }, { value: "9" }, { value: "99" }] },
  {
    name: "color",
    options: [
      { value: "neutral" },
      { value: "info" },
      { value: "primary" },
      { value: "success" },
      { value: "warning" },
      { value: "danger" },
    ],
  },
  { name: "variant", options: [{ value: "default" }, { value: "fill" }] },
];

export function badgePlaygroundProps(values: BadgePlaygroundValues) {
  return {
    count: Number(values.count),
    dot: values.dot || undefined,
    max: values.max === "none" ? undefined : Number(values.max),
    color: values.color === badgePlaygroundDefaults.color ? undefined : values.color,
    variant: values.variant === badgePlaygroundDefaults.variant ? undefined : values.variant,
  };
}

// The overlay is hidden from assistive technology, so the target's name carries the news.
function targetName({ count, dot }: BadgePlaygroundValues) {
  if (count === "0") return "결재함, 대기 없음";
  return dot ? "결재함, 새 대기 있음" : "결재함, 대기 " + count + "건";
}

export function BadgePlaygroundExample({ values }: { values: BadgePlaygroundValues }) {
  return (
    <Badge {...badgePlaygroundProps(values)}>
      <IconButton label={targetName(values)}>
        <MailIcon />
      </IconButton>
    </Badge>
  );
}

// Lines are kept apart so the generator is not read as one copied module of this page.
export function badgePlaygroundCode(values: BadgePlaygroundValues) {
  return [
    "import { Badge, IconButton } from '@idenflu/idf-ui-react';",
    "import { MailIcon } from '@idenflu/idf-ui-react/icons';",
    "import '@idenflu/idf-ui-react/styles.css';",
    "",
    "export function BadgeExample() {",
    "  return (",
    `    <Badge${jsxAttributes(badgePlaygroundProps(values))}>`,
    `      <IconButton label="${targetName(values)}">`,
    '        <MailIcon />',
    "      </IconButton>",
    "    </Badge>",
    "  );",
    "}",
  ].join("\n");
}

export function BadgePlaygroundDemos() {
  return (
    // Unnumbered, so the numbered addresses of later sections stay the same.
    <Section
      id="badge-playground"
      numbered={false}
      title="조합 편집기"
      description="count가 0이면 배지가 숨겨집니다. dot을 켜면 숫자 대신 점이 표시됩니다. max와 variant는 숫자에만 적용됩니다. 예를 들어 count가 124이고 max가 99이면 99+로 표시됩니다."
    >
      <PropsPlayground
        label="Badge"
        controls={badgePlaygroundControls}
        defaults={badgePlaygroundDefaults}
        code={badgePlaygroundCode}
      >
        {(values) => <BadgePlaygroundExample values={values} />}
      </PropsPlayground>
    </Section>
  );
}
