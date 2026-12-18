import * as React from "react";
import { Grid, Button, Chip, CodeBlock, Icon } from "@idenflu/idf-ui-react";
import { Section } from "../../../components/Section";
import { ExampleSource } from "../../../components/ExampleSource";
import completeExamples from "../../../dist/complete-examples.json";
import { APIReference, KeyboardReference } from "./api-reference";

const sizes = ["sm", "md", "lg"] as const;

const chipColors = [
  { color: "neutral", label: "기본" },
  { color: "primary", label: "강조" },
  { color: "secondary", label: "보조" },
  { color: "success", label: "성공" },
  { color: "warning", label: "주의" },
  { color: "danger", label: "위험" },
] as const;

function ChipColorExample({ color, label }: (typeof chipColors)[number]) {
  const [selected, setSelected] = React.useState(false);
  const [closableVisible, setClosableVisible] = React.useState(true);
  const focusPending = React.useRef(false);
  const focusAction = React.useCallback((button: HTMLButtonElement | null) => {
    if (button && focusPending.current) {
      focusPending.current = false;
      button.focus();
    }
  }, []);
  const toggleClosable = () => {
    focusPending.current = true;
    setClosableVisible((visible) => !visible);
  };

  return (
    <div
      className="site-example site-stack"
      role="group"
      aria-label={`${color} 칩 예제`}
    >
      <h3 className="site-example-title">
        {label}
        <span className="site-caption">{color}</span>
      </h3>
      <div className="site-row">
        <Chip color={color} aria-pressed={false} tabIndex={-1}>
          일반
        </Chip>
        <Chip color={color} aria-pressed={true} tabIndex={-1}>
          Pressed
        </Chip>
        <Chip
          color={color}
          aria-pressed={selected}
          onClick={() => setSelected((value) => !value)}
        >
          토글
        </Chip>
        {closableVisible ? (
          <Chip
            color={color}
            closable
            closeLabel={`${label} 칩 제거`}
            onClose={toggleClosable}
            ref={focusAction}
          >
            Closable
          </Chip>
        ) : (
          <Chip color={color} ref={focusAction} onClick={toggleClosable}>
            다시 표시
          </Chip>
        )}
      </div>
    </div>
  );
}

function ChipFilterDemo() {
  const [selected, setSelected] = React.useState<string[]>(["디자인"]);
  return (
    <>
      <div className="site-row" role="group" aria-label="분야 필터">
        {["디자인", "개발", "마케팅"].map((name) => (
          <Chip
            key={name}
            aria-pressed={selected.includes(name)}
            onClick={() =>
              setSelected((current) =>
                current.includes(name)
                  ? current.filter((item) => item !== name)
                  : [...current, name]
              )
            }
          >
            {name}
          </Chip>
        ))}
      </div>
      <p role="status" className="component-helper">
        {selected.length
          ? `선택: ${selected.join(", ")}`
          : "선택한 항목이 없습니다."}
      </p>
    </>
  );
}

function ChipSortDemo() {
  const [sortOrder, setSortOrder] = React.useState("최신순");
  return (
    <div className="site-row" role="group" aria-label="정렬 기준">
      {["최신순", "상태순"].map((order) => (
        <Chip
          key={order}
          aria-pressed={sortOrder === order}
          onClick={() => setSortOrder(order)}
        >
          {order}
        </Chip>
      ))}
    </div>
  );
}

function ChipShapeDemo() {
  const [squareSelected, setSquareSelected] = React.useState(false);
  const [roundSelected, setRoundSelected] = React.useState(false);
  return (
    <div className="site-row">
      <Chip
        aria-pressed={squareSelected}
        onClick={() => setSquareSelected((value) => !value)}
      >
        기본 선택
      </Chip>
      <Chip
        shape="pill"
        color="primary"
        aria-pressed={roundSelected}
        onClick={() => setRoundSelected((value) => !value)}
      >
        알약 선택
      </Chip>
    </div>
  );
}

function ChipColorDemo() {
  return (
    <Grid
      columns={{ base: 1, sm: 2, lg: 3 }}
      gap={24}
      alignItems="start"
      className="site-size-grid site-chip-palette"
    >
      {chipColors.map((item) => (
        <ChipColorExample key={item.color} {...item} />
      ))}
    </Grid>
  );
}

