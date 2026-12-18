import * as React from "react";
import { Grid, GridItem, FileUpload, Select, TextArea, TextField } from "@idenflu/idf-ui-react";
import { Section } from "../../../../components/Section";
import { fieldLabel, FormActions, FormResult, textValue, usePatternForm } from "../shared";

export function InquiryPattern() {
  const [count,setCount] = React.useState(0);
  const form = usePatternForm(data => { const message = textValue(data,'message'); return {message:!message ? '문의 내용을 입력해주세요.' : message.length < 10 ? '문의 내용은 10자 이상 입력해주세요.' : message.length > 500 ? '문의 내용은 500자 이하로 입력해주세요.' : ''}; }, '문의 내용을 확인했습니다.');
  return <Section title="문의 내용" description="상세 내용을 작성하고 필요한 파일을 선택하세요."><form {...form.props} onReset={() => {form.props.onReset(); setCount(0);}}><Grid columns={{base:1,sm:2}} gap={5} columnGap={6} className="form-pattern-grid">
    <Select label="문의 유형" name="type" defaultValue="general" options={[{value:'general',label:'일반 문의'},{value:'feature',label:'기능 제안'},{value:'issue',label:'문제 신고'}]} onValueChange={form.clearResult} />
    <TextField label={fieldLabel('제목')} name="subject" maxLength={80} placeholder="문의 제목" />
    <GridItem colSpan="full" className="form-pattern-field--wide"><TextArea label="문의 내용" name="message" required rows={5} minLength={10} maxLength={500} placeholder="문의 내용을 입력해주세요" onChange={event => setCount(event.target.value.length)} error={form.errors.message || undefined} helperText={<span className="react-studio-field-meta"><span>10자 이상 입력해주세요.</span><span>{count} / 500자</span></span>} /></GridItem>
    <GridItem colSpan="full" className="form-pattern-field--wide"><FileUpload name="attachment" label={fieldLabel('첨부 파일')} helperText="예제에서 선택한 파일은 전송되지 않습니다." onFilesChange={form.clearResult} /></GridItem>
  </Grid><FormActions submit="내용 확인" /><FormResult values={form.values}>{form.result}</FormResult></form></Section>;
}
