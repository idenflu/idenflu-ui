import * as React from "react";
import { Box, Button, Checkbox, CheckboxGroup, DatePicker, LocaleProvider, TextField } from "@idenflu/idf-ui-react";
import { AsteriskSquareIcon } from "@idenflu/idf-ui-react/icons";
import { Section } from "../../../../components/Section";

export function RequiredMarkDemo() {
  const [methods, setMethods] = React.useState<string[]>([]);
  const [attempted, setAttempted] = React.useState(false);
  const [result, setResult] = React.useState("");
  const methodError = attempted && methods.length === 0 ? "안내 방법을 하나 이상 선택해주세요." : undefined;
  return (
    <Section
      id="form-required-mark"
      numbered={false}
      title="필수 표시 바꾸기"
      description="LocaleProvider의 requiredMark로 폼 전체에 별표를 쓰고, 필드의 requiredMark로 한 필드만 바꿉니다. ‘점검 요청’을 누르면 표시와 관계없이 모든 필수 항목을 검증합니다."
    >
      <LocaleProvider requiredMark="*">
        <form
          className="react-pattern-form"
          onChange={() => setResult("")}
          onSubmit={(event) => {
            event.preventDefault();
            setAttempted(true);
            setResult(methods.length > 0 ? "필수 항목을 모두 입력했습니다." : "");
          }}
        >
          <TextField label="요청 제목" name="title" required />
          <TextField label="작업 위치" name="place" required requiredMark="(필수)" />
          <DatePicker classNames={{ error: "form-pattern-error" }} label="방문 날짜" name="visitDate" required requiredMark={<AsteriskSquareIcon size={12} />} />
          <TextField label="담당 부서" name="department" required requiredMark={false} helperText="표시를 숨긴 필수 항목입니다." />
          <CheckboxGroup label="안내 방법" name="methods" required value={methods} onValueChange={setMethods} error={methodError}>
            <Checkbox label="문자 메시지" value="sms" />
            <Checkbox label="전화" value="call" />
          </CheckboxGroup>
          <TextField label="전달 사항" name="note" helperText="선택 항목에는 필수 표시가 나타나지 않습니다." />
          <Box><Button type="submit">점검 요청</Button></Box>
        </form>
      </LocaleProvider>
      <p className="site-caption" role="status">{result}</p>
    </Section>
  );
}
