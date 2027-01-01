import { ClassNamesTable, StateTable } from "../style-target-tables";
import { ExampleSource } from "../../../components/ExampleSource";
import * as React from 'react';
import { Grid, Button, CodeBlock, Table, TableContainer, TableHeader, TableBody, TableRow, TableHeaderCell, TableCell, TimePicker, type TimeValue } from '@idenflu/idf-ui-react';
import { ExampleFrame } from '../../../components/ExampleFrame';
import { Section } from '../../../components/Section';
import {publicAPIType, publicAPINote, type APIContracts} from '../../../public-api';
import {TemporalFieldFormExample} from '../../../temporal-field-form-example';
import { TimePickerVariantDemo } from './variant-demo';
import { ReferenceTable as KeyboardTable, focusProps, labelPositionProps, pickerClassProps } from '../field-api-table';

const props = [
  ['label', '필수', '입력 필드의 라벨입니다. 문자열이면 팝업과 선택 버튼의 접근 가능한 이름에도 사용합니다.'],
  ['value / defaultValue', 'null', 'TimeValue는 24시간 형식의 HH:mm 문자열 또는 null이며 초 선택 시 HH:mm:ss입니다. value가 undefined가 아니면 부모가 상태를 관리하며 제어형의 null은 빈 값입니다. defaultValue는 비제어일 때 처음에만 적용합니다.'],
  ['onValueChange', 'undefined', '직접 입력의 Enter·포커스 이탈 또는 팝업 확인에서 검증을 통과한 시간 문자열이나 null을 전달합니다. 직접 입력한 9:05·905·9와 오후 3:30·3:30 PM·15시 30분은 확정할 때 HH:mm으로 정리합니다. 24:00은 다음 날과 구분할 수 없어 오류로 안내합니다. 형식·범위가 잘못된 입력은 오류를 표시하고 이전 확정값을 유지합니다.'],
  ['min / max', '제한 없음', 'HH:mm 형식의 시작·종료 시각입니다. 초 선택 시 HH:mm:ss도 지원하며 HH:mm은 초를 00으로 보완합니다. 경계를 포함하고 같은 날의 범위만 지원합니다.'],
  ['showSeconds', 'false', '초 선택을 켜면 HH:mm:ss 형식으로 표시하고 제출합니다. HH:mm 입력은 초를 00으로 보완합니다.'],
  ['secondStep', '1', '초 선택과 직접 입력의 단위입니다. 60을 나누어떨어지게 하는 양의 정수를 지정합니다.'],
  ['minuteStep', '1', '분 선택과 직접 입력의 단위입니다. 1·5·10·15·20·30·60처럼 60을 나누어떨어지게 하는 양의 정수를 지정합니다.'],
  ['id / name', '자동 ID / undefined', '입력 ID와 폼 제출 키입니다. data-* 속성도 같은 입력에 전달합니다. 폼에는 정리한 시간 값을 제출하며 빈 값은 빈 문자열입니다. 읽을 수 없는 입력은 이전 값으로 바꾸지 않고 입력한 글자를 그대로 제출하므로, noValidate 폼에서는 제출값을 확인하세요.'],
  ['required', 'false', '빈 값의 확정을 막고 폼 검증에서 입력을 요구합니다. 라벨에 필수 표시를 추가합니다.'],
  ['disabled / readOnly', 'false', '입력과 팝업 조작을 막습니다. disabled 값은 폼 제출에서도 제외합니다.'],
  ['size', 'md', '기존 텍스트필드와 같은 높이·간격 기준을 적용합니다.'],
  ['variant', "'default'", '입력 영역의 스타일입니다. default는 기존 테두리, fill은 입력과 시간 선택 버튼을 채운 배경과 얇은 하단선으로 표시합니다. 읽기 전용은 기본형과 같은 옅은 배경과 테두리로, 비활성은 하단선 없이 표시합니다. 마우스를 올리면 전체 테두리를, 입력에 포커스하면 포커스 링을 표시합니다. 시간 선택 패널의 스타일과 키보드 조작은 같습니다.'],
  ['helperText / error', 'undefined', '보조 설명 또는 부모 폼의 오류 메시지입니다. React 노드를 받으며 입력의 설명으로 연결합니다. 외부 error는 문구와 aria-invalid에만 반영하므로 폼 제출을 막지 않습니다. 브라우저의 폼 검증에는 필드의 형식·범위·필수 조건만 사용합니다.'],
  ['onValidityChange', 'undefined', '입력한 글자를 값으로 확정할 수 있는지가 바뀌면 (valid, message)로 호출합니다. 잘못 입력한 동안에는 onValueChange가 호출되지 않아 앱에 이전 값이 남아 있으므로, valid가 false이면 저장을 막으세요. message는 이유를 설명하는 문구이고 유효하면 빈 문자열입니다. 처음부터 잘못된 값이나 비어 있는 필수 입력은 화면에 표시한 직후 호출합니다. 외부 error는 포함하지 않으며 비활성과 읽기 전용은 유효한 상태로 봅니다.'],
  ['ref', 'undefined', '실제 input을 가리킵니다. ref.current?.focus()로 오류가 있는 입력이나 원하는 필드로 이동할 수 있습니다.'],
  ['aria-describedby / aria-invalid', 'undefined', '외부 설명 ID와 도움말·오류 ID를 함께 연결합니다. 내부 오류가 있으면 aria-invalid=true가 우선하며 오류가 없을 때는 외부 값을 유지합니다.'],
  ...focusProps,
  ...labelPositionProps,
  ...pickerClassProps,
] as const;

