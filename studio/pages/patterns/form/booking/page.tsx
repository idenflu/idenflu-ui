import { Grid, DatePicker, NumberField, Radio, Select, Switch } from "@idenflu/idf-ui-react";
import { Section } from "../../../../components/Section";
import { fieldLabel, FormActions, FormResult, GroupError, integerIssue, textValue, usePatternForm } from "../shared";

function validDate(text:string) {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(text); if (!match) return false;
  const [year,month,day] = match.slice(1).map(Number), date = new Date(0); date.setFullYear(year,month - 1,day);
  return year > 0 && date.getFullYear() === year && date.getMonth() === month - 1 && date.getDate() === day;
}

export function BookingPattern() {
  const form = usePatternForm(data => ({date:!textValue(data,'date') ? '예약 날짜를 입력해주세요.' : validDate(textValue(data,'date')) ? '' : '올바른 날짜를 입력해주세요.', attendees:integerIssue(textValue(data,'attendees'),1n,20n,true), format:data.get('format') ? '' : '참석 방식을 선택해주세요.'}), '입력 내용을 확인했습니다.');
  return <Section title="미팅 예약" description="날짜와 참석 정보를 선택하세요."><form {...form.props}>
    <fieldset className="form-example-group"><legend>일정</legend><Grid columns={{base:1,sm:2}} gap={5} columnGap={6} className="form-pattern-grid">
      <DatePicker label="날짜" name="date" required helperText="YYYY-MM-DD 또는 숫자 8자리로 입력해주세요." error={form.errors.date || undefined} onValueChange={form.afterChange} />
      <Select label="시작 시간" name="time" defaultValue="1000" options={[{value:'0900',label:'오전 9:00'},{value:'1000',label:'오전 10:00'},{value:'1400',label:'오후 2:00'},{value:'1600',label:'오후 4:00'}]} onValueChange={form.clearResult} />
      <Select label="미팅 길이" name="duration" defaultValue="60" options={[{value:'30',label:'30분'},{value:'60',label:'1시간'},{value:'90',label:'1시간 30분'}]} onValueChange={form.clearResult} />
      <NumberField label="참석 인원" name="attendees" required defaultValue="1" min="1" max="20" unit="명" error={form.errors.attendees || undefined} onValueChange={form.afterChange} />
    </Grid></fieldset>
    <fieldset className="form-pattern-choices"><legend>{fieldLabel('참석 방식',true)}</legend><Radio label="온라인 · 화상 회의로 참여합니다." name="format" value="online" required aria-invalid={!!form.errors.format || undefined} aria-describedby={form.errors.format ? 'booking-format-error' : undefined} /><Radio label="오프라인 · 회의실에 직접 방문합니다." name="format" value="offline" required aria-invalid={!!form.errors.format || undefined} aria-describedby={form.errors.format ? 'booking-format-error' : undefined} /><GroupError id="booking-format-error">{form.errors.format}</GroupError></fieldset>
    <Switch label="시작 전 알림" name="reminder" defaultChecked /><p className="react-studio-caption">시작 10분 전에 알림을 받습니다.</p>
    <FormActions /><FormResult values={form.values}>{form.result}</FormResult><p className="react-studio-caption">입력 확인용 예시이며 일정이 실제로 예약되지는 않습니다.</p>
  </form></Section>;
}
