import * as React from "react";
import { Button, DatePicker, DateRangePicker, type DateValue, type DateRangeValue } from "@idenflu/idf-ui-react";

export function DateBindingExample() {
  const [date,setDate]=React.useState<DateValue>('2026-11-12');
  const [range,setRange]=React.useState<DateRangeValue>(['2026-11-12','2026-11-19']);
  const [result,setResult]=React.useState<Record<string,unknown>|null>(null);
  const [revision,setRevision]=React.useState(0);
  return <form className="react-pattern-form" onSubmit={event=>{
    event.preventDefault();
    const data=new FormData(event.currentTarget);
    // 날짜는 시간대 없는 YYYY-MM-DD 문자열로 전달합니다.
    // name="trip" 범위는 trip-start와 trip-end라는 두 필드로 제출됩니다.
    setResult({request:{date,startsOn:range[0],endsOn:range[1]},formValues:{date:data.get('meetingDate'),start:data.get('trip-start'),end:data.get('trip-end')}});
  }} onReset={()=>{setDate('2026-11-12');setRange(['2026-11-12','2026-11-19']);setResult(null);setRevision(value=>value+1);}}>
    <div key={revision} className="react-studio-stack">
      <DatePicker label="바인딩 날짜" name="meetingDate" value={date} onValueChange={value=>{setDate(value);setResult(null);}} min="2026-11-01" max="2026-11-30" />
      <DateRangePicker label="바인딩 기간" name="trip" value={range} onValueChange={value=>{setRange(value);setResult(null);}} required startLabel="바인딩 시작일" endLabel="바인딩 종료일" />
    </div>
    <p className="component-helper" role="status">확정값: {JSON.stringify({date,range})}</p>
    <div className="form-pattern-actions"><Button type="submit">날짜값 확인</Button><Button type="reset" variant="outline" onPointerDown={event=>event.preventDefault()}>날짜 초기화</Button></div>
    <pre className="field-binding-output" role="region" aria-label="날짜 제출 데이터" tabIndex={0}>{result ? JSON.stringify(result,null,2) : '날짜값 확인을 누르면 날짜·기간의 제출 이름과 요청 객체를 표시합니다.'}</pre>
  </form>;
}
