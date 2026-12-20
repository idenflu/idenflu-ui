import { Grid, GridItem, Button, Select, Switch, TextArea, TextField } from "@idenflu/idf-ui-react";
import { Section } from "../../../../components/Section";
import { FormActions, FormResult, usePatternForm } from "../shared";
import { SavePendingDemo } from "./save-demo";

export function FormStatesPattern() {
  const form=usePatternForm(()=>({}),'읽기 전용 값은 포함하고 비활성 값은 제외했습니다.');
  return <><Section title="입력 상태" description="읽기 전용 정보는 선택하거나 복사할 수 있고, 비활성 항목은 입력과 제출에서 제외됩니다."><form {...form.props}><Grid columns={{base:1,sm:2}} gap={20} columnGap={24} className="form-pattern-grid react-pattern-form-states">
    <TextField label="계정 ID · 읽기 전용" name="accountId" readOnly defaultValue="idenflu-user" helperText="계정 ID는 변경할 수 없습니다." />
    <TextField label="팀 · 비활성" name="team" disabled defaultValue="지정되지 않음" helperText="팀에 가입하면 변경할 수 있습니다." />
    <Select label="프로젝트 · 비활성" name="project" disabled options={[]} placeholder="선택할 수 없습니다" /><Switch label="알림 · 비활성" name="notifications" disabled defaultChecked />
    <GridItem colSpan="full" className="form-pattern-field--wide"><TextArea label="설명 · 읽기 전용" name="description" readOnly rows={3} defaultValue="관리자가 설정한 프로젝트 설명입니다. 내용을 선택하거나 복사할 수 있습니다." /></GridItem>
    <div><Button disabled>저장</Button></div>
  </Grid><FormActions submit="제출값 확인" /><FormResult values={form.values}>{form.result}</FormResult></form></Section>
  <SavePendingDemo /></>;
}
