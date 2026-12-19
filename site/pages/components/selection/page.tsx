import { ExampleSource } from "../../../components/ExampleSource";
import * as React from "react";
import { Grid, Checkbox, CodeBlock, Radio, Switch } from "@idenflu/idf-ui-react";
import { Section } from "../../../components/Section";
import { APIReference, KeyboardReference } from "./api-reference";

export function SelectionDemos() {
  return (
    <>
      <SelectionExamples />
      <SelectionDescriptionExamples />
      <Section
        id="selection-usage-guide"
        numbered={false}
        title="사용 기준"
        description="선택 방식과 값이 반영되는 시점에 맞춰 컨트롤을 고릅니다."
      >
        <ul>
          <li>
            여러 항목을 함께 고를 때는 Checkbox를 사용합니다. 일부만 선택한
            상위 항목은 indeterminate로 표시합니다.
          </li>
          <li>
            서로 배타적인 선택지 중 하나를 고를 때는 같은 name의 Radio를
            사용합니다. 선택지가 많으면 Select를 사용합니다.
          </li>
          <li>
            누르는 즉시 켜고 끄는 설정은 Switch로 표시합니다. 저장 버튼으로
            제출하는 동의 항목은 Checkbox를 사용합니다.
          </li>
          <li>
            짧은 선택지로 화면의 보기 방식을 바꿀 때는 Segmented를
            사용합니다.
          </li>
        </ul>
      </Section>
      <APIReference />
      <KeyboardReference />
    </>
  );
}

function SelectionExamples() {
  const radioName = React.useId();
  const [selected, setSelected] = React.useState(["email"]);
  const choices = [
    { value: "email", label: "이메일 알림" },
    { value: "push", label: "푸시 알림" },
  ];
  return (
    <>
      <Section
        id="selection-controls"
        title="선택 컨트롤"
        description="복수 선택은 체크박스, 하나의 선택은 라디오, 즉시 반영되는 설정은 스위치로 표현합니다."
      >
        <Grid
          columns={{ base: 1, sm: 3 }}
          gap={24}
          alignItems="start"
          className="site-size-grid"
        >
          <fieldset className="choice-group site-example site-stack">
            <legend>체크박스</legend>
            <Checkbox
              label="전체 선택"
              checked={selected.length === choices.length}
              indeterminate={
                selected.length > 0 && selected.length < choices.length
              }
              onChange={(event) =>
                setSelected(
                  event.target.checked ? choices.map((item) => item.value) : []
                )
              }
            />
            {choices.map((item) => (
              <Checkbox
                key={item.value}
                label={item.label}
                checked={selected.includes(item.value)}
                onChange={(event) => {
                  const checked = event.target.checked;
                  setSelected((current) =>
                    checked
                      ? [...current, item.value]
                      : current.filter((value) => value !== item.value)
                  );
                }}
              />
            ))}
            <Checkbox label="비활성 옵션" disabled />
          </fieldset>
          <fieldset className="choice-group site-example site-stack">
            <legend>라디오</legend>
            <Radio label="개인" name={radioName} defaultChecked />
            <Radio label="팀" name={radioName} />
            <Radio label="조직" name={radioName} />
            <Radio label="비활성" name={radioName} disabled />
          </fieldset>
          <fieldset className="choice-group site-example site-stack">
            <legend>스위치</legend>
            <Switch label="알림" defaultChecked />
            <Switch label="자동 저장" />
            <Switch label="비활성 스위치" disabled />
            <Switch label="켜진 비활성 스위치" disabled defaultChecked />
          </fieldset>
        </Grid>
        <CodeBlock
          language="tsx"
          copy
          aria-label="선택 컨트롤 예제 코드"
          code={controlsUsage}
        />
      </Section>
      <Section
        title="스위치 사이즈"
        description="기본 크기는 md입니다. 트랙은 작고 가볍게, 클릭 영역은 같은 사이즈의 입력 컨트롤 높이로 유지합니다. 라벨을 누르거나 Tab·Space로 조작해보세요."
      >
        <Grid
          columns={{ base: 1, sm: 3 }}
          gap={24}
          alignItems="start"
          className="site-size-grid"
        >
          {(
            [
              { size: "sm", track: "28 × 16", thumb: 12, target: 32 },
              { size: "md", track: "36 × 20", thumb: 16, target: 38 },
              { size: "lg", track: "44 × 24", thumb: 20, target: 44 },
            ] as const
          ).map((item) => (
            <fieldset
              key={item.size}
              className="choice-group site-example site-stack"
              aria-label={`${item.size.toUpperCase()} 스위치 예시`}
            >
              <legend>
                {item.size.toUpperCase()}
                {item.size === "md" ? " · 기본" : ""}
              </legend>
              <div>
                <p className="site-caption">
                  트랙 {item.track}px · 핸들 {item.thumb}px
                </p>
                <p className="site-caption">
                  클릭 영역 높이 {item.target}px
                </p>
              </div>
              <Switch size={item.size} label="이메일 알림" defaultChecked />
              <Switch size={item.size} label="자동 저장" />
              <Switch size={item.size} label="비활성 · 꺼짐" disabled />
              <Switch
                size={item.size}
                label="비활성 · 켜짐"
                disabled
                defaultChecked
              />
            </fieldset>
          ))}
        </Grid>
        <CodeBlock
          language="tsx"
          copy
          aria-label="스위치 사이즈 예제 코드"
          code={switchSizesUsage}
        />
      </Section>
      <Section title="선택 예시" description="알림 수신 여부를 선택합니다.">
        <div className="site-row">
          <Checkbox label="메일로 받기" />
          <Switch label="일정 알림" />
        </div>
        <ExampleSource id="doc-components-selection-section-5" code={usage} />
      </Section>
    </>
  );
}

