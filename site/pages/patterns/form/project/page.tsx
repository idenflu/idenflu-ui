import * as React from "react";
import {
  Grid, MultiSelect, NumberField, Select, Slider, Table, TableBody, TableCell, TableContainer, TableHeader, TableHeaderCell, TableRow, TextArea, TextField,
} from "@idenflu/idf-ui-react";
import { GridIcon } from "@idenflu/idf-ui-react/icons";
import { Section } from "../../../../components/Section";
import { ExampleCode } from "../../../../components/ExampleCode";
import { documentHref } from "../../../../document-routes";
import completeExamples from "../../../../dist/complete-examples.json";
import { fieldLabel, FormResult, integerIssue, textValue } from "../shared";
import { ErrorSummary, FormFailure, ServerResponseChoice, SubmitActions, useServerForm, wait, type ServerOutcome, type SubmitResult } from "../error-summary";
import { projectFieldIssues } from "../project-fields";
import { BookingPattern } from "../booking/page";
import { PasswordPattern } from "../password/page";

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
    validate:data => ({...projectFieldIssues(textValue(data,'name'), textValue(data,'slug')), budget:integerIssue(textValue(data,'budget'),0n,9007199254740991n)}),
    submit:(data,signal) => saveProject(data,outcome,signal),
    success:'입력 내용을 확인했습니다.',
  });
  return <div className="site-stack">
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
    <FormResult values={form.values}>{form.result}</FormResult><p className="site-caption">입력 확인용 예시이며 프로젝트는 생성되지 않습니다.</p></form></div>;
}

const errorRules = [
  ["입력 규칙에 맞지 않음", "해당 입력과 폼 위 오류 요약", "화면 순서상 첫 오류", "고치면 입력과 요약에서 바로 사라집니다."],
  ["서버가 값을 거절함", "해당 입력과 폼 위 오류 요약", "거절된 입력", "다른 값으로 바꾸면 사라지고, 같은 값을 다시 넣으면 제출 전에 알립니다."],
  ["저장하지 못함", "제출 버튼 위 폼 전체 오류", "제출 버튼에 유지", "입력한 내용을 그대로 두고 같은 버튼으로 다시 제출합니다."],
];

// The page sections stay out of ProjectPattern so the copied example is the form alone.
export function ProjectFormPage() {
  return <>
    <Section id="form-project" title="프로젝트 등록" description="비워 둔 채 제출하면 오류 요약에 고칠 항목이 모입니다. 다음 서버 응답을 저장 실패로 바꿔 입력이 남아 있는지, 다시 제출할 수 있는지도 확인하세요.">
      <ExampleCode id="form-project-code" title="프로젝트 등록 전체 코드" code={completeExamples["patterns/form/project"]}>
        <ProjectPattern />
      </ExampleCode>
    </Section>
    <Section id="form-project-usage" numbered={false} title="사용 기준" description="무엇이 잘못됐는지에 따라 오류를 표시할 위치와 복구 방법을 나눕니다.">
      <TableContainer label="오류 종류별 표시와 복구">
        <Table size="sm">
          <TableHeader>
            <TableRow>
              <TableHeaderCell scope="col">상황</TableHeaderCell>
              <TableHeaderCell scope="col">표시 위치</TableHeaderCell>
              <TableHeaderCell scope="col">포커스</TableHeaderCell>
              <TableHeaderCell scope="col">복구</TableHeaderCell>
            </TableRow>
          </TableHeader>
          <TableBody>
            {errorRules.map(([situation, place, focus, recovery]) => (
              <TableRow key={situation}>
                <TableHeaderCell scope="row">{situation}</TableHeaderCell>
                <TableCell>{place}</TableCell>
                <TableCell>{focus}</TableCell>
                <TableCell>{recovery}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </TableContainer>
      <ul>
        <li>입력이 한눈에 들어오는 짧은 폼은 입력별 오류만 표시합니다. 스크롤해야 하거나 여러 구역으로 나뉜 폼에는 오류 요약을 더합니다.</li>
        <li>중복 주소나 마감된 날짜처럼 화면을 연 뒤에도 바뀌는 조건은 서버가 제출할 때 다시 확인합니다. 화면의 검증은 서버 검증을 대신하지 않습니다.</li>
        <li>서로 맞아야 하는 값은 한쪽만 고쳐도 함께 검사합니다. 비밀번호는 제출값 미리보기, 오류 문구와 로그에 남기지 않습니다.</li>
      </ul>
      <h3>관련 문서</h3>
      <ul>
        <li><a href={documentHref("patterns/save-form")}>등록과 저장</a> · 중복 제출, 늦은 응답과 저장하지 않은 변경을 다룹니다.</li>
        <li><a href={documentHref("patterns/form/basic")}>기본 입력과 수정</a> · 오류 요약이 필요 없는 짧은 폼입니다.</li>
        <li>컴포넌트: <a href={documentHref("components/date-picker")}>DatePicker</a>로 마감된 날짜를 막고, <a href={documentHref("components/select")}>Select</a>로 정해진 시작 시간과 미팅 길이를 고릅니다.</li>
      </ul>
    </Section>
    <Section id="form-password" numbered={false} title="비밀번호 변경" description="새 비밀번호와 확인값을 맞춘 뒤 새 비밀번호만 고치면 확인값도 다시 검사합니다.">
      <ExampleCode id="form-password-code" title="비밀번호 변경 전체 코드" code={completeExamples["patterns/form/password"]}>
        <PasswordPattern />
      </ExampleCode>
    </Section>
    <Section id="form-booking" numbered={false} title="일정 예약" description="2026-12-30을 제출하면 그사이 마감된 날짜로 거절됩니다. 다른 입력은 유지되고 날짜로 포커스가 이동합니다.">
      <ExampleCode id="form-booking-code" title="일정 예약 전체 코드" code={completeExamples["patterns/form/booking"]}>
        <BookingPattern />
      </ExampleCode>
    </Section>
  </>;
}