function ReferenceTable({label, rows, contracts}: {label:string; rows:readonly (readonly [string,string,string])[]; contracts?:APIContracts}) {
  return <TableContainer label={label} className="site-time-reference-table"><Table>
    <caption className="sr-only">{label}</caption>
    <TableHeader><TableRow><TableHeaderCell scope="col">항목</TableHeaderCell><TableHeaderCell scope="col">{contracts ? '타입' : '타입 · 기본값'}</TableHeaderCell>{contracts && <TableHeaderCell scope="col">기본값</TableHeaderCell>}<TableHeaderCell scope="col">설명</TableHeaderCell></TableRow></TableHeader>
    <TableBody>{rows.map(([name,typeOrInitial,description])=><TableRow key={name}><TableHeaderCell scope="row"><code>{name}</code></TableHeaderCell><TableCell><code>{contracts ? publicAPIType(contracts,name) : typeOrInitial}</code></TableCell>{contracts && <TableCell><code>{typeOrInitial}</code></TableCell>}<TableCell>{description}</TableCell></TableRow>)}</TableBody>
  </Table></TableContainer>;
}

export function TimePickerDemos() {
  const [time,setTime] = React.useState<TimeValue>('09:30');
  const [message,setMessage] = React.useState('');
  return <>
    <Section title="시간 선택" description="날짜 없이 시·분만 선택합니다. 패널에서 고른 시간은 확인을 눌러야 반영되고 취소하면 확정된 값은 유지됩니다.">
      <ExampleSource id="doc-components-time-picker-section-11" code={timePickerUsage}>
        <div className="site-stack" style={{maxWidth:360}}>
          <TimePicker id="time-basic" label="시작 시간" name="startTime" value={time} onValueChange={setTime} minuteStep={15} helperText="15분 단위로 선택하거나 HH:mm 형식으로 직접 입력하세요." />
          <TimePicker id="time-entry" label="직접 입력" helperText="9:05 또는 0905를 입력한 뒤 Enter를 누르면 09:05로 정리합니다." />
        </div>
        <p role="status" className="component-helper">확정된 시간: {time ?? '선택하지 않음'}</p>
      </ExampleSource>
    </Section>
    <Section id="time-picker-usage" numbered={false} title="사용 기준" description="날짜 없이 하루 안의 시각만 다룰 때 TimePicker를 사용합니다. 값은 HH:mm 또는 HH:mm:ss 문자열입니다.">
      <ul className="site-stack">
        <li>TimePicker는 알림 시간·운영 시작 시간처럼 날짜와 관계없이 반복되는 시각에 사용합니다.</li>
        <li>특정 날짜의 일정처럼 날짜와 시각이 함께 의미를 가지거나 자정을 넘는 기간은 <a className="foundation-token-link" href="#/components/datetime-picker">DateTimePicker</a>나 DateTimeRangePicker를 사용합니다.</li>
        <li>마감일처럼 시각이 필요 없는 값은 <a className="foundation-token-link" href="#/components/date-picker">DatePicker</a>를 사용합니다.</li>
        <li>같은 날의 시작·종료 시각은 TimePicker 두 개에 min·max를 연결해 구성합니다.</li>
        <li>오전·오후 회차처럼 고를 수 있는 시각이 몇 개로 정해져 있으면 Select로 제공합니다.</li>
      </ul>
    </Section>
    <Section title="범위와 분 단위" description="선택 목록과 직접 입력에 같은 범위·분 단위 검증을 적용합니다. 허용되지 않는 시간은 비활성으로 표시합니다.">
      <ExampleFrame
        language="tsx"
        label="범위와 분 단위 코드"
        code={`<TimePicker
  label="예약 가능 시간"
  min="09:00"
  max="18:00"
  defaultValue="10:30"
  minuteStep={30}
  helperText="09:00–18:00 사이에서 30분 단위로 선택합니다."
/>
<TimePicker label="정각 시간" defaultValue="14:00" minuteStep={60} helperText="분은 00만 선택할 수 있습니다." />`}
      >
        <Grid container columns={{xs:1,sm:2}} rowGap={24} columnGap={32} alignItems="start" className="site-field-grid">
          <TimePicker id="time-bounded" label="예약 가능 시간" min="09:00" max="18:00" defaultValue="10:30" minuteStep={30} helperText="09:00–18:00 사이에서 30분 단위로 선택합니다." />
          <TimePicker id="time-hourly" label="정각 시간" defaultValue="14:00" minuteStep={60} helperText="분은 00만 선택할 수 있습니다." />
        </Grid>
      </ExampleFrame>
    </Section>
    <Section title="초 선택" description="초 선택을 켜면 시·분·초를 같은 너비의 패널에서 선택합니다.">
      <ExampleFrame
        language="tsx"
        label="초 선택 시간 코드"
        code={`<TimePicker
  label="초 단위 시간"
  name="preciseTime"
  showSeconds
  secondStep={5}
  defaultValue="09:30:15"
  min="09:00:10"
  max="18:00:50"
/>`}
      >
        <div className="site-stack" style={{maxWidth:360}}>
          <TimePicker id="time-seconds" label="초 단위 시간" name="preciseTime" showSeconds secondStep={5} defaultValue="09:30:15" min="09:00:10" max="18:00:50" helperText="5초 단위로 선택하거나 HH:mm:ss 형식으로 입력하세요." />
        </div>
      </ExampleFrame>
    </Section>
    <Section title="입력 상태" description="읽기 전용·비활성·부모 오류 메시지를 기존 필드와 같은 방식으로 표시합니다.">
      <ExampleFrame
        language="tsx"
        label="시간 입력 상태 코드"
        code={`<TimePicker label="읽기 전용 시간" defaultValue="09:30" readOnly />
<TimePicker label="비활성 시간" defaultValue="09:30" disabled />
<TimePicker label="오류 상태" defaultValue="08:30" error="운영 시간 안에서 선택해주세요." />`}
      >
        <Grid container columns={{xs:1,sm:2}} rowGap={24} columnGap={32} alignItems="start" className="site-field-grid">
          <TimePicker label="읽기 전용 시간" defaultValue="09:30" readOnly />
          <TimePicker label="비활성 시간" defaultValue="09:30" disabled />
          <TimePicker label="오류 상태" defaultValue="08:30" error="운영 시간 안에서 선택해주세요." />
        </Grid>
      </ExampleFrame>
    </Section>
    <Section title="폼 입력과 초기화" description="필수 입력을 검증하고 확정된 시간만 폼에 제출합니다. 초기화하면 최초 기본값으로 돌아갑니다.">
      <ExampleFrame
        language="tsx"
        label="폼 입력과 초기화 코드"
        code={`<form
  onSubmit={(event) => {
    event.preventDefault();
    const time = new FormData(event.currentTarget).get("notificationTime");
  }}
>
  <TimePicker label="알림 시간" name="notificationTime" required minuteStep={15} />
  <Button type="submit">예약하기</Button>
  <Button type="reset" variant="outline">
    초기화
  </Button>
</form>`}
      >
        <form className="site-stack" style={{maxWidth:360}} onReset={()=>setMessage('')} onSubmit={event=>{
          event.preventDefault();
          setMessage(`${new FormData(event.currentTarget).get('notificationTime')}에 알림을 예약했습니다.`);
        }}>
          <TimePicker id="time-required" label="알림 시간" name="notificationTime" required minuteStep={15} helperText="시간을 선택하거나 0915처럼 입력해주세요." />
          <div className="site-row"><Button type="submit">예약하기</Button><Button type="reset" variant="outline">초기화</Button></div>
          <p role="status" className="component-helper">{message}</p>
        </form>
      </ExampleFrame>
    </Section>
    <Section title="사이즈" description="SM·MD·LG 필드에 같은 시간 선택 동작을 제공합니다.">
      <ExampleFrame
        language="tsx"
        label="시간 선택 크기 코드"
        code={`{(["sm", "md", "lg"] as const).map((size) => (
  <TimePicker key={size} size={size} label={\`\${size.toUpperCase()} 시간\`} defaultValue="14:30" minuteStep={15} />
))}`}
      >
        <Grid container columns={{xs:1,md:3}} gap={24} alignItems="start" className="site-size-grid">{(['sm','md','lg'] as const).map(size=><TimePicker key={size} label={`${size.toUpperCase()} 시간`} size={size} defaultValue="14:30" minuteStep={15} />)}</Grid>
      </ExampleFrame>
    </Section>
    <TimePickerVariantDemo />
    <TemporalFieldFormExample kind="time" />
    <Section title="속성" description="시간은 날짜·시간대 변환 없이 HH:mm 또는 초 선택 시 HH:mm:ss 문자열로 주고받습니다. 빈 값은 null입니다.">
      <p className="site-caption">{publicAPINote}</p>
      <ReferenceTable label="TimePicker 속성" contracts="TimePicker" rows={props} />
      <p className="site-caption">min은 max보다 늦을 수 없습니다. 자정을 넘는 기간은 날짜를 포함하는 DateTimePicker를 사용하세요. minuteStep이 범위와 맞지 않아 선택할 시간이 없으면 확인을 비활성으로 표시합니다.</p>
    </Section>
    <Section title="이벤트" description="제어형 value를 사용하면 onValueChange에서 부모 상태를 갱신하세요.">
      <ReferenceTable label="TimePicker 이벤트" rows={[
        ['onValueChange','(value: TimeValue) => void','직접 입력의 Enter·포커스 이동 또는 패널 확인에서 검증을 통과한 변경값을 전달합니다. 필수 입력이 아닐 때 비우면 null을 전달합니다.'],
        ['onValidityChange','(valid: boolean, message: string) => void','입력한 글자를 시각으로 확정할 수 있는지가 바뀌면 전달합니다. 입력하는 동안 바로 호출하므로 저장 버튼을 누르기 전에 막을 수 있습니다.'],
        ['확인 / 취소','패널 동작','확인 전에는 값과 폼 제출값이 바뀌지 않습니다. 취소·Escape·바깥 클릭은 선택 중인 변경을 버립니다.'],
      ]} />
    </Section>
    <Section id="time-keyboard" title="키보드" description="패널에서 고른 시간은 확인을 눌러야 반영됩니다. 한글 조합 중에는 입력의 키 동작을 실행하지 않습니다.">
      <KeyboardTable label="TimePicker 키보드" rows={[
        ['Alt + ↓','시간 입력','패널 열기','시간 선택 패널을 열고 입력값의 시, 값이 없으면 첫 허용 시에 포커스합니다.'],
        ['Enter','시간 입력','검증·확정','9:05·905·오전 9시 5분 같은 입력을 09:05 형식으로 정리해 확정하고 폼의 암묵적 제출을 막습니다.'],
        ['Enter / Space','시간 선택 버튼·시간 항목','열기·선택','시간 선택 버튼은 패널을 열거나 닫습니다. 시·분·초 항목은 선택 중인 값을 바꿉니다.'],
        ['↑ / ↓','시·분·초 목록','한 항목 이동','허용된 항목 사이를 이동하며 이동한 항목을 바로 선택합니다. 비활성 항목은 건너뜁니다.'],
        ['PageUp / PageDown','시·분·초 목록','5개 항목 이동','허용된 항목 기준으로 5개씩 이동하며 목록의 처음과 끝에서 멈춥니다.'],
        ['Home / End','시·분·초 목록','처음·끝','처음 또는 마지막 허용 항목으로 이동합니다.'],
        ['Tab / Shift+Tab','시간 선택 패널','기본 탐색','시·분·초 목록과 취소·확인 버튼을 이동합니다. 각 목록은 선택된 항목 하나만 Tab 순서에 포함합니다.'],
        ['Escape','시간 선택 패널','취소','선택 중인 변경을 버리고 패널을 닫은 뒤 시간 선택 버튼으로 포커스를 돌립니다.'],
      ]} />
    </Section>
    {/* The React example keeps doc-components-time-picker-section-11 for shared links. */}
    <Section id="time-picker-style" title="스타일" description="size와 className으로 크기와 배치를 정하고, 기존 입력·팝업·목록의 디자인 토큰을 공유합니다.">
      <ReferenceTable label="TimePicker 스타일" rows={[
        ['className','지원 속성','라벨·입력·문구를 감싼 바깥 요소입니다. 필드의 너비를 지정합니다.'],
        ['classNames.popup','지원 속성','시간 선택 팝업입니다. 기본 너비는 280px이며 화면 안으로 제한합니다. 열려 있을 때만 있습니다.'],
        ['--ids-control-base-height / --ids-space-03','공유 크기 토큰','입력 높이와 좌우 여백입니다. SM·MD·LG를 먼저 적용하세요.'],
        ['--ids-surface-raised / --ids-surface / --ids-surface-selected','공유 색상 토큰','기본 배경, 보조 배경, 선택된 시간의 배경입니다.'],
        ['--ids-border / --ids-control-radius / --ids-focus','공유 테두리·포커스 토큰','테두리, 모서리, 키보드 포커스 표시에 사용합니다.'],
      ]} />
      <ClassNamesTable label="TimePicker classNames" rows={[
        ["label", "입력의 라벨입니다.", "1개"],
        ["input", "시간을 입력하는 요소입니다.", "1개"],
        ["popup", "시간 목록과 확인·취소 버튼을 담은 팝업입니다.", "열려 있을 때 1개"],
        ["helperText", "입력 도움말입니다.", "표시할 때 1개"],
        ["error", "입력 오류 문구입니다.", "오류가 있을 때 1개"],
      ]} />
      <StateTable label="TimePicker 상태 속성" rows={[
        ["input", 'aria-invalid="true"', "입력 오류나 외부 오류가 있을 때", '속성이 없거나 "false"입니다.'],
        ["popup 안의 시·분·초 항목", 'aria-selected="true"', "현재 선택한 항목", '다른 항목은 "false"입니다.'],
        ["popup 안의 시·분·초 항목", "disabled", "선택할 수 없는 시각", "속성이 없습니다."],
      ]} />
      <CodeBlock language="css" aria-label="TimePicker 스타일 코드" copy code={`/* <TimePicker label="시작 시간" className="schedule-time"
     classNames={{ popup: 'schedule-time-popup' }} /> */
.schedule-time { max-width: 320px; }
.schedule-time-popup { border-radius: 8px; }`} />
    </Section>
  </>;
}

export const timePickerUsage = `import { useState } from 'react';
import { TimePicker, type TimeValue } from '@idenflu/idf-ui-react';
import '@idenflu/idf-ui-react/styles.css';

export function ScheduleTime() {
  const [time, setTime] = useState<TimeValue>('09:30');

  return <TimePicker label="시작 시간" name="startTime"
    value={time} onValueChange={setTime}
    min="09:00" max="18:00" minuteStep={15}
    className="schedule-time" size="md" required
    helperText="09:00–18:00, 15분 단위로 선택해주세요." />;
}`;
