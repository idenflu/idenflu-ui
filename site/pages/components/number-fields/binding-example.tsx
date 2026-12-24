import * as React from "react";
import { Button, NumberField } from "@idenflu/idf-ui-react";
import { FileIcon } from "@idenflu/idf-ui-react/icons";

export function NumberBindingExample() {
  const initial='12500.5';
  const [amount,setAmount]=React.useState<string|null>(initial);
  const [result,setResult]=React.useState<Record<string,unknown>|null>(null);
  const [revision,setRevision]=React.useState(0);
  const [valid,setValid]=React.useState(true);
  return <form className="react-pattern-form" onSubmit={event=>{
    event.preventDefault();
    const data=new FormData(event.currentTarget);
    // FormData에는 표시 문자열이 들어갑니다. 요청 금액은 확정된 문자열 상태를 사용합니다.
    setResult({formValue:data.get('amount'),request:{amount}});
  }} onReset={()=>{setAmount(initial);setResult(null);setRevision(value=>value+1);}}>
    <NumberField key={revision} label="바인딩 금액" name="amount" value={amount} onValueChange={value=>{setAmount(value);setResult(null);}} onValidityChange={setValid}
      decimals={2} step="0.5" min="0" grouping selectOnFocus prefix={<FileIcon />} unit="원"
      helperText="표시는 12,500.5원, 확정값은 쉼표 없는 문자열입니다. 비우면 null입니다." />
    <p className="component-helper" role="status">확정값: {amount===null ? 'null' : JSON.stringify(amount)}{!valid && ' · 화면의 입력은 아직 확정되지 않았습니다.'}</p>
    <div className="form-pattern-actions"><Button type="submit">금액값 확인</Button><Button type="reset" variant="outline" onPointerDown={event=>event.preventDefault()}>금액 초기화</Button></div>
    <pre className="field-binding-output" role="region" aria-label="금액 제출 데이터" tabIndex={0}>{result ? JSON.stringify(result,null,2) : '금액값 확인을 누르면 표시값과 요청 값을 비교합니다.'}</pre>
  </form>;
}
