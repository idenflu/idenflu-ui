import { ExampleSource } from "../../../components/ExampleSource";
import * as React from "react";
import {
  Grid,
  Checkbox,
  CheckboxGroup,
  CodeBlock,
  Radio,
  RadioGroup,
  Switch,
} from "@idenflu/idf-ui-react";
import { Section } from "../../../components/Section";
import { UnpublishedNotice } from "../../../published-version-notice";
import {
  APIReference,
  GroupAPIReference,
  KeyboardReference,
} from "./api-reference";
import { SelectionPlaygroundDemos } from "./playground-demo";

export function SelectionDemos() {
  return (
    <>
      <SelectionExamples />
      <SelectionDescriptionExamples />
      <SelectionGroupExamples />
      <SelectionOrientationExample />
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
            서로 배타적인 선택지 중 하나를 고를 때는 RadioGroup으로 Radio를
            묶습니다. 선택지가 많으면 Select를 사용합니다.
          </li>
          <li>
            누르는 즉시 켜고 끄는 설정은 Switch로 표시합니다. 저장 버튼으로
            제출하는 동의 항목은 Checkbox를 사용합니다.
          </li>
          <li>
            질문 하나에 속한 항목은 CheckboxGroup이나 RadioGroup으로 묶고
            label에 질문을 적습니다. 필수 여부, 도움말, 오류는 개별 항목이
            아니라 묶음에 지정합니다. Switch 묶음은 CheckboxGroup을 사용합니다.
          </li>
          <li>
            묶음에는 Checkbox·Switch 또는 Radio 항목만 넣습니다. 설명 문구는
            helperText나 항목의 description을 사용합니다.
          </li>
          <li>
            짧은 선택지로 화면의 보기 방식을 바꿀 때는 Segmented를
            사용합니다.
          </li>
        </ul>
      </Section>
      <APIReference />
      <GroupAPIReference />
      <KeyboardReference />
    </>
  );
}

