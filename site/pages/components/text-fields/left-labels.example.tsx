import { DatePicker, Grid, MultiSelect, NumberField, Radio, RadioGroup, Select, TextArea, TextField } from "@idenflu/idf-ui-react";

const owners = [
  { value: "u01", label: "김서연" },
  { value: "u02", label: "이도윤" },
  { value: "u03", label: "박지우" },
];
const teams = [
  { value: "design", label: "디자인" },
  { value: "development", label: "개발" },
  { value: "operations", label: "운영" },
];

export function LeftLabelsExample() {
  return (
    <form aria-label="프로젝트 정보">
      <Grid container columns={1} gap="space-05">
        <TextField label="프로젝트명" name="name" labelPosition="left" required defaultValue="고객 포털 개편" />
        <Select label="담당자" name="owner" labelPosition="left" required options={owners} defaultValue="u01" />
        <MultiSelect label="참여 팀" name="teams" labelPosition="left" presentation="inline" options={teams} defaultValue={["design", "development"]} />
        <NumberField label="예산" name="budget" labelPosition="left" grouping unit="만원" defaultValue="12000" />
        <DatePicker label="마감일" name="due" labelPosition="left" />
        <RadioGroup label="공개 범위" name="visibility" labelPosition="left" orientation="horizontal" defaultValue="team" helperText="공개한 뒤에도 바꿀 수 있습니다.">
          <Radio label="참여 팀" value="team" />
          <Radio label="전체 구성원" value="all" />
        </RadioGroup>
        <TextArea label="설명" name="description" labelPosition="left" rows={3} helperText="목표와 범위를 간단히 적어주세요." />
      </Grid>
    </form>
  );
}
