import * as React from "react";
import { Grid, Switch, TextField } from "@idenflu/idf-ui-react";
import { UserIcon, MailIcon } from "@idenflu/idf-ui-react/icons";
import { fieldLabel, FormActions, FormResult, textValue, usePatternForm } from "./shared";

function emailValid(text:string) { const input = document.createElement('input'); input.type = 'email'; input.value = text; return input.validity.valid; }

export function ContactForm({profile = false}:{profile?:boolean}) {
  const form = usePatternForm(data => ({
    name:textValue(data,'name') ? '' : '이름을 입력해주세요.',
    email:!textValue(data,'email') ? '이메일을 입력해주세요.' : emailValid(textValue(data,'email')) ? '' : '올바른 이메일 주소를 입력해주세요.',
  }), profile ? '변경사항을 저장했습니다.' : '기본 정보를 확인했습니다.');
  // 초기화가 되돌릴 값입니다. 프로필은 저장에 성공한 제출값으로 바꿉니다.
  const [saved, setSaved] = React.useState({name:'김민수', email:'minsu@example.com', updates:true});
  React.useLayoutEffect(() => {
    // 제출에 실패하거나 입력을 고치는 동안에는 제출값이 없어 마지막 저장값이 남습니다.
    if (profile && form.values) setSaved({name:String(form.values.name), email:String(form.values.email), updates:'updates' in form.values});
  }, [profile, form.values]);
  return <form {...form.props}>
    <Grid container columns={{xs:1,sm:2}} gap={20} columnGap={24} className="form-pattern-grid">
      <TextField label="이름" name="name" required autoComplete="name" maxLength={60} defaultValue={profile ? saved.name : ''} placeholder="이름을 입력해주세요" prefix={<UserIcon />} prefixDecorative error={form.errors.name || undefined} />
      <TextField label="이메일" name="email" required type="email" autoComplete="email" defaultValue={profile ? saved.email : ''} placeholder="name@example.com" prefix={<MailIcon />} prefixDecorative error={form.errors.email || undefined} />
      {profile ? <Grid size="full" className="form-pattern-field--wide"><Switch label="제품 소식 받기" name="updates" defaultChecked={saved.updates} aria-describedby="profile-updates-help" /><p id="profile-updates-help" className="site-caption">새로운 기능과 소식을 이메일로 받아요.</p></Grid> : <>
        <TextField label={fieldLabel('회사명')} name="company" autoComplete="organization" placeholder="회사명을 입력해주세요" />
        <TextField label={fieldLabel('연락처')} name="phone" type="tel" autoComplete="tel-national" prefix="+82" placeholder="10-1234-5678" />
        <Grid size="full" className="form-pattern-field--wide"><TextField label={fieldLabel('웹사이트')} name="website" inputMode="url" prefix="https://" placeholder="example.com" /></Grid>
      </>}
    </Grid>
    <FormActions submit={profile ? '변경사항 저장' : '확인'} /><FormResult values={form.values}>{form.result}</FormResult>
  </form>;
}
