import * as React from 'react';
import { Grid, DateTimePicker, DateTimeRangePicker } from '@idenflu/idf-ui-react';
import { ExampleFrame } from '../../../components/ExampleFrame';
import { Section } from '../../../components/Section';
import {DateTimeAPIReference} from './api-reference';
import {TemporalFieldFormExample} from '../../../temporal-field-form-example';
import { DateTimeVariantDemo } from './variant-demo';
import { DateTimeRangeLayoutDemo } from './range-layout-demo';
import { ReferenceTable } from '../field-api-table';

const sizes = ['sm', 'md', 'lg'] as const;
const displayValue = (value: string | null) => value ? value.replace('T', ' ') : '선택하지 않음';

export function DateTimeDemos() {
  const [value, setValue] = React.useState<string | null>('2026-11-12T14:30');
  const [range, setRange] = React.useState<readonly [string | null, string | null]>(['2026-11-12T09:00', '2026-11-12T17:30']);
  const [history, setHistory] = React.useState<string | null>('2026-11-12T14:30');

  return <>
    <Section title="날짜와 시간 선택" description="달력과 시·분 목록에서 값을 고른 뒤 확인합니다. 취소하면 확정된 값은 유지됩니다.">
      <ExampleFrame
        language="tsx"
        label="날짜와 시간 선택 코드"
        code={`const [value, setValue] = useState<DateTimeValue>("2026-11-12T14:30");

<DateTimePicker
  name="eventAt"
  label="날짜 및 시간"
  value={value}
  onValueChange={setValue}
  minuteStep={15}
  helperText="15분 단위로 선택합니다. 날짜와 시간을 직접 수정할 수도 있습니다."
/>
<DateTimePicker
  label="직접 입력"
  helperText="YYYY-MM-DD HH:mm 또는 숫자 12자리로 입력한 뒤 Enter를 누르세요."
/>`}
      >
        <div className="site-stack" style={{ maxWidth: 560 }}>
          <DateTimePicker id="datetime-basic" name="eventAt" label="날짜 및 시간" value={value} onValueChange={setValue} minuteStep={15} helperText="15분 단위로 선택합니다. 날짜와 시간을 직접 수정할 수도 있습니다." />
          <DateTimePicker id="datetime-entry" label="직접 입력" helperText="YYYY-MM-DD HH:mm 또는 숫자 12자리로 입력한 뒤 Enter를 누르세요." />
        </div>
        <p role="status" className="site-caption">확정된 일시: {displayValue(value)}</p>
      </ExampleFrame>
    </Section>

    <Section id="datetime-usage" numbered={false} title="사용 기준" description="날짜와 시각이 함께 의미를 가질 때 DateTimePicker를 사용합니다. 값은 시간대가 없는 YYYY-MM-DDTHH:mm 문자열입니다.">
      <ul className="site-stack">
        <li>DateTimePicker는 회의 시작·게시 예약처럼 특정 날짜의 시각 하나를 입력할 때 사용합니다.</li>
        <li>DateTimeRangePicker는 예약·이용 기간처럼 시작과 종료 일시가 모두 필요할 때 사용합니다. 자정을 넘거나 여러 날에 걸친 기간도 입력할 수 있습니다.</li>
        <li>DateTimeRangePicker는 필드 폭이 27em보다 좁으면 두 줄로 바뀝니다. 조회 행처럼 높이가 일정해야 하면 rangeLayout="inline"과 27em 이상의 폭을, 항상 두 줄이어야 하면 rangeLayout="stacked"를 지정합니다.</li>
        <li>마감일처럼 시각이 의미 없는 값은 <a className="foundation-token-link" href="#/components/date-picker">DatePicker</a>나 DateRangePicker로, 알림 시간처럼 날짜와 관계없이 반복되는 시각은 <a className="foundation-token-link" href="#/components/time-picker">TimePicker</a>로 입력합니다.</li>
        <li>입력값에는 시간대가 없습니다. UTC로 저장한다면 서비스 기준 시간대를 정해 변환하세요.</li>
      </ul>
    </Section>

    <Section title="초 선택" description="초 선택을 켜면 같은 너비의 패널에서 시·분·초를 선택합니다.">
      <ExampleFrame
        language="tsx"
        label="초 선택 코드"
        code={`<DateTimePicker
  label="초 단위 일시"
  showSeconds
  secondStep={5}
  defaultValue="2026-11-12T14:30:15"
  helperText="5초 단위로 선택하거나 YYYY-MM-DD HH:mm:ss 형식으로 입력하세요."
/>`}
      >
        <DateTimePicker id="datetime-seconds" label="초 단위 일시" showSeconds secondStep={5} defaultValue="2026-11-12T14:30:15" helperText="5초 단위로 선택하거나 YYYY-MM-DD HH:mm:ss 형식으로 입력하세요." />
      </ExampleFrame>
    </Section>

    <Section title="날짜·시간 범위" description="시작 날짜와 시간을 고른 뒤 다음을 눌러 종료 일시를 선택합니다. 확인하면 전체 기간이 반영됩니다.">
      <ExampleFrame
        language="tsx"
        label="날짜·시간 범위 코드"
        code={`const [range, setRange] = useState<DateTimeRangeValue>(["2026-11-12T09:00", "2026-11-12T17:30"]);

<DateTimeRangePicker
  name="booking"
  label="이용 기간"
  startLabel="이용 시작 일시"
  endLabel="이용 종료 일시"
  value={range}
  onValueChange={setRange}
  minuteStep={15}
/>
<DateTimeRangePicker
  label="여러 날에 걸친 일정"
  startLabel="일정 시작 일시"
  endLabel="일정 종료 일시"
  defaultValue={["2026-11-12T14:30", "2026-11-16T18:00"]}
  minuteStep={15}
/>`}
      >
        <div className="site-stack" style={{ maxWidth: 720 }}>
          <DateTimeRangePicker id="datetime-range" name="booking" label="이용 기간" startLabel="이용 시작 일시" endLabel="이용 종료 일시" value={range} onValueChange={setRange} minuteStep={15} helperText="시작 일시 선택 → 다음 → 종료 일시 선택 → 확인 순서로 진행하세요. 종료는 시작보다 빠를 수 없습니다." />
          <p role="status" className="site-caption">확정된 기간: {displayValue(range[0])} – {displayValue(range[1])}</p>
          <DateTimeRangePicker id="datetime-range-empty" label="새 기간 선택" startLabel="새 기간 시작 일시" endLabel="새 기간 종료 일시" minuteStep={15} helperText="빈 상태에서 시작 날짜와 시간을 선택한 뒤 다음을 눌러 종료 일시를 지정해보세요." />
          <DateTimeRangePicker id="datetime-multiday" label="여러 날에 걸친 일정" startLabel="일정 시작 일시" endLabel="일정 종료 일시" defaultValue={['2026-11-12T14:30', '2026-11-16T18:00']} minuteStep={15} />
        </div>
      </ExampleFrame>
    </Section>

    {/* Unnumbered so the generated addresses of the following sections stay the same. */}
    <Section id="datetime-jump" numbered={false} title="연도와 월로 바로 이동" description="달력 제목의 연도·월 버튼으로 3열 4행의 연도·월 목록을 열어 먼 날짜로 이동합니다. 탐색하는 동안 고른 시·분과 범위의 현재 단계는 유지되고, 확인을 눌러야 값이 반영됩니다. 취소하면 확정된 값은 그대로입니다.">
      <ExampleFrame
        language="tsx"
        label="연도와 월로 바로 이동 코드"
        code={`const [history, setHistory] = useState<DateTimeValue>("2026-11-12T14:30");

{/* 연도·월 버튼은 기본으로 제공되며 확인 전에는 값이 바뀌지 않습니다. */}
<DateTimePicker
  label="작업 이력 일시"
  value={history}
  onValueChange={setHistory}
  min="2022-01-01T00:00"
  max="2026-12-31T23:45"
  minuteStep={15}
/>
<DateTimeRangePicker
  label="장기 예약"
  startLabel="장기 예약 시작 일시"
  endLabel="장기 예약 종료 일시"
  defaultValue={["2026-11-12T09:00", "2026-11-12T18:00"]}
  minuteStep={30}
/>`}
      >
        <div className="site-stack" style={{ maxWidth: 720 }}>
          <DateTimePicker id="datetime-jump-single" label="작업 이력 일시" value={history} onValueChange={setHistory} min="2022-01-01T00:00" max="2026-12-31T23:45" minuteStep={15} helperText="2022–2026년 안에서 선택합니다. 고를 수 있는 날짜가 없는 연도·월은 비활성화합니다." />
          <p role="status" aria-label="바로 이동 확정 일시" className="site-caption">바로 이동 후 확정값 {displayValue(history)}</p>
          <DateTimeRangePicker id="datetime-jump-range" label="장기 예약" startLabel="장기 예약 시작 일시" endLabel="장기 예약 종료 일시" defaultValue={['2026-11-12T09:00', '2026-11-12T18:00']} minuteStep={30} helperText="종료 단계에서 다음 해의 월로 바로 이동해 종료 일시를 고를 수 있습니다." />
        </div>
      </ExampleFrame>
    </Section>

    <Section title="선택 범위와 시간 단위" description="날짜뿐 아니라 같은 날의 시작·종료 시간까지 제한합니다. 허용되지 않는 값은 입력해도 확정되지 않습니다.">
      <ExampleFrame
        language="tsx"
        label="선택 범위와 시간 단위 코드"
        code={`<DateTimePicker
  label="예약 가능 시간"
  defaultValue="2026-11-12T10:30"
  min="2026-11-12T09:00"
  max="2026-11-12T18:00"
  minuteStep={30}
/>`}
      >
        <Grid container columns={{xs:1,sm:2}} rowGap={24} columnGap={32} alignItems="start" className="site-field-grid">
          <DateTimePicker id="datetime-bounded" label="예약 가능 시간" defaultValue="2026-11-12T10:30" min="2026-11-12T09:00" max="2026-11-12T18:00" minuteStep={30} helperText="2026년 11월 12일 09:00–18:00, 30분 단위로 선택합니다." />
        </Grid>
      </ExampleFrame>
    </Section>

    <Section title="입력 상태" description="읽기 전용은 값을 확인할 수 있고, 비활성 상태는 입력과 팝업 조작을 막습니다.">
      <ExampleFrame
        language="tsx"
        label="일시 입력 상태 코드"
        code={`<DateTimePicker label="읽기 전용 일시" defaultValue="2026-11-12T14:30" readOnly />
<DateTimePicker label="비활성 일시" defaultValue="2026-11-12T14:30" disabled />
<DateTimeRangePicker
  label="읽기 전용 기간"
  defaultValue={["2026-11-12T09:00", "2026-11-12T17:30"]}
  readOnly
/>
<DateTimeRangePicker
  label="비활성 기간"
  defaultValue={["2026-11-12T09:00", "2026-11-12T17:30"]}
  disabled
/>`}
      >
        <Grid container columns={{xs:1,sm:2}} rowGap={24} columnGap={32} alignItems="start" className="site-field-grid">
          <DateTimePicker id="datetime-readonly" label="읽기 전용 일시" defaultValue="2026-11-12T14:30" readOnly />
          <DateTimePicker id="datetime-disabled" label="비활성 일시" defaultValue="2026-11-12T14:30" disabled />
        </Grid>
        <div className="site-stack" style={{ maxWidth: 720 }}>
          <DateTimeRangePicker id="datetime-range-readonly" label="읽기 전용 기간" startLabel="읽기 전용 시작 일시" endLabel="읽기 전용 종료 일시" defaultValue={['2026-11-12T09:00', '2026-11-12T17:30']} readOnly />
          <DateTimeRangePicker id="datetime-range-disabled" label="비활성 기간" startLabel="비활성 시작 일시" endLabel="비활성 종료 일시" defaultValue={['2026-11-12T09:00', '2026-11-12T17:30']} disabled />
        </div>
      </ExampleFrame>
    </Section>

    <Section title="사이즈" description="단일 선택과 범위 선택 모두 같은 SM·MD·LG 크기 기준을 사용합니다.">
      <ExampleFrame
        language="tsx"
        label="일시 선택 크기 코드"
        code={`{(["sm", "md", "lg"] as const).map((size) => (
  <DateTimePicker
    key={size}
    size={size}
    label={\`\${size.toUpperCase()} 날짜·시간\`}
    defaultValue="2026-11-12T14:30"
    minuteStep={15}
  />
))}
{(["sm", "md", "lg"] as const).map((size) => (
  <DateTimeRangePicker
    key={size}
    size={size}
    label={\`\${size.toUpperCase()} 날짜·시간 범위\`}
    defaultValue={["2026-11-12T09:00", "2026-11-12T17:30"]}
    minuteStep={15}
  />
))}`}
      >
        <div className="site-stack" style={{ maxWidth: 720 }}>
          {sizes.map(size => <div className="site-stack" key={size}>
            <h3 className="site-example-title">{size.toUpperCase()}</h3>
            <DateTimePicker id={`datetime-size-${size}`} label={`${size.toUpperCase()} 날짜·시간`} size={size} defaultValue="2026-11-12T14:30" minuteStep={15} />
            <DateTimeRangePicker id={`datetime-range-size-${size}`} label={`${size.toUpperCase()} 날짜·시간 범위`} startLabel={`${size.toUpperCase()} 시작 일시`} endLabel={`${size.toUpperCase()} 종료 일시`} size={size} defaultValue={['2026-11-12T09:00', '2026-11-12T17:30']} minuteStep={15} />
          </div>)}
        </div>
      </ExampleFrame>
    </Section>
    <DateTimeVariantDemo />
    {/* Unnumbered so the generated addresses of the following sections stay the same. */}
    <DateTimeRangeLayoutDemo />
    <TemporalFieldFormExample kind="datetime" />
    {/* Unnumbered so the following React example keeps its generated section address. */}
    <DateTimeAPIReference />
    <Section id="datetime-keyboard" numbered={false} title="키보드" description="패널에서 고른 값은 확인을 눌러야 반영됩니다. 날짜 이동은 DatePicker 달력과 같은 키를 사용합니다.">
      <ReferenceTable label="DateTimePicker 키보드" rows={[
        ['Alt + ↓','일시 입력','패널 열기','달력과 시간 선택 패널을 열고 날짜에 포커스합니다. 범위의 종료 입력에서 누르면 시작 일시가 올바를 때 종료 단계로 엽니다.'],
        ['Enter','일시 입력','검증·확정','입력한 일시를 검증·확정하고 폼의 암묵적 제출을 막습니다. 한글 조합 중에는 실행하지 않습니다.'],
        ['Enter / Space','달력 버튼·날짜·시간 항목','열기·선택','달력 버튼은 패널을 열거나 닫습니다. 날짜와 시·분·초 항목은 선택 중인 값을 바꿉니다.'],
        ['← / → · ↑ / ↓','달력 날짜','하루·한 주','하루 또는 한 주 단위로 이동하며 min·max 범위 안으로 제한합니다.'],
        ['Home / End','달력 날짜','주 처음·끝','일요일 또는 토요일로 이동합니다.'],
        ['PageUp / PageDown · Shift','달력 날짜','월·연도 이동','한 달씩 이동하며 Shift와 함께 누르면 1년씩 이동합니다.'],
        ['Enter / Space','연도·월 버튼·항목','목록 열기·선택','연도·월 버튼은 날짜 칸을 3열 4행의 목록으로 바꿉니다. 연도를 고르면 월 목록을, 월을 고르면 그 달의 날짜를 열며 선택 중인 시·분·초는 유지합니다.'],
        ['← / → · ↑ / ↓ · Home / End · PageUp / PageDown','연도·월 목록','항목 이동','한 칸·한 줄씩 이동하고 Home·End는 줄의 처음·끝으로 이동합니다. PageUp·PageDown은 월 목록에서 1년, 연도 목록에서 12년씩 이동하며 선택할 수 없는 연도·월로는 이동하지 않습니다.'],
        ['↑ / ↓ · PageUp / PageDown · Home / End','시·분·초 목록','항목 이동','허용된 항목 사이를 이동하며 이동한 항목을 바로 선택합니다. ↑·↓는 한 항목, PageUp·PageDown은 5개 항목씩 이동하고 Home·End는 처음·끝으로 이동합니다.'],
        ['Tab / Shift+Tab','일시 선택 패널','기본 탐색','범위 단계, 이전 버튼, 연도·월 버튼, 다음 버튼, 날짜, 시·분·초 목록, 패널 하단 버튼 순서로 이동합니다. 달력과 각 목록은 선택된 항목 하나만 Tab 순서에 포함합니다. 포커스가 필드 밖으로 나가면 패널을 닫습니다.'],
        ['Escape','일시 선택 패널','취소','연도·월 목록에서는 탐색만 취소하고 날짜 화면과 처음 누른 연도·월 버튼으로 돌아갑니다. 그 밖에서는 선택 중인 변경을 버리고 패널을 닫은 뒤 달력 버튼으로 포커스를 돌립니다.'],
      ]} />
    </Section>
  </>;
}
