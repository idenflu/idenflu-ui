import * as React from "react";
import { Grid, DatePicker, NumberField, Radio, RadioGroup, Select, Switch } from "@idenflu/idf-ui-react";
import { Section } from "../../../../components/Section";
import { FormResult, integerIssue, textValue } from "../shared";
import { ErrorSummary, FormFailure, ServerResponseChoice, SubmitActions, useServerForm, wait, type ServerOutcome, type SubmitResult } from "../error-summary";

function validDate(text:string) {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(text); if (!match) return false;
  const [year,month,day] = match.slice(1).map(Number), date = new Date(0); date.setFullYear(year,month - 1,day);
  return year > 0 && date.getFullYear() === year && date.getMonth() === month - 1 && date.getDate() === day;
}

const bookingLabels = {date:'날짜', attendees:'참석 인원', format:'참석 방식'};
const bookedDates = ['2026-12-24', '2026-12-31'];
const isBooked = (date:string) => bookedDates.includes(date);
const bookedDuringSubmit = '2026-12-30';
const bookedMessage = '예약이 마감된 날짜입니다. 다른 날짜를 선택해주세요.';

function dateIssue(date:string) {
  if (!date) return '예약 날짜를 입력해주세요.';
  if (!validDate(date)) return '올바른 날짜를 입력해주세요.';
  return isBooked(date) ? bookedMessage : '';
}

/** Stands in for the API. A fully booked date is a field error; a failed save belongs to the whole form. */
async function saveBooking(data:FormData, outcome:ServerOutcome, signal:AbortSignal):Promise<SubmitResult> {
  await wait(400, signal);
  if (outcome === 'failure') return {formError:'일시적인 서버 오류입니다. 입력한 내용은 그대로 두었으니 다시 제출해주세요.'};
  const date = textValue(data,'date');
  if (isBooked(date) || date === bookedDuringSubmit) return {fieldErrors:{date:bookedMessage}};
  return {};
}

export function BookingPattern() {
  const [outcome,setOutcome] = React.useState<ServerOutcome>('success');
  const form = useServerForm({
    labels:bookingLabels,
    validate:data => ({date:dateIssue(textValue(data,'date')), attendees:integerIssue(textValue(data,'attendees'),1n,20n,true), format:data.get('format') ? '' : '참석 방식을 선택해주세요.'}),
    submit:(data,signal) => saveBooking(data,outcome,signal),
    success:'입력 내용을 확인했습니다.',
  });
  return <Section title="미팅 예약" description="날짜와 참석 정보를 선택하세요. 제출에 실패하면 오류 요약의 링크로 해당 입력이나 참석 방식의 선택지로 이동할 수 있습니다.">
    <ServerResponseChoice value={outcome} onValueChange={setOutcome}>{bookedDates.join(', ')}은 이미 마감되어 선택할 수 없습니다. {bookedDuringSubmit}은 제출 직전에 마감된 경우입니다. 저장 실패를 고르면 폼 전체에 오류가 표시됩니다.</ServerResponseChoice>
    <form {...form.props}>
    <ErrorSummary items={form.summary} onSelect={form.focusField} />
    <fieldset className="form-example-group"><legend>일정</legend><Grid container columns={{xs:1,sm:2}} gap={20} columnGap={24} className="form-pattern-grid">
      <DatePicker classNames={{ error: "form-pattern-error" }} label="날짜" name="date" required isDateDisabled={isBooked} helperText="YYYY-MM-DD 또는 숫자 8자리로 입력해주세요." error={form.errors.date || undefined} onValueChange={form.afterChange} />
      <Select label="시작 시간" name="time" defaultValue="1000" options={[{value:'0900',label:'오전 9:00'},{value:'1000',label:'오전 10:00'},{value:'1400',label:'오후 2:00'},{value:'1600',label:'오후 4:00'}]} onValueChange={form.clearResult} />
      <Select label="미팅 길이" name="duration" defaultValue="60" options={[{value:'30',label:'30분'},{value:'60',label:'1시간'},{value:'90',label:'1시간 30분'}]} onValueChange={form.clearResult} />
      <NumberField className="form-pattern-number" classNames={{ error: "form-pattern-error" }} label="참석 인원" name="attendees" required defaultValue="1" min="1" max="20" unit="명" error={form.errors.attendees || undefined} onValueChange={form.afterChange} />
    </Grid></fieldset>
    <RadioGroup label="참석 방식" name="format" required error={form.errors.format || undefined}><Radio label="온라인 · 화상 회의로 참여합니다." value="online" /><Radio label="오프라인 · 회의실에 직접 방문합니다." value="offline" /></RadioGroup>
    <Switch label="시작 전 알림" name="reminder" defaultChecked /><p className="site-caption">시작 10분 전에 알림을 받습니다.</p>
    <FormFailure id={form.formErrorId} message={form.formError} />
    <SubmitActions submitting={form.submitting} describedBy={form.formError ? form.formErrorId : undefined} />
    <FormResult values={form.values}>{form.result}</FormResult><p className="site-caption">입력 확인용 예시이며 일정이 실제로 예약되지는 않습니다.</p>
  </form></Section>;
}

// Kept out of BookingPattern so the copied example has no documentation links.
export function BookingPage() {
  return <>
    <BookingPattern />
    <Section id="booking-components" numbered={false} title="사용한 컴포넌트">
      <ul>
        <li><a className="foundation-token-link" href="#/components/date-picker">DatePicker</a> · 마감된 날짜를 고를 수 없게 합니다.</li>
        <li><a className="foundation-token-link" href="#/components/select">Select</a> · 정해진 시작 시간과 미팅 길이 중에서 고릅니다.</li>
      </ul>
    </Section>
  </>;
}
