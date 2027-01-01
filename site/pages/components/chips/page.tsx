import * as React from "react";
import {
  Grid,
  Button,
  Chip,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHeader,
  TableHeaderCell,
  TableRow,
} from "@idenflu/idf-ui-react";
import { CalendarIcon, GridIcon } from "@idenflu/idf-ui-react/icons";
import { ExampleFrame } from "../../../components/ExampleFrame";
import { Section } from "../../../components/Section";
import { ExampleSource } from "../../../components/ExampleSource";
import completeExamples from "../../../dist/complete-examples.json";
import { StatusChip } from "../../../status-definitions";
import { APIReference, KeyboardReference, StyleReference } from "./api-reference";
import { ChipPlaygroundDemos } from "./playground-demo";

const sizes = ["sm", "md", "lg"] as const;

const chipColors = [
  { color: "neutral", label: "기본" },
  { color: "info", label: "안내" },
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
        <Chip color={color}>표시</Chip>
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

const chipVariants = [
  { variant: "outline", summary: "투명한 배경, 테두리 있음" },
  { variant: "tintedOutline", summary: "연한 배경, 테두리 있음" },
  { variant: "soft", summary: "연한 배경, 테두리 없음" },
  { variant: "fill", summary: "진한 배경, 반전 글자색" },
] as const;

function ChipStatusDemo() {
  return (
    <>
      <div className="site-row" role="group" aria-label="상태별 칩">
        <StatusChip status="pending" />
        <StatusChip status="progress" />
        <StatusChip status="success" />
        <StatusChip status="warning" />
        <StatusChip status="error" />
      </div>
      <p className="site-caption">
        동작을 연결하지 않은 Chip은 span입니다. 버튼으로 읽히지 않고 Tab 순서에
        들어가지 않습니다. 진행 중·검토 중·안내는 color="info"로 표시해 앱이
        브랜드 색을 바꿔도 Blue 상태색을 유지합니다.
      </p>
    </>
  );
}

function ChipVariantExample({ variant, summary }: (typeof chipVariants)[number]) {
  const [selected, setSelected] = React.useState(false);
  const [removed, setRemoved] = React.useState(false);
  const focusPending = React.useRef(false);
  const focusAction = React.useCallback((button: HTMLButtonElement | null) => {
    if (button && focusPending.current) {
      focusPending.current = false;
      button.focus();
    }
  }, []);
  const toggleRemoved = () => {
    focusPending.current = true;
    setRemoved((value) => !value);
  };

  return (
    <div
      className="site-example site-stack"
      role="group"
      aria-label={`${variant} 외형 칩`}
    >
      <h3 className="site-example-title">
        {variant}
        <span className="site-caption">{summary}</span>
      </h3>
      <div className="site-row">
        <Chip variant={variant} color="success">
          완료
        </Chip>
        <Chip variant={variant} color="info">
          진행 중
        </Chip>
        <Chip variant={variant}>대기</Chip>
      </div>
      <div className="site-row">
        <Chip
          variant={variant}
          color="success"
          aria-pressed={selected}
          onClick={() => setSelected((value) => !value)}
        >
          선택
        </Chip>
        {removed ? (
          <Chip variant={variant} ref={focusAction} onClick={toggleRemoved}>
            되돌리기
          </Chip>
        ) : (
          <Chip
            variant={variant}
            color="success"
            closeLabel={`${variant} 칩 삭제`}
            onClose={toggleRemoved}
            ref={focusAction}
          >
            삭제
          </Chip>
        )}
      </div>
    </div>
  );
}

function ChipVariantDemo() {
  return (
    <Grid
      container
      columns={{ xs: 1, md: 2 }}
      gap={24}
      alignItems="start"
      className="site-size-grid site-chip-palette"
    >
      {chipVariants.map((item) => (
        <ChipVariantExample key={item.variant} {...item} />
      ))}
    </Grid>
  );
}

function ChipWorkflowDemo() {
  return (
    <div className="site-row" role="group" aria-label="업무 상태별 칩">
      <StatusChip status="review" />
      <StatusChip status="paused" />
      <StatusChip status="inactive" />
      <StatusChip status="blocked" />
      <StatusChip status="blocked" variant="fill" />
    </div>
  );
}

function ChipCategoryDemo() {
  return (
    <div className="site-row" role="group" aria-label="분류 칩">
      <span>여름 셔츠</span>
      <Chip color="primary">NEW</Chip>
      <Chip color="success" shape="pill">
        무료배송
      </Chip>
      <Chip color="primary">
        <CalendarIcon />
        예약됨
      </Chip>
    </div>
  );
}

function ChipSizeInheritanceDemo() {
  const [large, setLarge] = React.useState(false);
  return (
    <>
      <div
        className="site-row"
        role="group"
        aria-label="버튼에서 상속한 크기와 직접 지정한 칩 크기"
      >
        <Button size={large ? "lg" : "sm"} variant="outline" onClick={() => setLarge(!large)}>
          크기 전환
          <StatusChip status="success">{large ? "LG" : "SM"} 상속</StatusChip>
        </Button>
        <StatusChip status="success" size="md">
          MD 지정
        </StatusChip>
        <StatusChip status="success" size="lg">
          LG 지정
        </StatusChip>
      </div>
      <TableContainer label="SM 밀도 표의 칩 크기">
        <Table size="sm">
          <TableHeader>
            <TableRow>
              <TableHeaderCell scope="col">size="sm"</TableHeaderCell>
              <TableHeaderCell scope="col">size="md"</TableHeaderCell>
              <TableHeaderCell scope="col">size="lg"</TableHeaderCell>
            </TableRow>
          </TableHeader>
          <TableBody>
            <TableRow>
              <TableCell>
                <StatusChip status="success" size="sm">
                  SM 지정
                </StatusChip>
              </TableCell>
              <TableCell>
                <StatusChip status="success" size="md">
                  MD 지정
                </StatusChip>
              </TableCell>
              <TableCell>
                <StatusChip status="success" size="lg">
                  LG 지정
                </StatusChip>
              </TableCell>
            </TableRow>
          </TableBody>
        </Table>
      </TableContainer>
    </>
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
      container
      columns={{ xs: 1, sm: 2, lg: 3 }}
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
      <Chip color="primary" aria-pressed={false} disabled>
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
          padding: "var(--ids-space-02)",
          border: "1px solid var(--ids-control-border)",
          borderRadius: "var(--ids-control-radius)",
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
            color: "var(--ids-text)",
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
        <CalendarIcon />
        일정 필터
      </Chip>
      <Chip
        aria-pressed={componentSelected}
        onClick={() => setComponentSelected(!componentSelected)}
      >
        <GridIcon />
        컴포넌트
      </Chip>
    </div>
  );
}

// The basic example is separate, so the docs page can place the editor right after it.
const chipBasicSection = {
  key: "status",
  id: "chip-status",
  title: "상태 칩",
  description:
    "작업 상태를 색상과 짧은 문구로 함께 전달합니다. 표시만 하는 칩은 포커스를 받지 않습니다.",
  Demo: ChipStatusDemo,
} as const;
const chipDetailSections = [
  {
    key: "variant",
    id: "chip-variants",
    title: "외형",
    description:
      "테두리만 표시하려면 outline을 사용하세요. 표시만 하는 칩에 선택·삭제형의 기본 외형인 연한 배경과 테두리를 주려면 tintedOutline을 사용하세요. neutral은 배경이 투명합니다. 외형을 바꿔도 선택과 삭제 동작은 같습니다.",
    Demo: ChipVariantDemo,
  },
  {
    key: "filter",
    id: undefined,
    title: "선택 칩",
    description:
      "디자인, 개발, 마케팅 필터를 각각 켜고 끌 수 있습니다. Enter와 Space로도 동작합니다.",
    Demo: ChipFilterDemo,
  },
  {
    key: "sort",
    id: undefined,
    title: "정렬 칩",
    description: "최신순과 상태순 중 하나를 선택합니다.",
    Demo: ChipSortDemo,
  },
  {
    key: "shape",
    id: undefined,
    title: "모서리 스타일",
    description:
      '기본 shape="rounded"는 --ids-control-radius를 따르고, shape="pill"은 양끝을 둥글게 합니다.',
    Demo: ChipShapeDemo,
  },
  {
    key: "color",
    id: undefined,
    title: "색상",
    description:
      "색상마다 읽기 전용 표시, 일반 고정, Pressed 고정, 토글, Closable 상태를 비교할 수 있습니다.",
    Demo: ChipColorDemo,
  },
  {
    key: "disabled",
    id: undefined,
    title: "비활성화",
    description: "일반 칩, 선택된 칩, X가 있는 칩의 비활성 상태를 비교합니다.",
    Demo: ChipDisabledDemo,
  },
  {
    key: "size",
    id: "chip-sizes",
    title: "사이즈",
    description: "SM, MD, LG의 기본 높이는 각각 20px, 24px, 28px입니다.",
    Demo: ChipSizeDemo,
  },
  {
    key: "inheritance",
    id: "chip-size-inheritance",
    title: "크기 상속",
    description:
      "버튼을 눌러 크기를 전환해 보세요. size를 생략한 읽기 전용 칩은 Button 같은 컨트롤 안에서 그 크기를 따릅니다. 표에서는 칩에 size를 직접 지정합니다.",
    Demo: ChipSizeInheritanceDemo,
  },
  {
    key: "recipients",
    id: undefined,
    title: "삭제 가능한 칩",
    description:
      "수신자 이름을 입력하고 Enter로 추가합니다. 칩의 X를 눌러 제거할 수 있습니다.",
    Demo: ChipRecipientDemo,
  },
  {
    key: "icon",
    id: undefined,
    title: "아이콘이 있는 칩",
    description: "아이콘은 분류의 의미를 보조하며 칩은 선택 상태를 유지합니다.",
    Demo: ChipIconDemo,
  },
  {
    key: "category",
    id: "chip-category",
    title: "분류와 아이콘 칩",
    description: "상품 정보나 예약 상태를 관련 텍스트 옆에 표시합니다.",
    Demo: ChipCategoryDemo,
  },
  {
    key: "workflow",
    id: "workflow-status-chips",
    title: "업무 상태 칩",
    description:
      "진행 상태와 주의·오류를 구분합니다. 검토 중은 진행 상태로, 검토가 필요한 조건은 주의 상태로 표시합니다. 같은 기준을 데이터그리드 셀에도 적용합니다.",
    Demo: ChipWorkflowDemo,
  },
] as const;
// The docs page and the complete example render the same sections in this order.
const chipSections = [chipBasicSection, ...chipDetailSections] as const;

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
    <Section id={chipBasicSection.id} title={chipBasicSection.title} description={chipBasicSection.description}>
      <ExampleFrame language="tsx" label={`${chipBasicSection.title} 코드`} code={chipCode.status}>
        <ChipStatusDemo />
      </ExampleFrame>
    </Section>
    <Section id="chips-usage" numbered={false} title="사용 기준" description="Chip은 상태·분류 문구를 표시하거나, 누르면 바로 적용되는 선택·필터·입력값 삭제에 사용합니다.">
      <ul className="site-stack">
        <li>표시만 하는 상태나 분류는 동작 속성 없이 사용합니다. span으로 렌더링되어 포커스를 받지 않고 클릭을 암시하지 않습니다.</li>
        <li>onClick, onClickCapture, aria-pressed, type 중 하나를 지정하면 버튼이 되고, onClose나 closable을 지정하면 삭제 버튼만 포커스를 받습니다. variant는 외형만 바꾸며 동작을 정하지 않습니다.</li>
        <li>버튼 ref가 필요하면 <code>type="button"</code>을, 폼을 제출할 때는 <code>type="submit"</code>을 지정합니다.</li>
        <li>상태는 색상만으로 구분하지 않고 문구를 함께 표시합니다. 같은 상태에는 같은 색상과 아이콘을 사용합니다.</li>
        <li>아이콘이나 아바타 위에 겹치는 알림 개수와 점은 <a href="#/components/badge?section=badge-anchor-title">Badge</a>로 표시합니다.</li>
        <li>선택 상태는 aria-pressed로 전달하고, 관련 칩을 role="group"과 aria-label로 묶습니다.</li>
        <li>폼으로 제출할 하나의 값을 고를 때는 Segmented나 Radio를 사용합니다.</li>
        <li>삭제 가능한 칩은 X 버튼만 포커스를 받습니다. closeLabel에 항목과 동작을 함께 적고, 제거한 뒤 이어서 입력할 곳으로 포커스를 옮깁니다.</li>
      </ul>
    </Section>
    <ChipPlaygroundDemos />
    {chipDetailSections.map(({ key, id, title, description, Demo }) => (
      <Section key={key} id={id} title={title} description={description}>
        <ExampleFrame language="tsx" label={`${title} 코드`} code={chipCode[key]}>
          <Demo />
        </ExampleFrame>
      </Section>
    ))}
    <ExampleSource id="doc-components-chips-section-9" code={completeExamples["components/chips"]} />
    <APIReference />
    <KeyboardReference />
    <StyleReference />
  </>;
}

