import { ExampleSource } from "../../../components/ExampleSource";
import completeExamples from "../../../dist/complete-examples.json";
import sources from "../../../dist/demo-sources.json";
import { DatePickerAPIReference } from "./api-reference";
import { TemporalFieldFormExample } from "../../../temporal-field-form-example";
import { DateBindingExample } from "./binding-example";
import { DatePickerVariantDemo } from "./variant-demo";
import { DateRangeLayoutDemo } from "./range-layout-demo";
import { DateLabelPositionDemo } from "./label-position-demo";
import { DatePickerLocaleDemo } from "./locale-demo";
import { DateJumpDemo } from "./jump-demo";
import { DateMotionExample } from "./motion.example";
import { DateRangePresetsDemo } from "./range-presets-demo";
import { DateUnavailableDemo } from "./unavailable-dates-demo";
import { UnavailableRangeExample } from "./unavailable-range.example";
import { DatePickerPlaygroundDemos, DateRangePickerPlaygroundDemos } from "./playground-demo";
import { Grid, DatePicker, DateRangePicker } from "@idenflu/idf-ui-react";
import { ExampleFrame } from "../../../components/ExampleFrame";
import { Section } from "../../../components/Section";
import { sizes } from "../control-sizes";

export function DateDemos() {
  return (
    <>
      <Section
        title="날짜 선택"
        description="직접 입력하거나 달력에서 선택합니다. 숫자 8자리 입력도 날짜 형식으로 정리합니다."
      >
        <ExampleFrame
          language="tsx"
          label="날짜 선택 코드"
          code={`<DatePicker label="날짜" helperText="YYYY-MM-DD 또는 숫자 8자리로 입력해주세요." />
<DatePicker
  label="범위 제한 날짜"
  min="2026-11-01"
  max="2026-11-30"
  defaultValue="2026-11-02"
  helperText="2026년 11월 안에서 선택합니다."
/>`}
        >
          <Grid
            container
            columns={{ xs: 1, sm: 2 }}
            rowGap={24}
            columnGap={32}
            alignItems="start"
            className="site-field-grid"
          >
            <DatePicker
              label="날짜"
              helperText="YYYY-MM-DD 또는 숫자 8자리로 입력해주세요."
            />
            <DatePicker
              label="범위 제한 날짜"
              min="2026-11-01"
              max="2026-11-30"
              defaultValue="2026-11-02"
              helperText="2026년 11월 안에서 선택합니다."
            />
          </Grid>
        </ExampleFrame>
      </Section>
      <Section
        id="date-usage"
        numbered={false}
        title="사용 기준"
        description="시간 없이 날짜만 다룰 때 DatePicker와 DateRangePicker를 사용합니다. 값은 시간대가 없는 YYYY-MM-DD 문자열입니다."
      >
        <ul className="site-stack">
          <li>DatePicker는 마감일·생년월일처럼 날짜 하나를 입력할 때 사용합니다.</li>
          <li>DateRangePicker는 조회 기간·휴가 기간처럼 시작일과 종료일을 함께 입력할 때 사용합니다. 폼에는 시작·종료 값을 각각 제출합니다.</li>
          <li>DateRangePicker는 필드 폭이 18em보다 좁으면 두 줄로 바뀝니다. 조회 행처럼 높이가 일정해야 하면 rangeLayout="inline"과 18em 이상의 폭을, 항상 두 줄이어야 하면 rangeLayout="stacked"를 지정합니다.</li>
          <li>회의·예약처럼 같은 날짜 안에서도 시각이 의미를 가지면 <a className="foundation-token-link" href="#/components/datetime-picker">DateTimePicker</a>나 DateTimeRangePicker를 사용합니다.</li>
          <li>알림 시간·운영 시작 시간처럼 날짜와 관계없이 반복되는 시각에는 <a className="foundation-token-link" href="#/components/time-picker">TimePicker</a>를 사용합니다.</li>
          <li>날짜 하나를 받는 폼은 <a className="foundation-token-link" href="#/patterns/form/project?section=form-booking">일정 예약</a>에서, 기간으로 목록을 조회하는 화면은 <a className="foundation-token-link" href="#/patterns/project-list">조회와 목록</a>에서 확인합니다.</li>
        </ul>
      </Section>
      <DatePickerPlaygroundDemos />
      <Section
        title="기간 선택"
        description="달력에서 시작일과 종료일을 차례로 선택하고, 입력으로 수정할 수도 있습니다."
      >
        <ExampleFrame
          language="tsx"
          label="기간 선택 코드"
          code={`<DateRangePicker label="기간" helperText="시작일과 종료일을 선택하세요." />
<DateRangePicker label="선택된 기간" defaultValue={["2026-11-02", "2026-11-06"]} />`}
        >
          <Grid
            container
            columns={{ xs: 1, sm: 2 }}
            rowGap={24}
            columnGap={32}
            alignItems="start"
            className="site-field-grid"
          >
            <DateRangePicker
              label="기간"
              helperText="시작일과 종료일을 선택하세요."
            />
            <DateRangePicker
              label="선택된 기간"
              defaultValue={["2026-11-02", "2026-11-06"]}
            />
          </Grid>
        </ExampleFrame>
      </Section>
      <DateRangePickerPlaygroundDemos />
      {/* Unnumbered so the generated addresses of the following sections stay the same. */}
      <DateJumpDemo />
      <Section
        id="date-motion"
        numbered={false}
        title="달 이동 방향"
        description="달력을 열고 상단 화살표를 누르면 다음 달은 오른쪽에서, 이전 달은 왼쪽에서 들어옵니다. 연도·월 목록도 같은 방향으로 움직이며 제목과 요일은 제자리에 있습니다. 속도는 가장 가까운 data-motion을 따르고, 없음이나 운영체제의 동작 줄이기에서는 바로 바뀝니다."
      >
        <ExampleFrame language="tsx" label="달 이동 방향 코드" maxHeight={480} code={sources["date-picker/motion"]}>
          <DateMotionExample />
        </ExampleFrame>
      </Section>
      <DateUnavailableDemo />
      <Section
        id="date-range-unavailable"
        numbered={false}
        title="휴무일을 포함하는 기간"
        description="두 필드에서 2026년 12월 18일 금요일부터 21일 월요일까지 골라 보세요. 시설 예약은 주말을 지나는 기간을 막고, 배송은 출발일과 도착일만 확인합니다."
      >
        <ExampleFrame language="tsx" label="휴무일을 포함하는 기간 코드" maxHeight={480} code={sources["date-picker/unavailable-range"]}>
          <UnavailableRangeExample />
        </ExampleFrame>
        <dl className="detail-list">
          <div>
            <dt>중간 날짜 검사</dt>
            <dd>
              기본값은 시작일부터 종료일까지 모든 날짜를 확인합니다. 시작일을 고르면 휴무일 건너편의 날짜도 선택할 수 없습니다. 다른 시작일을 고르려면 지우기를 누르세요. 중간의 휴무일을 허용하려면 allowDisabledDatesInRange를 지정합니다.
            </dd>
          </div>
          <div>
            <dt>직접 입력</dt>
            <dd>
              달력과 같은 규칙으로 확인합니다. 막힌 기간은 처음 걸리는 날짜를 오류에 적고, onValueChange로 전달하거나 폼에 제출하지 않습니다. 기간이 길면 날짜마다 isDateDisabled를 호출하므로 min과 max로 범위를 제한하세요.
            </dd>
          </div>
          <div>
            <dt>제출 시점의 재확인</dt>
            <dd>휴일 목록과 남은 자리는 앱이 관리합니다. 화면을 연 뒤에 마감된 날짜는 서버가 제출을 받을 때 다시 확인해야 합니다.</dd>
          </div>
        </dl>
      </Section>
      <DateRangePresetsDemo />
      <Section title="입력 상태">
        <ExampleFrame
          language="tsx"
          label="날짜 입력 상태 코드"
          code={`<DatePicker label="읽기 전용 날짜" defaultValue="2026-11-02" readOnly />
<DatePicker label="비활성 날짜" disabled />
<DateRangePicker label="읽기 전용 기간" defaultValue={["2026-11-02", "2026-11-06"]} readOnly />
<DateRangePicker label="비활성 기간" disabled />`}
        >
          <Grid
            container
            columns={{ xs: 1, sm: 2 }}
            rowGap={24}
            columnGap={32}
            alignItems="start"
            className="site-field-grid"
          >
            <DatePicker
              label="읽기 전용 날짜"
              defaultValue="2026-11-02"
              readOnly
            />
            <DatePicker label="비활성 날짜" disabled />
            <DateRangePicker
              label="읽기 전용 기간"
              defaultValue={["2026-11-02", "2026-11-06"]}
              readOnly
            />
            <DateRangePicker label="비활성 기간" disabled />
          </Grid>
        </ExampleFrame>
      </Section>
      <Section title="사이즈">
        <ExampleFrame
          language="tsx"
          label="날짜 선택 크기 코드"
          code={`{(["sm", "md", "lg"] as const).map((size) => (
  <DatePicker key={size} size={size} label={\`\${size.toUpperCase()} 날짜\`} />
))}
{(["sm", "md", "lg"] as const).map((size) => (
  <DateRangePicker key={size} size={size} label={\`\${size.toUpperCase()} 기간\`} />
))}`}
        >
          <Grid
            container
            columns={{ xs: 1, md: 3 }}
            gap={24}
            alignItems="start"
            className="site-size-grid"
          >
            {sizes.map((size) => (
              <DatePicker
                key={size}
                label={`${size.toUpperCase()} 날짜`}
                size={size}
              />
            ))}
          </Grid>
          <Grid
            container
            columns={{ xs: 1, md: 3 }}
            gap={24}
            alignItems="start"
            className="site-size-grid"
          >
            {sizes.map((size) => (
              <DateRangePicker
                key={size}
                label={`${size.toUpperCase()} 기간`}
                size={size}
              />
            ))}
          </Grid>
        </ExampleFrame>
      </Section>
      <DatePickerVariantDemo />
      {/* Unnumbered so the generated addresses of the following sections stay the same. */}
      <DateRangeLayoutDemo />
      <DateLabelPositionDemo />
      <Section
        id="date-binding"
        title="값 바인딩과 폼 제출"
        description="날짜·기간의 확정값과 폼 제출 이름을 확인합니다. 기간은 시작·종료 이름으로 나뉘며 날짜 문자열에 시간대를 붙이지 않습니다."
      >
        <ExampleSource id="doc-components-date-picker-section-11" code={completeExamples["components/date-picker"]} title="값 바인딩과 폼 제출 전체 TSX">
          <DateBindingExample />
        </ExampleSource>
      </Section>
      <TemporalFieldFormExample kind="date" />
      <DatePickerLocaleDemo />
      <DatePickerAPIReference />
    </>
  );
}