function ChipDisabledDemo() {
  return (
    <div className="site-row" role="group" aria-label="비활성 칩 예제">
      <Chip color="primary" disabled>
        비활성
      </Chip>
      <Chip color="primary" aria-pressed={true} disabled>
        Pressed 비활성
      </Chip>
      <Chip color="primary" closable disabled closeLabel="비활성 칩 제거">
        Closable 비활성
      </Chip>
    </div>
  );
}

function ChipSizeDemo() {
  const [previewSize, setPreviewSize] =
    React.useState<(typeof sizes)[number]>("md");
  return (
    <div className="site-row" role="group" aria-label="칩 크기">
      {sizes.map((size) => (
        <Chip
          key={size}
          className="site-size-chip"
          size={size}
          aria-pressed={previewSize === size}
          onClick={() => setPreviewSize(size)}
        >
          {size.toUpperCase()}
        </Chip>
      ))}
    </div>
  );
}

function ChipRecipientDemo() {
  const [recipients, setRecipients] = React.useState(["홍길동"]);
  const [recipient, setRecipient] = React.useState("");
  const recipientInput = React.useRef<HTMLInputElement>(null);
  const recipientId = React.useId();
  return (
    <form
      className="site-stack"
      onSubmit={(event) => {
        event.preventDefault();
        const name = recipient.trim();
        if (name) {
          setRecipients((current) =>
            current.includes(name) ? current : [...current, name]
          );
          setRecipient("");
        }
      }}
    >
      <label htmlFor={recipientId}>수신자</label>
      <div
        className="site-row"
        style={{
          minWidth: 0,
          padding: "var(--space-02)",
          border: "1px solid var(--control-border)",
          borderRadius: "var(--control-radius)",
          background: "var(--field-background)",
        }}
      >
        {recipients.map((name) => (
          <Chip
            key={name}
            shape="pill"
            closable
            closeLabel={`${name} 제거`}
            onClose={() => {
              setRecipients((current) =>
                current.filter((item) => item !== name)
              );
              recipientInput.current?.focus();
            }}
          >
            {name}
          </Chip>
        ))}
        <input
          id={recipientId}
          ref={recipientInput}
          value={recipient}
          onChange={(event) => setRecipient(event.target.value)}
          style={{
            flex: "1 1 8rem",
            minWidth: 0,
            border: 0,
            background: "transparent",
            color: "var(--text)",
            font: "inherit",
          }}
        />
      </div>
      <div className="site-row">
        <Button type="submit" variant="outline" disabled={!recipient.trim()}>
          추가
        </Button>
        <Button
          variant="outline"
          onClick={() => {
            setRecipients(["홍길동"]);
            setRecipient("");
          }}
        >
          초기화
        </Button>
      </div>
    </form>
  );
}

function ChipIconDemo() {
  const [iconSelected, setIconSelected] = React.useState(false);
  const [componentSelected, setComponentSelected] = React.useState(false);
  return (
    <div className="site-row">
      <Chip
        aria-pressed={iconSelected}
        onClick={() => setIconSelected(!iconSelected)}
      >
        <Icon name="calendar" />
        일정 필터
      </Chip>
      <Chip
        aria-pressed={componentSelected}
        onClick={() => setComponentSelected(!componentSelected)}
      >
        <Icon name="grid" />
        컴포넌트
      </Chip>
    </div>
  );
}