const chipCode: Record<(typeof chipSections)[number]["key"], string> = {
  status: `import { Chip } from "@idenflu/idf-ui-react";
import { CircleDashedIcon, CircleDotIcon, CheckCircleIcon, WarningIcon, XCircleIcon } from "@idenflu/idf-ui-react/icons";

<Chip><CircleDashedIcon />대기</Chip>
<Chip color="info"><CircleDotIcon />진행 중</Chip>
<Chip color="success"><CheckCircleIcon />완료</Chip>
<Chip color="warning"><WarningIcon />주의</Chip>
<Chip color="danger"><XCircleIcon />오류</Chip>`,
  variant: `import { useState } from 'react';
import { Box, Chip, type ChipProps } from '@idenflu/idf-ui-react';
import '@idenflu/idf-ui-react/styles.css';

const variants: NonNullable<ChipProps['variant']>[] = ['outline', 'tintedOutline', 'soft', 'fill'];

export function ChipVariantExample() {
  const [selected, setSelected] = useState<string[]>([]);
  const [removed, setRemoved] = useState<string[]>([]);
  const toggle = (variant: string) => setSelected(current => current.includes(variant)
    ? current.filter(item => item !== variant)
    : [...current, variant]);
  return <Box display="grid" gap="var(--ids-space-04)">
    {variants.map(variant => (
      <Box key={variant} role="group" aria-label={variant + ' 외형 칩'} display="flex" flexWrap="wrap" gap="var(--ids-space-02)">
        {/* 읽기 전용: variant만 지정해도 span이며 포커스를 받지 않습니다. */}
        <Chip variant={variant} color="success">완료</Chip>
        {/* 선택: aria-pressed와 onClick이 버튼으로 만듭니다. */}
        <Chip variant={variant} color="success" aria-pressed={selected.includes(variant)} onClick={() => toggle(variant)}>
          선택
        </Chip>
        {/* 삭제: onClose를 지정하면 삭제 버튼만 포커스를 받습니다. */}
        {!removed.includes(variant) && (
          <Chip
            variant={variant}
            color="success"
            closeLabel={variant + ' 칩 삭제'}
            onClose={() => setRemoved(current => [...current, variant])}
          >
            삭제
          </Chip>
        )}
      </Box>
    ))}
  </Box>;
}`,
  inheritance: `import { useState } from "react";
import {
  Button,
  Chip,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableRow,
} from "@idenflu/idf-ui-react";
import { CheckCircleIcon } from "@idenflu/idf-ui-react/icons";

export function ChipSizeExample() {
  const [large, setLarge] = useState(false);
  return <>
    <Button size={large ? "lg" : "sm"} variant="outline" onClick={() => setLarge(!large)}>
      크기 전환
      <Chip color="success"><CheckCircleIcon />{large ? "LG" : "SM"} 상속</Chip>
    </Button>
    <Chip size="md" color="success"><CheckCircleIcon />MD 지정</Chip>
    <Chip size="lg" color="success"><CheckCircleIcon />LG 지정</Chip>

    <TableContainer label="SM 밀도 표의 칩 크기">
      <Table size="sm">
        <TableBody>
          <TableRow>
            <TableCell><Chip size="sm" color="success"><CheckCircleIcon />SM 지정</Chip></TableCell>
            <TableCell><Chip size="md" color="success"><CheckCircleIcon />MD 지정</Chip></TableCell>
            <TableCell><Chip size="lg" color="success"><CheckCircleIcon />LG 지정</Chip></TableCell>
          </TableRow>
        </TableBody>
      </Table>
    </TableContainer>
  </>;
}`,
  category: `import { Chip } from "@idenflu/idf-ui-react";
import { CalendarIcon } from "@idenflu/idf-ui-react/icons";

<span>여름 셔츠</span>
<Chip color="primary">NEW</Chip>
<Chip color="success" shape="pill">무료배송</Chip>
<Chip color="primary"><CalendarIcon />예약됨</Chip>`,
  workflow: `import { Chip } from "@idenflu/idf-ui-react";
import { CircleDotIcon, PauseCircleIcon, MinusCircleIcon, BanIcon } from "@idenflu/idf-ui-react/icons";

<Chip color="info"><CircleDotIcon />검토 중</Chip>
<Chip><PauseCircleIcon />보류</Chip>
<Chip><MinusCircleIcon />비활성</Chip>
<Chip color="danger"><BanIcon />차단</Chip>
<Chip color="danger" variant="fill"><BanIcon />차단</Chip>`,
  filter: `import { useState } from 'react';
import { Box, Chip } from '@idenflu/idf-ui-react';
import '@idenflu/idf-ui-react/styles.css';

const fields = ['디자인', '개발', '마케팅'];

export function ChipFilterExample() {
  const [selected, setSelected] = useState(['디자인']);
  return <Box display="grid" gap="var(--ids-space-02)">
    <Box role="group" aria-label="분야 필터" display="flex" flexWrap="wrap" gap="var(--ids-space-02)">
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
  return <Box role="group" aria-label="정렬 기준" display="flex" flexWrap="wrap" gap="var(--ids-space-02)">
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
  'neutral', 'info', 'primary', 'secondary', 'success', 'warning', 'danger',
];

export function ChipColorExample() {
  const [pressed, setPressed] = useState<string[]>([]);
  const [removed, setRemoved] = useState<string[]>([]);
  const toggle = (color: string) => setPressed(current => current.includes(color)
    ? current.filter(item => item !== color)
    : [...current, color]);
  return <Box display="grid" gap="var(--ids-space-04)">
    {colors.map(color => (
      <Box key={color} role="group" aria-label={color + ' 칩'} display="flex" flexWrap="wrap" gap="var(--ids-space-02)">
        <Chip color={color}>표시</Chip>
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

<Chip color="primary" aria-pressed={false} disabled>비활성</Chip>
<Chip color="primary" aria-pressed={true} disabled>Pressed 비활성</Chip>
<Chip color="primary" closable disabled closeLabel="비활성 칩 제거">Closable 비활성</Chip>`,
  size: `import { Chip } from "@idenflu/idf-ui-react";

<Chip size="sm" aria-pressed={false}>SM</Chip>
<Chip size="md" aria-pressed={true}>MD</Chip>
<Chip size="lg" aria-pressed={false}>LG</Chip>`,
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
    gap="var(--ids-space-04)"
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
      gap="var(--ids-space-02)"
      padding="var(--ids-space-02)"
      border="1px solid var(--ids-control-border)"
      borderRadius="var(--ids-control-radius)"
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
        style={{ flex: '1 1 8rem', minWidth: 0, border: 0, background: 'transparent', color: 'var(--ids-text)', font: 'inherit' }}
      />
    </Box>
    <div>
      <Button type="submit" variant="outline" disabled={!recipient.trim()}>추가</Button>
    </div>
  </Box>;
}`,
  icon: `import { Chip } from "@idenflu/idf-ui-react";
import { CalendarIcon, GridIcon } from "@idenflu/idf-ui-react/icons";

<Chip aria-pressed={false}>
  <CalendarIcon />
  일정 필터
</Chip>
<Chip aria-pressed={false}>
  <GridIcon />
  컴포넌트
</Chip>`,
};
