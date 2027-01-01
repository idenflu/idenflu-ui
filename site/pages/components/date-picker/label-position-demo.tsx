import { Box, DatePicker, DateRangePicker, NumberField, TextField, TimePicker } from "@idenflu/idf-ui-react";
import { ExampleFrame } from "../../../components/ExampleFrame";
import { Section } from "../../../components/Section";

const code = `import { Box, DatePicker, DateRangePicker, NumberField, TextField, TimePicker } from '@idenflu/idf-ui-react';
import '@idenflu/idf-ui-react/styles.css';

export function InspectionPlanForm() {
  return <Box display="grid" gap={16} maxWidth={640}>
    <TextField label="점검 설비" labelPosition="left" defaultValue="컨베이어 3호기" />
    <DatePicker label="점검 예정일" labelPosition="left" defaultValue="2026-11-12" required
      helperText="설비 가동 일정과 겹치지 않는 날짜를 선택하세요." />
    <DateRangePicker label="자재 준비 기간" labelPosition="left"
      startLabel="자재 준비 시작일" endLabel="자재 준비 종료일"
      defaultValue={['2026-11-02', '2026-11-06']} />
    <TimePicker label="점검 시작 시각" labelPosition="left" defaultValue="09:30" />
    <NumberField label="예상 비용" labelPosition="left" defaultValue="125000" grouping unit="원" />
  </Box>;
}`;

export function DateLabelPositionDemo() {
  return (
    <Section
      id="date-label-position"
      numbered={false}
      title="왼쪽 라벨"
      description={'labelPosition="left"를 지정한 필드는 라벨과 입력의 시작 위치가 서로 맞습니다. 도움말과 오류는 입력 아래에 놓입니다. 화면이 600px 이하이면 라벨이 입력 위로 올라갑니다.'}
    >
      <ExampleFrame language="tsx" label="왼쪽 라벨 날짜 필드 코드" code={code}>
        <Box display="grid" gap={16} maxWidth={640}>
          <TextField label="점검 설비" labelPosition="left" defaultValue="컨베이어 3호기" />
          <DatePicker
            label="점검 예정일"
            labelPosition="left"
            defaultValue="2026-11-12"
            required
            helperText="설비 가동 일정과 겹치지 않는 날짜를 선택하세요."
          />
          <DateRangePicker
            label="자재 준비 기간"
            labelPosition="left"
            startLabel="자재 준비 시작일"
            endLabel="자재 준비 종료일"
            defaultValue={["2026-11-02", "2026-11-06"]}
          />
          <TimePicker label="점검 시작 시각" labelPosition="left" defaultValue="09:30" />
          <NumberField label="예상 비용" labelPosition="left" defaultValue="125000" grouping unit="원" />
        </Box>
      </ExampleFrame>
      <p className="component-helper">
        라벨 열의 너비는 120px이며 폼을 감싼 요소에 --ids-field-label-width를 지정해 한 번에 바꿉니다.
        기간 필드는 라벨을 뺀 입력 영역의 폭을 기준으로 두 줄 배치를 정합니다.
      </p>
    </Section>
  );
}