function SelectionDescriptionExamples() {
  const frequencyName = React.useId();
  return (
    <Section
      id="selection-description"
      title="description 예시"
      description="선택했을 때 적용되는 내용을 라벨 아래에 설명할 수 있습니다."
    >
      <Grid
        columns={{ base: 1, sm: 3 }}
        gap={24}
        alignItems="start"
        className="site-size-grid"
      >
        <fieldset className="choice-group site-example site-stack">
          <legend>체크박스</legend>
          <Checkbox
            label="프로젝트 소식 받기"
            description="새 기능과 주요 변경 사항을 이메일로 받습니다."
          />
        </fieldset>
        <fieldset className="choice-group site-example site-stack">
          <legend>라디오</legend>
          <Radio
            name={frequencyName}
            value="immediate"
            label="즉시 받기"
            description="새 알림이 생길 때마다 전송합니다."
            defaultChecked
          />
          <Radio
            name={frequencyName}
            value="weekly"
            label="주간 요약"
            description="매주 월요일에 지난주 알림을 한 번에 전송합니다."
          />
        </fieldset>
        <fieldset className="choice-group site-example site-stack">
          <legend>스위치</legend>
          <Switch
            label="마감 알림"
            description="마감 하루 전에 알림을 보냅니다."
            defaultChecked
          />
        </fieldset>
      </Grid>
      <CodeBlock
        language="tsx"
        copy
        aria-label="선택 설명 예제 코드"
        code={descriptionUsage}
      />
    </Section>
  );
}

export const usage = `import { Box, Checkbox, Switch } from '@idenflu/idf-ui-react';
import '@idenflu/idf-ui-react/styles.css';

export function NotificationOptionsExample() {
  return (
    <Box display="flex" flexWrap="wrap" alignItems="center" gap={16}>
      <Checkbox label="메일로 받기" />
      <Switch label="일정 알림" />
    </Box>
  );
}`;