function SelectionExamples() {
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
        <UnpublishedNotice code={controlsUsage} />
        <Grid
          container
          columns={{ xs: 1, md: 3 }}
          gap={24}
          alignItems="start"
          className="site-size-grid"
        >
          <div className="site-example">
            <CheckboxGroup label="체크박스">
              <Checkbox
                label="전체 선택"
                checked={selected.length === choices.length}
                indeterminate={
                  selected.length > 0 && selected.length < choices.length
                }
                onChange={(event) =>
                  setSelected(
                    event.target.checked
                      ? choices.map((item) => item.value)
                      : []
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
            </CheckboxGroup>
          </div>
          <div className="site-example">
            <RadioGroup label="라디오" defaultValue="personal">
              <Radio label="개인" value="personal" />
              <Radio label="팀" value="team" />
              <Radio label="조직" value="organization" />
              <Radio label="비활성" value="disabled" disabled />
            </RadioGroup>
          </div>
          <div className="site-example">
            <CheckboxGroup label="스위치">
              <Switch label="알림" defaultChecked />
              <Switch label="자동 저장" />
              <Switch label="비활성 스위치" disabled />
              <Switch label="켜진 비활성 스위치" disabled defaultChecked />
            </CheckboxGroup>
          </div>
        </Grid>
        <CodeBlock
          language="tsx"
          copy
          aria-label="선택 컨트롤 예제 코드"
          code={controlsUsage}
        />
      </Section>
      <SelectionPlaygroundDemos />
      <Section
        title="스위치 사이즈"
        description="기본 크기는 md입니다. 트랙은 작고 가볍게, 클릭 영역은 같은 사이즈의 입력 컨트롤 높이로 유지합니다. 묶음의 size는 안의 Switch에 전달됩니다. 라벨을 누르거나 Tab·Space로 조작해보세요."
      >
        <UnpublishedNotice code={switchSizesUsage} />
        <Grid
          container
          columns={{ xs: 1, md: 3 }}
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
            <div key={item.size} className="site-example">
              <CheckboxGroup
                label={`${item.size.toUpperCase()} 스위치 예시${
                  item.size === "md" ? " · 기본" : ""
                }`}
                size={item.size}
                helperText={`트랙 ${item.track}px · 핸들 ${item.thumb}px · 클릭 영역 높이 ${item.target}px`}
              >
                <Switch label="이메일 알림" defaultChecked />
                <Switch label="자동 저장" />
                <Switch label="비활성 · 꺼짐" disabled />
                <Switch label="비활성 · 켜짐" disabled defaultChecked />
              </CheckboxGroup>
            </div>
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
        <UnpublishedNotice code={usage} />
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
  return (
    <Section
      id="selection-description"
      title="description 예시"
      description="선택했을 때 적용되는 내용을 라벨 아래에 설명할 수 있습니다."
    >
      <UnpublishedNotice code={descriptionUsage} />
      <Grid
        container
        columns={{ xs: 1, md: 3 }}
        gap={24}
        alignItems="start"
        className="site-size-grid"
      >
        <div className="site-example">
          <CheckboxGroup label="체크박스">
            <Checkbox
              label="프로젝트 소식 받기"
              description="새 기능과 주요 변경 사항을 이메일로 받습니다."
            />
          </CheckboxGroup>
        </div>
        <div className="site-example">
          <RadioGroup label="라디오" defaultValue="immediate">
            <Radio
              value="immediate"
              label="즉시 받기"
              description="새 알림이 생길 때마다 전송합니다."
            />
            <Radio
              value="weekly"
              label="주간 요약"
              description="매주 월요일에 지난주 알림을 한 번에 전송합니다."
            />
          </RadioGroup>
        </div>
        <div className="site-example">
          <CheckboxGroup label="스위치">
            <Switch
              label="마감 알림"
              description="마감 하루 전에 알림을 보냅니다."
              defaultChecked
            />
          </CheckboxGroup>
        </div>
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

function SelectionGroupExamples() {
  const [cycle, setCycle] = React.useState<string | null>(null);
  const [channels, setChannels] = React.useState<string[]>([]);
  return (
    <Section
      id="selection-group"
      title="묶음 제목과 오류"
      description="CheckboxGroup과 RadioGroup은 항목을 fieldset으로 묶고 제목, 필수 표시, 도움말, 오류를 묶음에 연결합니다. 항목을 고르면 오류가 사라지고, 방향키로 Radio 사이를 이동합니다."
    >
      <UnpublishedNotice code={groupUsage} />
      <Grid
        container
        columns={{ xs: 1, sm: 2 }}
        gap={24}
        alignItems="start"
        className="site-size-grid"
      >
        <div className="site-example">
          <RadioGroup
            label="점검 주기"
            name="cycle"
            required
            value={cycle}
            onValueChange={setCycle}
            helperText="설비를 점검할 간격입니다."
            error={cycle ? undefined : "점검 주기를 선택하세요."}
          >
            <Radio label="매일" value="daily" />
            <Radio label="매주" value="weekly" />
            <Radio label="매월" value="monthly" />
            <Radio label="분기 · 준비 중" value="quarterly" disabled />
          </RadioGroup>
        </div>
        <div className="site-example">
          <CheckboxGroup
            label="알림 채널"
            name="channels"
            required
            value={channels}
            onValueChange={setChannels}
            helperText="선택한 채널로 점검 결과를 보냅니다."
            error={
              channels.length ? undefined : "알림 채널을 하나 이상 선택하세요."
            }
          >
            <Checkbox label="이메일" value="email" />
            <Checkbox label="문자 메시지" value="sms" />
            <Checkbox label="푸시 알림" value="push" />
          </CheckboxGroup>
        </div>
      </Grid>
      <CodeBlock
        language="tsx"
        copy
        aria-label="선택 묶음 예제 코드"
        code={groupUsage}
      />
    </Section>
  );
}

function SelectionOrientationExample() {
  return (
    <Section
      id="selection-group-orientation"
      title="가로 배치"
      description="orientation='horizontal'은 항목을 한 줄에 놓고, 줄이 모자라면 다음 줄로 넘깁니다. 화면 폭을 줄여 줄바꿈을 확인해보세요."
    >
      <UnpublishedNotice code={orientationUsage} />
      <div className="site-example">
        <CheckboxGroup
          label="표시할 열"
          name="columns"
          orientation="horizontal"
          defaultValue={["name", "status"]}
        >
          <Checkbox label="설비 이름" value="name" />
          <Checkbox label="상태" value="status" />
          <Checkbox label="담당자" value="owner" />
          <Checkbox label="마지막 점검일" value="lastInspection" />
          <Checkbox label="다음 점검 예정일" value="nextInspection" />
        </CheckboxGroup>
      </div>
      <CodeBlock
        language="tsx"
        copy
        aria-label="선택 묶음 가로 배치 예제 코드"
        code={orientationUsage}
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

const controlsUsage = `import { useState } from 'react';
import {
  Checkbox, CheckboxGroup, Grid, Radio, RadioGroup, Switch,
} from '@idenflu/idf-ui-react';

const choices = [
  { value: 'email', label: '이메일 알림' },
  { value: 'push', label: '푸시 알림' },
];

export function SelectionControlsExample() {
  const [selected, setSelected] = useState(['email']);
  const toggle = (value: string, checked: boolean) =>
    setSelected((current) =>
      checked ? [...current, value] : current.filter((item) => item !== value),
    );
  return (
    <Grid container columns={{ xs: 1, md: 3 }} gap={24} alignItems="start">
      <CheckboxGroup label="체크박스">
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
      </CheckboxGroup>
      <RadioGroup label="라디오" defaultValue="personal">
        <Radio label="개인" value="personal" />
        <Radio label="팀" value="team" />
        <Radio label="조직" value="organization" />
        <Radio label="비활성" value="disabled" disabled />
      </RadioGroup>
      <CheckboxGroup label="스위치">
        <Switch label="알림" defaultChecked />
        <Switch label="자동 저장" />
        <Switch label="비활성 스위치" disabled />
        <Switch label="켜진 비활성 스위치" disabled defaultChecked />
      </CheckboxGroup>
    </Grid>
  );
}`;

const switchSizesUsage = `import { CheckboxGroup, Grid, Switch } from '@idenflu/idf-ui-react';

const sizes = ['sm', 'md', 'lg'] as const;

export function SwitchSizesExample() {
  return (
    <Grid container columns={{ xs: 1, md: 3 }} gap={24} alignItems="start">
      {sizes.map((size) => (
        <CheckboxGroup key={size} label={\`\${size.toUpperCase()} 스위치 예시\`} size={size}>
          <Switch label="이메일 알림" defaultChecked />
          <Switch label="자동 저장" />
          <Switch label="비활성 · 꺼짐" disabled />
          <Switch label="비활성 · 켜짐" disabled defaultChecked />
        </CheckboxGroup>
      ))}
    </Grid>
  );
}`;

const descriptionUsage = `import {
  Checkbox, CheckboxGroup, Grid, Radio, RadioGroup, Switch,
} from '@idenflu/idf-ui-react';

export function SelectionDescriptionExample() {
  return (
    <Grid container columns={{ xs: 1, md: 3 }} gap={24} alignItems="start">
      <CheckboxGroup label="체크박스">
        <Checkbox
          label="프로젝트 소식 받기"
          description="새 기능과 주요 변경 사항을 이메일로 받습니다."
        />
      </CheckboxGroup>
      <RadioGroup label="라디오" defaultValue="immediate">
        <Radio
          value="immediate"
          label="즉시 받기"
          description="새 알림이 생길 때마다 전송합니다."
        />
        <Radio
          value="weekly"
          label="주간 요약"
          description="매주 월요일에 지난주 알림을 한 번에 전송합니다."
        />
      </RadioGroup>
      <CheckboxGroup label="스위치">
        <Switch
          label="마감 알림"
          description="마감 하루 전에 알림을 보냅니다."
          defaultChecked
        />
      </CheckboxGroup>
    </Grid>
  );
}`;

const groupUsage = `import { useState } from 'react';
import {
  Checkbox, CheckboxGroup, Grid, Radio, RadioGroup,
} from '@idenflu/idf-ui-react';

export function SelectionGroupExample() {
  const [cycle, setCycle] = useState<string | null>(null);
  const [channels, setChannels] = useState<string[]>([]);
  return (
    <Grid container columns={{ xs: 1, sm: 2 }} gap={24} alignItems="start">
      <RadioGroup
        label="점검 주기"
        name="cycle"
        required
        value={cycle}
        onValueChange={setCycle}
        helperText="설비를 점검할 간격입니다."
        error={cycle ? undefined : '점검 주기를 선택하세요.'}
      >
        <Radio label="매일" value="daily" />
        <Radio label="매주" value="weekly" />
        <Radio label="매월" value="monthly" />
        <Radio label="분기 · 준비 중" value="quarterly" disabled />
      </RadioGroup>
      <CheckboxGroup
        label="알림 채널"
        name="channels"
        required
        value={channels}
        onValueChange={setChannels}
        helperText="선택한 채널로 점검 결과를 보냅니다."
        error={channels.length ? undefined : '알림 채널을 하나 이상 선택하세요.'}
      >
        <Checkbox label="이메일" value="email" />
        <Checkbox label="문자 메시지" value="sms" />
        <Checkbox label="푸시 알림" value="push" />
      </CheckboxGroup>
    </Grid>
  );
}`;

const orientationUsage = `import { Checkbox, CheckboxGroup } from '@idenflu/idf-ui-react';

export function SelectionOrientationExample() {
  return (
    <CheckboxGroup
      label="표시할 열"
      name="columns"
      orientation="horizontal"
      defaultValue={['name', 'status']}
    >
      <Checkbox label="설비 이름" value="name" />
      <Checkbox label="상태" value="status" />
      <Checkbox label="담당자" value="owner" />
      <Checkbox label="마지막 점검일" value="lastInspection" />
      <Checkbox label="다음 점검 예정일" value="nextInspection" />
    </CheckboxGroup>
  );
}`;
