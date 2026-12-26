import * as React from "react";
import { Box, Button, Tabs, TextField, type TabOption, type TabsProps } from "@idenflu/idf-ui-react";
import { Section } from "../../../components/Section";
import {
  PropsPlayground,
  jsxAttributes,
  type PlaygroundControl,
} from "../../../components/PropsPlayground";
import { sizes } from "../control-sizes";

export type TabsPlaygroundValues = {
  orientation: NonNullable<TabsProps["orientation"]>;
  size: NonNullable<TabsProps["size"]>;
  /** Eight tabs are wider than the preview, so the list scrolls. */
  count: "3" | "8";
  closable: boolean;
  /** Disables the third tab. */
  disabledTab: boolean;
  showScrollButtons: boolean;
  showAllTabsButton: boolean;
  menuItems: boolean;
};

// The public defaults of Tabs. The first tab is fixed, so every closing leaves one.
export const tabsPlaygroundDefaults: TabsPlaygroundValues = {
  orientation: "horizontal",
  size: "md",
  count: "3",
  closable: false,
  disabledTab: false,
  showScrollButtons: true,
  showAllTabsButton: true,
  menuItems: false,
};

const horizontal = { name: "orientation", values: ["horizontal"] } as const;

export const tabsPlaygroundControls: readonly PlaygroundControl<TabsPlaygroundValues>[] = [
  { name: "orientation", options: [{ value: "horizontal" }, { value: "vertical" }] },
  { name: "size", options: sizes.map((value) => ({ value })) },
  { name: "count", label: "탭 수", options: [{ value: "3", label: "3개" }, { value: "8", label: "8개(가로 넘침)" }] },
  { name: "closable", label: "탭 닫기" },
  { name: "disabledTab", label: "비활성 탭" },
  { name: "showScrollButtons", belongsTo: horizontal },
  { name: "showAllTabsButton", belongsTo: horizontal },
  { name: "menuItems", label: "전체 탭 메뉴에 작업 추가", belongsTo: horizontal },
];

export function tabsPlaygroundProps(values: TabsPlaygroundValues) {
  return {
    orientation: values.orientation === tabsPlaygroundDefaults.orientation ? undefined : values.orientation,
    size: values.size === tabsPlaygroundDefaults.size ? undefined : values.size,
    showScrollButtons: values.showScrollButtons ? undefined : false,
    showAllTabsButton: values.showAllTabsButton ? undefined : false,
  };
}

// The copied code writes the same names.
export const tabsPlaygroundNames = ["홈", "주문 목록", "재고 현황", "거래처", "정산 내역", "배송 조회", "고객 문의", "환경설정"];

function TabsState({ values }: { values: TabsPlaygroundValues }) {
  const allNames = tabsPlaygroundNames.slice(0, Number(values.count));
  const [names, setNames] = React.useState(allNames);
  const [selected, setSelected] = React.useState("주문 목록");
  const [message, setMessage] = React.useState("");
  const close = (closing: string[]) => {
    const next = names.filter((name) => !closing.includes(name));
    // Closing the selected tab moves to the one before it.
    if (closing.includes(selected)) setSelected(next[Math.max(0, next.indexOf(names[names.indexOf(selected) - 1]))]);
    setNames(next);
  };
  const items: TabOption[] = (values.closable ? names : allNames).map((name) => ({
    value: name,
    label: name,
    disabled: values.disabledTab && name === "재고 현황",
    closable: values.closable && name !== "홈",
    content: (
      <Box paddingBlock="var(--ids-space-04)" maxWidth="20rem">
        <TextField label={`${name} 메모`} />
      </Box>
    ),
  }));
  return (
    <Box display="grid" gap="var(--ids-space-02)" width="100%" minWidth={0}>
      <Tabs
        label="업무 화면"
        {...tabsPlaygroundProps(values)}
        items={items}
        value={selected}
        onValueChange={setSelected}
        onClose={values.closable ? (name) => close([name]) : undefined}
        onCloseMany={values.closable ? close : undefined}
        menuItems={values.menuItems ? [{
          value: "refresh",
          label: "현재 탭 새로 고침",
          onSelect: (name) => setMessage(`${name} 탭을 새로 고쳤습니다.`),
        }] : undefined}
      />
      {values.menuItems && <span role="status">{message}</span>}
      {values.closable && (
        <Button variant="outline" size="sm" onClick={() => setNames(allNames)}>닫은 탭 다시 열기</Button>
      )}
    </Box>
  );
}