const controlsUsage = `import { useId, useState, type ReactNode } from 'react';
import { Box, Checkbox, Grid, Radio, Switch } from '@idenflu/idf-ui-react';

const choices = [
  { value: 'email', label: '이메일 알림' },
  { value: 'push', label: '푸시 알림' },
];

function Group({ legend, children }: { legend: string; children: ReactNode }) {
  return (
    <Box as="fieldset" display="grid" gap={8} minWidth={0}
         margin={0} padding={0} border={0}>
      <legend>{legend}</legend>
      {children}
    </Box>
  );
}

export function SelectionControlsExample() {
  const radioName = useId();
  const [selected, setSelected] = useState(['email']);
  const toggle = (value: string, checked: boolean) =>
    setSelected((current) =>
      checked ? [...current, value] : current.filter((item) => item !== value),
    );
  return (
    <Grid columns={{ base: 1, sm: 3 }} gap={24} alignItems="start">
      <Group legend="체크박스">
        <Checkbox
          label="전체 선택"
          checked={selected.length === choices.length}
          indeterminate={selected.length > 0 && selected.length < choices.length}
          onChange={(event) =>
            setSelected(event.target.checked ? choices.map((item) => item.value) : [])
          }
        />
        {choices.map((item) => (
          <Checkbox
            key={item.value}
            label={item.label}
            checked={selected.includes(item.value)}
            onChange={(event) => toggle(item.value, event.target.checked)}
          />
        ))}
        <Checkbox label="비활성 옵션" disabled />
      </Group>
      <Group legend="라디오">
        <Radio label="개인" name={radioName} defaultChecked />
        <Radio label="팀" name={radioName} />
        <Radio label="조직" name={radioName} />
        <Radio label="비활성" name={radioName} disabled />
      </Group>
      <Group legend="스위치">
        <Switch label="알림" defaultChecked />
        <Switch label="자동 저장" />
        <Switch label="비활성 스위치" disabled />
        <Switch label="켜진 비활성 스위치" disabled defaultChecked />
      </Group>
    </Grid>
  );
}`;

const switchSizesUsage = `import { Box, Grid, Switch } from '@idenflu/idf-ui-react';

const sizes = ['sm', 'md', 'lg'] as const;

export function SwitchSizesExample() {
  return (
    <Grid columns={{ base: 1, sm: 3 }} gap={24} alignItems="start">
      {sizes.map((size) => (
        <Box as="fieldset" key={size} display="grid" gap={8} minWidth={0}
             margin={0} padding={0} border={0}>
          <legend>{size.toUpperCase()}</legend>
          <Switch size={size} label="이메일 알림" defaultChecked />
          <Switch size={size} label="자동 저장" />
          <Switch size={size} label="비활성 · 꺼짐" disabled />
          <Switch size={size} label="비활성 · 켜짐" disabled defaultChecked />
        </Box>
      ))}
    </Grid>
  );
}`;

const descriptionUsage = `import { useId, type ReactNode } from 'react';
import { Box, Checkbox, Grid, Radio, Switch } from '@idenflu/idf-ui-react';

function Group({ legend, children }: { legend: string; children: ReactNode }) {
  return (
    <Box as="fieldset" display="grid" gap={8} minWidth={0}
         margin={0} padding={0} border={0}>
      <legend>{legend}</legend>
      {children}
    </Box>
  );
}

export function SelectionDescriptionExample() {
  const frequencyName = useId();
  return (
    <Grid columns={{ base: 1, sm: 3 }} gap={24} alignItems="start">
      <Group legend="체크박스">
        <Checkbox
          label="프로젝트 소식 받기"
          description="새 기능과 주요 변경 사항을 이메일로 받습니다."
        />
      </Group>
      <Group legend="라디오">
        <Radio
          name={frequencyName} value="immediate"
          label="즉시 받기"
          description="새 알림이 생길 때마다 전송합니다."
          defaultChecked
        />
        <Radio
          name={frequencyName} value="weekly"
          label="주간 요약"
          description="매주 월요일에 지난주 알림을 한 번에 전송합니다."
        />
      </Group>
      <Group legend="스위치">
        <Switch
          label="마감 알림"
          description="마감 하루 전에 알림을 보냅니다."
          defaultChecked
        />
      </Group>
    </Grid>
  );
}`;
