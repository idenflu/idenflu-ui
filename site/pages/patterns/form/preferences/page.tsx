import { Grid, GridItem, Checkbox, CheckboxGroup, Radio, RadioGroup, Select, Switch } from "@idenflu/idf-ui-react";
import { Section } from "../../../../components/Section";
import { FormActions, FormResult, usePatternForm } from "../shared";

export function PreferencesPattern() {
  const form = usePatternForm(data => ({channels:data.getAll('channels').length ? '' : '알림 채널을 하나 이상 선택해주세요.', contact:data.get('contact') ? '' : '연락 방법을 선택해주세요.'}), '선택한 설정을 확인했습니다.');
  return <Section title="알림 설정" description="알림을 받을 채널과 선호하는 연락 방법을 선택하세요."><form {...form.props}>
    <Grid columns={{base:1,sm:2}} gap={20} columnGap={24} className="form-pattern-grid">
      <CheckboxGroup label="알림 채널" name="channels" required error={form.errors.channels || undefined}>{[['email','이메일'],['push','푸시 알림'],['sms','문자 메시지']].map(([value,label]) => <Checkbox key={value} label={label} value={value} />)}</CheckboxGroup>
      <RadioGroup label="선호 연락 방법" name="contact" required error={form.errors.contact || undefined}>{[['email','이메일'],['phone','전화']].map(([value,label]) => <Radio key={value} label={label} value={value} />)}</RadioGroup>
      <GridItem colSpan="full" className="form-pattern-field--wide"><Select label="시간대" name="timezone" defaultValue="seoul" options={[{value:'seoul',label:'서울 (UTC+09:00)'},{value:'london',label:'런던'},{value:'new-york',label:'뉴욕'}]} onValueChange={form.clearResult} /></GridItem>
      <GridItem colSpan="full" className="form-pattern-field--wide"><Switch label="주간 요약 받기" name="weekly" defaultChecked aria-describedby="weekly-help" /><p id="weekly-help" className="site-caption">한 주의 활동을 요약해 이메일로 받습니다.</p></GridItem>
    </Grid><FormActions submit="설정 확인" /><FormResult values={form.values}>{form.result}</FormResult>
  </form></Section>;
}
