import { Link, Text, type LinkProps } from "@idenflu/idf-ui-react";
import { Section } from "../../../components/Section";
import {
  PropsPlayground,
  jsxAttributes,
  type PlaygroundControl,
} from "../../../components/PropsPlayground";

export type LinkPlaygroundValues = {
  color: NonNullable<LinkProps["color"]>;
  underline: NonNullable<LinkProps["underline"]>;
  target: "_self" | "_blank";
  /** An omitted value follows target. */
  showExternalIcon: "auto" | "on" | "off";
};

// The public defaults of Link. An omitted target opens the same tab.
export const linkPlaygroundDefaults: LinkPlaygroundValues = {
  color: "accent",
  underline: "always",
  target: "_self",
  showExternalIcon: "auto",
};

export const linkPlaygroundControls: readonly PlaygroundControl<LinkPlaygroundValues>[] = [
  { name: "color", options: [{ value: "accent" }, { value: "inherit" }] },
  { name: "underline", options: [{ value: "always" }, { value: "hover" }] },
  { name: "target", options: [{ value: "_self" }, { value: "_blank" }] },
  {
    name: "showExternalIcon",
    options: [
      { value: "auto", label: "자동" },
      { value: "on", label: "표시" },
      { value: "off", label: "숨김" },
    ],
  },
];

export function linkPlaygroundProps(values: LinkPlaygroundValues) {
  return {
    color: values.color === linkPlaygroundDefaults.color ? undefined : values.color,
    underline: values.underline === linkPlaygroundDefaults.underline ? undefined : values.underline,
    target: values.target === linkPlaygroundDefaults.target ? undefined : values.target,
    showExternalIcon: values.showExternalIcon === "auto" ? undefined : values.showExternalIcon === "on",
  };
}

export function LinkPlaygroundExample({ values }: { values: LinkPlaygroundValues }) {
  return (
    <Text as="p">
      승인하기 전에 <Link href="#/patterns/save-form" {...linkPlaygroundProps(values)}>정산 기준</Link>을 확인하세요.
    </Text>
  );
}

// Lines are kept apart so the generator is not read as one copied module of this page.
export function linkPlaygroundCode(values: LinkPlaygroundValues) {
  return [
    "import { Link, Text } from '@idenflu/idf-ui-react';",
    "import '@idenflu/idf-ui-react/styles.css';",
    "",
    "export function LinkExample() {",
    "  return (",
    '    <Text as="p">',
    `      승인하기 전에 <Link href="#/patterns/save-form"${jsxAttributes(linkPlaygroundProps(values))}>정산 기준</Link>을 확인하세요.`,
    "    </Text>",
    "  );",
    "}",
  ].join("\n");
}

export function LinkPlaygroundDemos() {
  return (
    <Section
      id="link-playground"
      numbered={false}
      title="조합 편집기"
      description="글자색과 밑줄, 여는 곳을 바꿉니다. showExternalIcon이 자동이면 target이 _blank일 때만 아이콘을 표시합니다."
    >
      <PropsPlayground
        label="Link"
        controls={linkPlaygroundControls}
        defaults={linkPlaygroundDefaults}
        code={linkPlaygroundCode}
      >
        {(values) => <LinkPlaygroundExample values={values} />}
      </PropsPlayground>
    </Section>
  );
}
