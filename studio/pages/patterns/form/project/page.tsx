import * as React from "react";
import { Grid, GridItem, Icon, MultiSelect, NumberField, Select, Slider, TextArea, TextField } from "@idenflu/idf-ui-react";
import { Section } from "../../../../components/Section";
import { fieldLabel, FormActions, FormResult, integerIssue, textValue, usePatternForm } from "../shared";

export function ProjectPattern() {
  const [count,setCount] = React.useState(0), [progress,setProgress] = React.useState(35);
  const form = usePatternForm(data => ({name:textValue(data,'name') ? '' : '프로젝트 이름을 입력해주세요.', slug:!textValue(data,'slug') ? '프로젝트 주소를 입력해주세요.' : /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(textValue(data,'slug')) ? '' : '영문 소문자, 숫자와 하이픈으로 입력해주세요.', budget:integerIssue(textValue(data,'budget'),0n,9007199254740991n)}), '입력 내용을 확인했습니다.');
  return <Section title="새 프로젝트" description="프로젝트 정보와 함께 작업할 팀을 설정하세요."><form {...form.props} onReset={() => {form.props.onReset(); setCount(0); setProgress(35);}}>
    <fieldset className="form-example-group"><legend>기본 정보</legend><Grid columns={{base:1,sm:2}} gap={5} columnGap={6} className="form-pattern-grid">
      <TextField label="프로젝트명" name="name" required maxLength={60} placeholder="프로젝트 이름" prefix={<Icon name="grid" />} prefixDecorative error={form.errors.name || undefined} />
      <Select label="상태" name="status" defaultValue="planned" options={[{value:'planned',label:'준비 중'},{value:'progress',label:'진행 중'},{value:'done',label:'완료'}]} onValueChange={form.clearResult} />
      <GridItem colSpan="full" className="form-pattern-field--wide"><TextField label="프로젝트 주소" name="slug" required prefix="idenflu.app /" placeholder="design-system" helperText="영문 소문자, 숫자와 하이픈을 사용하세요." error={form.errors.slug || undefined} /></GridItem>
      <GridItem colSpan="full" className="form-pattern-field--wide"><TextArea label={fieldLabel('설명')} name="description" rows={3} maxLength={300} onChange={event => setCount(event.target.value.length)} helperText={<span className="react-studio-field-meta"><span>최대 300자</span><span>{count} / 300자</span></span>} /></GridItem>
    </Grid></fieldset>
    <fieldset className="form-example-group"><legend>팀과 진행 정보</legend><Grid columns={{base:1,sm:2}} gap={5} columnGap={6} className="form-pattern-grid">
      <GridItem colSpan="full" className="form-pattern-field--wide"><MultiSelect label="참여 팀 · 선택" name="teams" defaultValue={['design']} options={[{value:'design',label:'디자인'},{value:'engineering',label:'개발'},{value:'research',label:'리서치'}]} presentation="inline" searchable clearable onValueChange={form.clearResult} /></GridItem>
      <NumberField className="form-pattern-budget" label={fieldLabel('예산')} name="budget" min="0" max="9007199254740991" unit="만원" helperText="0~9,007,199,254,740,991의 10진 정수로 입력하세요." error={form.errors.budget || undefined} onValueChange={form.afterChange} />
      <div className="react-pattern-stack"><label className="field-label" htmlFor="project-progress">진행률 <output htmlFor="project-progress">{progress}%</output></label><Slider id="project-progress" name="progress" value={progress} step={5} onValueChange={value => {setProgress(value); form.clearResult();}} /><p className="react-studio-caption">5% 단위로 조정합니다.</p></div>
    </Grid></fieldset><FormActions /><FormResult values={form.values}>{form.result}</FormResult><p className="react-studio-caption">입력 확인용 예시이며 프로젝트는 생성되지 않습니다.</p></form></Section>;
}
