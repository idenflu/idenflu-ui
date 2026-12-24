import * as React from "react";
import { Grid, MultiSelect, NumberField, Select, Slider, TextArea, TextField } from "@idenflu/idf-ui-react";
import { GridIcon } from "@idenflu/idf-ui-react/icons";
import { Section } from "../../../../components/Section";
import { fieldLabel, FormResult, integerIssue, textValue } from "../shared";
import { ErrorSummary, FormFailure, ServerResponseChoice, SubmitActions, useServerForm, wait, type ServerOutcome, type SubmitResult } from "../error-summary";

const projectLabels = {name:'프로젝트명', slug:'프로젝트 주소', budget:'예산'};
// Addresses the mock server already has.
const takenSlugs = ['idenflu', 'idenflu-ui'];

/** Stands in for the API. A taken address is a field error; a failed save belongs to the whole form. */
async function saveProject(data:FormData, outcome:ServerOutcome, signal:AbortSignal):Promise<SubmitResult> {
  await wait(400, signal);
  if (outcome === 'failure') return {formError:'일시적인 서버 오류입니다. 입력한 내용은 그대로 두었으니 다시 제출해주세요.'};
  if (takenSlugs.includes(textValue(data,'slug'))) return {fieldErrors:{slug:'이미 사용 중인 주소입니다. 다른 주소를 입력해주세요.'}};
  return {};
}

export function ProjectPattern() {
  const [count,setCount] = React.useState(0), [progress,setProgress] = React.useState(35);
  const [outcome,setOutcome] = React.useState<ServerOutcome>('success');
  const form = useServerForm({
    labels:projectLabels,
    validate:data => ({name:textValue(data,'name') ? '' : '프로젝트 이름을 입력해주세요.', slug:!textValue(data,'slug') ? '프로젝트 주소를 입력해주세요.' : /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(textValue(data,'slug')) ? '' : '영문 소문자, 숫자와 하이픈으로 입력해주세요.', budget:integerIssue(textValue(data,'budget'),0n,9007199254740991n)}),
    submit:(data,signal) => saveProject(data,outcome,signal),
    success:'입력 내용을 확인했습니다.',
  });
  return <Section title="새 프로젝트" description="프로젝트 정보와 함께 작업할 팀을 설정하세요. 제출에 실패하면 오류 요약에 고칠 항목의 수와 위치가 표시되고, 화면 순서상 첫 오류로 이동합니다.">
    <ServerResponseChoice value={outcome} onValueChange={setOutcome}>모의 서버는 {takenSlugs.join(', ')}를 이미 사용 중인 주소로 처리합니다. 저장 실패를 고르면 특정 입력이 아닌 폼 전체의 오류로 응답합니다.</ServerResponseChoice>
    <form {...form.props} onReset={() => {form.props.onReset(); setCount(0); setProgress(35);}}>
    <ErrorSummary items={form.summary} onSelect={form.focusField} />
    <fieldset className="form-example-group"><legend>기본 정보</legend><Grid container columns={{xs:1,sm:2}} gap={20} columnGap={24} className="form-pattern-grid">
      <TextField label="프로젝트명" name="name" required maxLength={60} placeholder="프로젝트 이름" prefix={<GridIcon />} prefixDecorative error={form.errors.name || undefined} />
      <Select label="상태" name="status" defaultValue="planned" options={[{value:'planned',label:'준비 중'},{value:'progress',label:'진행 중'},{value:'done',label:'완료'}]} onValueChange={form.clearResult} />
      <Grid size="full" className="form-pattern-field--wide"><TextField label="프로젝트 주소" name="slug" required prefix="idenflu.app /" placeholder="design-system" helperText="영문 소문자, 숫자와 하이픈을 사용하세요." error={form.errors.slug || undefined} /></Grid>
      <Grid size="full" className="form-pattern-field--wide"><TextArea label={fieldLabel('설명')} name="description" rows={3} maxLength={300} onChange={event => setCount(event.target.value.length)} helperText={<span className="site-field-meta"><span>최대 300자</span><span>{count} / 300자</span></span>} /></Grid>
    </Grid></fieldset>
    <fieldset className="form-example-group"><legend>팀과 진행 정보</legend><Grid container columns={{xs:1,sm:2}} gap={20} columnGap={24} className="form-pattern-grid">
      <Grid size="full" className="form-pattern-field--wide"><MultiSelect label="참여 팀 · 선택" name="teams" defaultValue={['design']} options={[{value:'design',label:'디자인'},{value:'engineering',label:'개발'},{value:'research',label:'리서치'}]} presentation="inline" searchable clearable onValueChange={form.clearResult} /></Grid>
      <NumberField className="form-pattern-number" classNames={{ error: "form-pattern-error" }} label={fieldLabel('예산')} name="budget" min="0" max="9007199254740991" unit="만원" helperText="0~9,007,199,254,740,991의 10진 정수로 입력하세요." error={form.errors.budget || undefined} onValueChange={form.afterChange} />
      <div className="react-pattern-stack"><label className="field-label" htmlFor="project-progress">진행률 <output htmlFor="project-progress">{progress}%</output></label><Slider id="project-progress" name="progress" value={progress} step={5} onValueChange={value => {setProgress(value); form.clearResult();}} /><p className="site-caption">5% 단위로 조정합니다.</p></div>
    </Grid></fieldset>
    <FormFailure id={form.formErrorId} message={form.formError} />
    <SubmitActions submitting={form.submitting} describedBy={form.formError ? form.formErrorId : undefined} />
    <FormResult values={form.values}>{form.result}</FormResult><p className="site-caption">입력 확인용 예시이며 프로젝트는 생성되지 않습니다.</p></form></Section>;
}