/** The preview. tabsPlaygroundCode writes the same component for the same values. */
export function TabsPlaygroundExample({ values }: { values: TabsPlaygroundValues }) {
  // Another number of tabs starts over; the other props keep the selection and the memos.
  return <TabsState key={values.count} values={values} />;
}

// Lines are kept apart so the generator is not read as one copied module of this page.
export function tabsPlaygroundCode(values: TabsPlaygroundValues) {
  const { closable, disabledTab, menuItems } = values;
  return [
    "import { useState } from 'react';",
    `import { Box, ${closable ? "Button, " : ""}Tabs, TextField, type TabOption } from '@idenflu/idf-ui-react';`,
    "import '@idenflu/idf-ui-react/styles.css';",
    "",
    `const allNames = [${tabsPlaygroundNames.slice(0, Number(values.count)).map((name) => `'${name}'`).join(", ")}];`,
    "",
    "export function TabsExample() {",
    ...(closable ? ["  const [names, setNames] = useState(allNames);"] : []),
    "  const [selected, setSelected] = useState('주문 목록');",
    ...(menuItems ? ["  const [message, setMessage] = useState('');"] : []),
    ...(closable
      ? [
          "  const close = (closing: string[]) => {",
          "    const next = names.filter((name) => !closing.includes(name));",
          "    // 선택한 탭을 닫으면 바로 앞 탭으로 이동합니다.",
          "    if (closing.includes(selected)) setSelected(next[Math.max(0, next.indexOf(names[names.indexOf(selected) - 1]))]);",
          "    setNames(next);",
          "  };",
        ]
      : []),
    `  const items: TabOption[] = ${closable ? "names" : "allNames"}.map((name) => ({`,
    "    value: name,",
    "    label: name,",
    ...(disabledTab ? ["    disabled: name === '재고 현황',"] : []),
    ...(closable ? ["    closable: name !== '홈',"] : []),
    "    content: (",
    '      <Box paddingBlock="var(--ids-space-04)" maxWidth="20rem">',
    "        <TextField label={`${name} 메모`} />",
    "      </Box>",
    "    ),",
    "  }));",
    "",
    "  return (",
    '    <Box display="grid" gap="var(--ids-space-02)" width="100%" minWidth={0}>',
    "      <Tabs",
    `        label="업무 화면"${jsxAttributes(tabsPlaygroundProps(values))}`,
    "        items={items}",
    "        value={selected}",
    "        onValueChange={setSelected}",
    ...(closable ? ["        onClose={(name) => close([name])}", "        onCloseMany={close}"] : []),
    ...(menuItems
      ? [
          "        menuItems={[{",
          "          value: 'refresh',",
          "          label: '현재 탭 새로 고침',",
          "          onSelect: (name) => setMessage(`${name} 탭을 새로 고쳤습니다.`),",
          "        }]}",
        ]
      : []),
    "      />",
    ...(menuItems ? ['      <span role="status">{message}</span>'] : []),
    ...(closable ? ['      <Button variant="outline" size="sm" onClick={() => setNames(allNames)}>닫은 탭 다시 열기</Button>'] : []),
    "    </Box>",
    "  );",
    "}",
  ].join("\n");
}

export function TabsPlaygroundDemos() {
  return (
    // Unnumbered, so the numbered addresses of later sections stay the same.
    <Section
      id="tabs-playground"
      numbered={false}
      title="조합 편집기"
      description="방향과 크기, 탭 수를 바꿉니다. 8개를 고르면 가로 목록이 넘쳐 이동 버튼과 전체 탭 버튼이 나타납니다. 메모를 입력하고 다른 탭에 다녀와도 내용이 남아 있으며, 탭 닫기를 켜면 Delete 키와 전체 탭 메뉴에서도 닫을 수 있습니다."
    >
      <PropsPlayground
        label="Tabs"
        minPreviewWidth={224}
        controls={tabsPlaygroundControls}
        defaults={tabsPlaygroundDefaults}
        code={tabsPlaygroundCode}
      >
        {(values) => <TabsPlaygroundExample values={values} />}
      </PropsPlayground>
    </Section>
  );
}
