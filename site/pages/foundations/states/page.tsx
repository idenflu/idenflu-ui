import * as React from "react";
import { Grid, Button, Spinner, TextField } from "@idenflu/idf-ui-react";
import { Section } from "../../../components/Section";
import { RelatedLinks, tokenHref } from "../foundation-parts";
import { StateComparison } from "./comparison";

// Preview classes in site.css paint each state from the values the component resolves for
// real interaction, so the previews follow the theme, the color settings and every button
// variant, and leave other buttons' behavior unchanged.
const buttonStates = [
  { label: "기본", state: "" },
  { label: "호버", state: "site-state-preview-hover" },
  { label: "눌림", state: "site-state-preview-pressed" },
  { label: "포커스", state: "site-state-preview-focus" },
] as const;

const related = [
  { href: "#/playground?section=button-playground-title&props=_view%3Dstates", title: "Playground 상태 비교", text: "다른 컴포넌트의 상태와 대비를 크기·테마별로 비교" },
  { href: "#/components/buttons?section=button-states-title", title: "Button 상태", text: "실제 버튼에서 호버·눌림·포커스와 비활성·처리 중 확인" },
  { href: "#/components/text-fields?section=text-fields-api-title", title: "TextField API", text: "error와 aria-invalid로 오류 상태 연결" },
  { href: "#/foundations/colors", title: "Colors", text: "주요 동작, 포커스, 오류 색의 테마별 값" },
  { href: tokenHref("--ids-focus") ?? "#/foundations/tokens", title: "Design Tokens", text: "--ids-focus의 토큰 상세" },
  { href: "#/customization?section=customization-app-title", title: "Customization", text: "앱 전체의 포커스 색과 버튼 변수 바꾸기" },
] as const;

export function StateDemos() {
  const [feedback, setFeedback] = React.useState("");
  const [email, setEmail] = React.useState("minsu@");
  const [emailError, setEmailError] = React.useState(
    "올바른 이메일 주소를 입력해주세요."
  );
  return (
    <>
      <Section
        title="버튼 상태"
        description="기본·호버·눌림·포커스 모양을 나란히 비교합니다. 비활성과 처리 중 상태에서는 실행을 막습니다."
      >
        <Grid
          container
          columns={{ xs: 1, md: 3 }}
          gap={24}
          alignItems="start"
          className="site-size-grid"
        >
          {buttonStates.map((item) => (
            <div
              className="site-example site-stack"
              key={item.label}
            >
              <span className="site-caption">{item.label}</span>
              <div>
                <Button
                  className={item.state || undefined}
                  aria-label={`${item.label} 상태 저장 버튼`}
                  onClick={() =>
                    setFeedback(`${item.label} 상태 버튼을 눌렀습니다.`)
                  }
                >
                  저장
                </Button>
              </div>
            </div>
          ))}
          <div className="site-example site-stack">
            <span className="site-caption">비활성</span>
            <div>
              <Button disabled>저장</Button>
            </div>
          </div>
          <div className="site-example site-stack">
            <span className="site-caption">처리 중</span>
            <div>
              <Button disabled aria-busy="true">
                <Spinner size="sm" label="저장 중" />
                저장 중
              </Button>
            </div>
          </div>
        </Grid>
        <p className="component-helper" role="status">
          {feedback}
        </p>
      </Section>
      <Section
        title="입력 상태"
        description="오류는 색상과 문구로 전달합니다. 오류 예시는 이메일을 올바르게 입력하면 정상 상태로 돌아옵니다."
      >
        <Grid
          container
          columns={{ xs: 1, sm: 2 }}
          rowGap={24}
          columnGap={32}
          alignItems="start"
          className="site-field-grid"
        >
          <TextField
            label="기본"
            placeholder="이름을 입력해주세요"
            helperText="입력하기 전의 기본 상태입니다."
          />
          <TextField
            label="입력값 있음"
            defaultValue="김민수"
            helperText="값을 자유롭게 수정할 수 있습니다."
          />
          <TextField
            label="포커스"
            defaultValue="김민수"
            classNames={{ input: "site-state-preview-focus" }}
            helperText="키보드 포커스의 외곽선을 미리 보여줍니다."
          />
          <TextField
            label="오류와 복구"
            type="email"
            value={email}
            error={emailError || undefined}
            helperText={emailError ? undefined : "올바른 이메일 형식입니다."}
            onChange={(event) => {
              setEmail(event.currentTarget.value);
              setEmailError(
                !event.currentTarget.value.trim()
                  ? "이메일 주소를 입력해주세요."
                  : event.currentTarget.validity.valid
                  ? ""
                  : "올바른 이메일 주소를 입력해주세요."
              );
            }}
          />
          <TextField
            label="읽기 전용"
            defaultValue="디자인 시스템"
            readOnly
            helperText="값을 선택하거나 복사할 수 있습니다."
          />
          <TextField
            label="비활성"
            defaultValue="사용 불가"
            disabled
            helperText="조작과 폼 제출에서 제외됩니다."
          />
        </Grid>
      </Section>
      <StateComparison />
      <Section id="states-related" title="관련 기준">
        <RelatedLinks items={related} />
      </Section>
    </>
  );
}
