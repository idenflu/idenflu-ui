import * as React from "react";
import { Grid, GridItem, Button, MultiSelect, SearchSelect, Select } from "@idenflu/idf-ui-react";

const bindingTeams = [
  {value:'design',label:'디자인'}, {value:'development',label:'개발'},
  {value:'marketing',label:'마케팅'}, {value:'operations',label:'운영'},
  {value:'product',label:'프로덕트 기획'}, {value:'research',label:'사용자 리서치'},
  {value:'sales',label:'영업'}, {value:'finance',label:'재무'},
  {value:'people',label:'인사'}, {value:'support',label:'고객 지원'},
];

export function SelectBindingExample() {
  const [team,setTeam]=React.useState('design');
  const [reviewer,setReviewer]=React.useState('');
  const [teams,setTeams]=React.useState<string[]>(['design']);
  const [result,setResult]=React.useState<Record<string,unknown>|null>(null);
  const teamRef=React.useRef<HTMLButtonElement>(null);
  return <form className="react-pattern-form" onSubmit={event=>{
    event.preventDefault();
    const data=new FormData(event.currentTarget);
    // 같은 name의 복수 선택은 getAll로 읽습니다. 단일 값은 get으로 읽습니다.
    setResult({team:data.get('team'),reviewer:data.get('reviewer')||null,teams:data.getAll('teams')});
  }} onReset={()=>{setTeam('design');setReviewer('');setTeams(['design']);setResult(null);teamRef.current?.focus();}}>
    <Grid columns={{base:1,sm:2}} gap={20} columnGap={24} className="form-pattern-grid">
      <Select ref={teamRef} label="바인딩 담당 팀" name="team" required options={bindingTeams} value={team} onValueChange={value=>{setTeam(value);setResult(null);}} />
      <SearchSelect label="바인딩 검토 팀" name="reviewer" options={bindingTeams} value={reviewer} onValueChange={value=>{setReviewer(value);setResult(null);}} />
      <GridItem colSpan="full" className="form-pattern-field--wide"><MultiSelect label="바인딩 참여 팀" name="teams" options={bindingTeams} value={teams} onValueChange={value=>{setTeams(value);setResult(null);}} searchable presentation="inline" clearable maxVisibleTags={2} /></GridItem>
    </Grid>
    <div className="form-pattern-actions"><Button type="submit">선택값 확인</Button><Button type="reset" variant="outline" onPointerDown={event=>event.preventDefault()}>초기값 복원</Button></div>
    <pre className="field-binding-output" role="region" aria-label="선택 제출 데이터" tabIndex={0}>{result ? JSON.stringify(result,null,2) : '선택값 확인을 누르면 제출할 객체를 표시합니다.'}</pre>
  </form>;
}