// The docs page and the complete example render the same sections in this order.
const chipSections = [
  {
    key: "filter",
    title: "선택 칩",
    description:
      "디자인, 개발, 마케팅 필터를 각각 켜고 끌 수 있습니다. Enter와 Space로도 동작합니다.",
    Demo: ChipFilterDemo,
  },
  {
    key: "sort",
    title: "정렬 칩",
    description: "최신순과 상태순 중 하나를 선택합니다.",
    Demo: ChipSortDemo,
  },
  {
    key: "shape",
    title: "모서리 스타일",
    description:
      '기본 shape="rounded"는 --control-radius를 따르고, shape="pill"은 양끝을 둥글게 합니다.',
    Demo: ChipShapeDemo,
  },
  {
    key: "color",
    title: "색상",
    description:
      "색상마다 일반 고정, Pressed 고정, 토글, Closable 상태를 비교할 수 있습니다.",
    Demo: ChipColorDemo,
  },
  {
    key: "disabled",
    title: "비활성화",
    description: "일반 칩, 선택된 칩, X가 있는 칩의 비활성 상태를 비교합니다.",
    Demo: ChipDisabledDemo,
  },
  {
    key: "size",
    title: "사이즈",
    description: "SM, MD, LG의 기본 높이는 각각 20px, 24px, 28px입니다.",
    Demo: ChipSizeDemo,
  },
  {
    key: "recipients",
    title: "삭제 가능한 칩",
    description:
      "수신자 이름을 입력하고 Enter로 추가합니다. 칩의 X를 눌러 제거할 수 있습니다.",
    Demo: ChipRecipientDemo,
  },
  {
    key: "icon",
    title: "아이콘이 있는 칩",
    description: "아이콘은 분류의 의미를 보조하며 칩은 선택 상태를 유지합니다.",
    Demo: ChipIconDemo,
  },
] as const;

export function ChipDemos() {
  return (
    <>
      {chipSections.map(({ key, title, description, Demo }) => (
        <Section key={key} title={title} description={description}>
          <Demo />
        </Section>
      ))}
    </>
  );
}

export function ChipsPage() {
  return <>
    {chipSections.map(({ key, title, description, Demo }) => (
      <Section key={key} title={title} description={description}>
        <Demo />
        <CodeBlock code={chipCode[key]} language="tsx" copy aria-label={`${title} 코드`} />
      </Section>
    ))}
    <ExampleSource id="doc-components-chips-section-9" code={completeExamples["components/chips"]} />
    <Section id="chips-usage" title="사용 기준" description="Chip은 누르면 바로 적용되는 선택, 필터, 입력값 삭제에 사용하는 작은 버튼입니다.">
      <ul className="site-stack">
        <li>표시만 하는 상태나 분류는 Badge를 사용합니다.</li>
        <li>선택 상태는 aria-pressed로 전달하고, 관련 칩을 role="group"과 aria-label로 묶습니다.</li>
        <li>폼으로 제출할 하나의 값을 고를 때는 Segmented나 Radio를 사용합니다.</li>
        <li>삭제 가능한 칩은 X 버튼만 포커스를 받습니다. closeLabel에 항목과 동작을 함께 적고, 제거한 뒤 이어서 입력할 곳으로 포커스를 옮깁니다.</li>
      </ul>
    </Section>
    <APIReference />
    <KeyboardReference />
  </>;
}

