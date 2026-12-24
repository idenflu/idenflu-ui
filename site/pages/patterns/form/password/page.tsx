import { Grid, TextField } from "@idenflu/idf-ui-react";
import { LockIcon } from "@idenflu/idf-ui-react/icons";
import { Section } from "../../../../components/Section";
import { FormActions, FormResult, usePatternForm } from "../shared";

function PasswordField({label,name,error,helperText}:{label:string; name:string; error?:string; helperText?:string}) {
  return <TextField label={label} name={name} required type="password" autoComplete={name === 'current' ? 'current-password' : 'new-password'} prefix={<LockIcon />} prefixDecorative error={error || undefined} helperText={helperText} />;
}

export function PasswordPattern() {
  const form = usePatternForm(data => {
    const current = String(data.get('current') || ''), password = String(data.get('password') || ''), confirm = String(data.get('confirm') || '');
    return {current:current ? '' : '현재 비밀번호를 입력해주세요.', password:!password ? '새 비밀번호를 입력해주세요.' : password.length < 8 ? '새 비밀번호는 8자 이상이어야 합니다.' : '', confirm:!confirm ? '새 비밀번호를 다시 입력해주세요.' : password !== confirm ? '새 비밀번호가 일치하지 않습니다.' : ''};
  }, '비밀번호 입력을 확인했습니다.');
  return <Section title="비밀번호 변경" description="새 비밀번호는 8자 이상으로 입력해주세요."><form {...form.props}><Grid container columns={{xs:1,sm:2}} gap={20} columnGap={24} className="form-pattern-grid">
    <Grid size="full" className="form-pattern-field--wide"><PasswordField key={`current-${form.revision}`} label="현재 비밀번호" name="current" error={form.errors.current} /></Grid>
    <PasswordField key={`password-${form.revision}`} label="새 비밀번호" name="password" error={form.errors.password} helperText="8자 이상 입력해주세요." />
    <PasswordField key={`confirm-${form.revision}`} label="새 비밀번호 확인" name="confirm" error={form.errors.confirm} />
  </Grid><FormActions /><FormResult values={form.values}>{form.result}</FormResult><p className="site-caption">입력 확인용 예시이며 계정 비밀번호는 변경되지 않습니다.</p></form></Section>;
}
