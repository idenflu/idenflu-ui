import * as React from "react";
import { Grid, Button, Chip, Icon } from "@idenflu/idf-ui-react";
import { Section } from "../../../components/Section";
import { ExampleSource } from "../../../components/ExampleSource";
import completeExamples from "../../../dist/complete-examples.json";
import { APIReference } from "./api-reference";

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
      className="react-studio-example react-studio-stack"
      role="group"
      aria-label={`${color} 칩 예제`}
    >
      <h3 className="react-studio-example-title">
        {label}
        <span className="react-studio-caption">{color}</span>
      </h3>
      <div className="react-studio-row">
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
            removeLabel={`${label} 칩 제거`}
            onRemove={toggleClosable}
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

export function ChipDemos() {
  const [sortOrder, setSortOrder] = React.useState("최신순");
  const [selected, setSelected] = React.useState<string[]>(["디자인"]);
  const [recipients, setRecipients] = React.useState(["홍길동"]);
  const [recipient, setRecipient] = React.useState("");
  const recipientInput = React.useRef<HTMLInputElement>(null);
  const recipientId = React.useId();
  const [iconSelected, setIconSelected] = React.useState(false);
  const [componentSelected, setComponentSelected] = React.useState(false);
  const [previewSize, setPreviewSize] =
    React.useState<(typeof sizes)[number]>("md");
  const [squareSelected, setSquareSelected] = React.useState(false);
  const [roundSelected, setRoundSelected] = React.useState(false);
  return (
    <>
      <Section
        title="선택 칩"
        description="디자인, 개발, 마케팅 필터를 각각 켜고 끌 수 있습니다. Enter와 Space로도 동작합니다."
      >
        <div className="react-studio-row" role="group" aria-label="분야 필터">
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
      </Section>
      <Section
        title="정렬 칩"
        description="최신순과 상태순 중 하나를 선택합니다."
      >
        <div className="react-studio-row" role="group" aria-label="정렬 기준">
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
      </Section>
      <Section
        title="모서리 스타일"
        description="기본 모서리와 알약 형태의 라운드를 비교합니다."
      >
        <div className="react-studio-row">
          <Chip
            aria-pressed={squareSelected}
            onClick={() => setSquareSelected((value) => !value)}
          >
            기본 선택
          </Chip>
          <Chip
            rounded
            color="primary"
            aria-pressed={roundSelected}
            onClick={() => setRoundSelected((value) => !value)}
          >
            라운드 선택
          </Chip>
        </div>
      </Section>
      <Section
        title="색상"
        description="색상마다 일반 고정, Pressed 고정, 토글, Closable 상태를 비교할 수 있습니다."
      >
        <Grid
          columns={{ base: 1, sm: 2, lg: 3 }}
          gap={6}
          alignItems="start"
          className="react-studio-size-grid react-studio-chip-palette"
        >
          {chipColors.map((item) => (
            <ChipColorExample key={item.color} {...item} />
          ))}
        </Grid>
      </Section>
      <Section
        title="비활성화"
        description="일반 칩, 선택된 칩, X가 있는 칩의 비활성 상태를 비교합니다."
      >
        <div
          className="react-studio-row"
          role="group"
          aria-label="비활성 칩 예제"
        >
          <Chip color="primary" disabled>
            비활성
          </Chip>
          <Chip color="primary" aria-pressed={true} disabled>
            Pressed 비활성
          </Chip>
          <Chip color="primary" closable disabled removeLabel="비활성 칩 제거">
            Closable 비활성
          </Chip>
        </div>
      </Section>
      <Section
        title="사이즈"
        description="SM, MD, LG의 기본 높이는 각각 20px, 24px, 28px입니다."
      >
        <div className="react-studio-row" role="group" aria-label="칩 크기">
          {sizes.map((size) => (
            <Chip
              key={size}
              className="react-studio-size-chip"
              size={size}
              aria-pressed={previewSize === size}
              onClick={() => setPreviewSize(size)}
            >
              {size.toUpperCase()}
            </Chip>
          ))}
        </div>
      </Section>
      <Section
        title="삭제 가능한 칩"
        description="수신자 이름을 입력하고 Enter로 추가합니다. 칩의 X를 눌러 제거할 수 있습니다."
      >
        <form
          className="react-studio-stack"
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
            className="react-studio-row"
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
                rounded
                closable
                removeLabel={`${name} 제거`}
                onRemove={() => {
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
          <div className="react-studio-row">
            <Button
              type="submit"
              variant="outline"
              disabled={!recipient.trim()}
            >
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
      </Section>
      <Section
        title="아이콘이 있는 칩"
        description="아이콘은 분류의 의미를 보조하며 칩은 선택 상태를 유지합니다."
      >
        <div className="react-studio-row">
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
      </Section>
    </>
  );
}

export function ChipsPage() {
  return <>
    <ChipDemos />
    <ExampleSource id="doc-components-chips-section-9" code={completeExamples["components/chips"]} />
    <APIReference />
  </>;
}