const chipCode: Record<(typeof chipSections)[number]["key"], string> = {
  filter: `import { useState } from 'react';
import { Box, Chip } from '@idenflu/idf-ui-react';
import '@idenflu/idf-ui-react/styles.css';

const fields = ['디자인', '개발', '마케팅'];

export function ChipFilterExample() {
  const [selected, setSelected] = useState(['디자인']);
  return <Box display="grid" gap="var(--space-02)">
    <Box role="group" aria-label="분야 필터" display="flex" flexWrap="wrap" gap="var(--space-02)">
      {fields.map(name => (
        <Chip
          key={name}
          aria-pressed={selected.includes(name)}
          onClick={() => setSelected(current => current.includes(name)
            ? current.filter(item => item !== name)
            : [...current, name])}
        >
          {name}
        </Chip>
      ))}
    </Box>
    <p role="status">
      {selected.length ? '선택: ' + selected.join(', ') : '선택한 항목이 없습니다.'}
    </p>
  </Box>;
}`,
  sort: `import { useState } from 'react';
import { Box, Chip } from '@idenflu/idf-ui-react';
import '@idenflu/idf-ui-react/styles.css';

export function ChipSortExample() {
  const [sortOrder, setSortOrder] = useState('최신순');
  return <Box role="group" aria-label="정렬 기준" display="flex" flexWrap="wrap" gap="var(--space-02)">
    {['최신순', '상태순'].map(order => (
      <Chip key={order} aria-pressed={sortOrder === order} onClick={() => setSortOrder(order)}>
        {order}
      </Chip>
    ))}
  </Box>;
}`,
  shape: `import { Chip } from "@idenflu/idf-ui-react";

<Chip aria-pressed={false}>기본 선택</Chip>
<Chip shape="pill" color="primary" aria-pressed={false}>알약 선택</Chip>`,
  color: `import { useState } from 'react';
import { Box, Chip, type ChipProps } from '@idenflu/idf-ui-react';
import '@idenflu/idf-ui-react/styles.css';

const colors: NonNullable<ChipProps['color']>[] = [
  'neutral', 'primary', 'secondary', 'success', 'warning', 'danger',
];

export function ChipColorExample() {
  const [pressed, setPressed] = useState<string[]>([]);
  const [removed, setRemoved] = useState<string[]>([]);
  const toggle = (color: string) => setPressed(current => current.includes(color)
    ? current.filter(item => item !== color)
    : [...current, color]);
  return <Box display="grid" gap="var(--space-04)">
    {colors.map(color => (
      <Box key={color} role="group" aria-label={color + ' 칩'} display="flex" flexWrap="wrap" gap="var(--space-02)">
        <Chip color={color} aria-pressed={pressed.includes(color)} onClick={() => toggle(color)}>
          토글
        </Chip>
        {!removed.includes(color) && (
          <Chip
            color={color}
            closable
            closeLabel={color + ' 칩 제거'}
            onClose={() => setRemoved(current => [...current, color])}
          >
            Closable
          </Chip>
        )}
      </Box>
    ))}
  </Box>;
}`,
  disabled: `import { Chip } from "@idenflu/idf-ui-react";

<Chip color="primary" disabled>비활성</Chip>
<Chip color="primary" aria-pressed={true} disabled>Pressed 비활성</Chip>
<Chip color="primary" closable disabled closeLabel="비활성 칩 제거">Closable 비활성</Chip>`,
  size: `import { Chip } from "@idenflu/idf-ui-react";

<Chip size="sm">SM</Chip>
<Chip size="md">MD</Chip>
<Chip size="lg">LG</Chip>`,
  recipients: `import { useId, useRef, useState } from 'react';
import { Box, Button, Chip } from '@idenflu/idf-ui-react';
import '@idenflu/idf-ui-react/styles.css';

export function RecipientChipsExample() {
  const [recipients, setRecipients] = useState(['홍길동']);
  const [recipient, setRecipient] = useState('');
  const input = useRef<HTMLInputElement>(null);
  const inputId = useId();
  return <Box
    as="form"
    display="grid"
    gap="var(--space-04)"
    onSubmit={event => {
      event.preventDefault();
      const name = recipient.trim();
      if (!name) return;
      setRecipients(current => current.includes(name) ? current : [...current, name]);
      setRecipient('');
    }}
  >
    <label htmlFor={inputId}>수신자</label>
    <Box
      display="flex"
      flexWrap="wrap"
      alignItems="center"
      gap="var(--space-02)"
      padding="var(--space-02)"
      border="1px solid var(--control-border)"
      borderRadius="var(--control-radius)"
      backgroundColor="var(--field-background)"
    >
      {recipients.map(name => (
        <Chip
          key={name}
          shape="pill"
          closable
          closeLabel={name + ' 제거'}
          onClose={() => {
            setRecipients(current => current.filter(item => item !== name));
            input.current?.focus();
          }}
        >
          {name}
        </Chip>
      ))}
      <input
        id={inputId}
        ref={input}
        value={recipient}
        onChange={event => setRecipient(event.target.value)}
        style={{ flex: '1 1 8rem', minWidth: 0, border: 0, background: 'transparent', color: 'var(--text)', font: 'inherit' }}
      />
    </Box>
    <div>
      <Button type="submit" variant="outline" disabled={!recipient.trim()}>추가</Button>
    </div>
  </Box>;
}`,
  icon: `import { Chip, Icon } from "@idenflu/idf-ui-react";

<Chip aria-pressed={false}>
  <Icon name="calendar" />
  일정 필터
</Chip>
<Chip aria-pressed={false}>
  <Icon name="grid" />
  컴포넌트
</Chip>`,
};
