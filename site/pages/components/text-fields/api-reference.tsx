import { Section } from "../../../components/Section";
import { sourceDocumentedAPINote } from "../../../public-api";
import { ReferenceTable } from "../field-api-table";

// [name] rows read the default and description from TSDoc in TextField.tsx and
// TextArea.tsx. A row shared by both needs the same comment in each file.
// Props inherited from the native input keep their text here.

export function APIReference() {
  return (
    <>
      <Section
        id="text-fields-api"
        numbered={false}
        title="TextField / TextArea API"
        description={"TextField는 단일 줄 입력, TextArea는 여러 줄 입력입니다. 값과 변경 이벤트에는 네이티브 입력 속성을 사용합니다."}
      >
        <p className="site-caption">{sourceDocumentedAPINote}</p>
        <ReferenceTable
          label="TextField / TextArea 속성"
          contracts={["TextField", "TextArea"]}
          rows={[
            ["label"],
            ["name", "undefined", "FormData에 담길 필드 이름입니다."],
            ["value / defaultValue", "undefined", "제어 상태의 현재값 또는 비제어 상태의 초기값입니다."],
            ["onChange", "undefined", "입력 이벤트를 전달합니다. event.currentTarget.value로 현재값을 읽습니다."],
            ["required / readOnly / disabled", "false", "필수값 검증, 읽기 전용, 비활성 상태를 지정합니다. 비활성 입력은 폼 제출에서 제외합니다."],
            ["requiredMark"],
            ["helperText"],
            ["error"],
            ["variant"],
            ["ref", "undefined", "실제 input 또는 textarea를 가리킵니다."],
            ["alignment"],
            ["hideLabel"],
            ["labelPosition"],
            ["className"],
            ["classNames"],
          ]}
        />
        <ReferenceTable
          label="TextField 속성"
          contracts="TextField"
          rows={[
            ["type"],
            ["clearable"],
            ["action"],
            ["prefix"],
            ["suffix"],
            ["prefixDecorative"],
            ["suffixDecorative"],
            ["size"],
          ]}
        />
        <ReferenceTable
          label="TextField / TextArea 스타일 토큰"
          rows={[
            ["--field-bg / --field-fill-bg", "CSS 변수", "--surface-raised / --surface", "기본 입력 영역의 배경과 fill 배경입니다. fill은 포커스할 때 --field-bg로 바뀝니다. 비활성은 --surface-disabled를 유지합니다."],
            ["--field-border / --field-border-hover", "CSS 변수", "바깥 배경과 3:1 이상인 회색", "기본·호버 테두리입니다. 라이트는 기본 Neutral 450, 호버 Neutral 600이고 DataGrid 필터 행의 기본은 Neutral 500입니다. 다크는 기본 Neutral 550, 호버 Neutral 400입니다. 포커스하면 테두리 대신 --focus 링을, 오류는 --border-danger를 표시합니다."],
            ["--field-text", "CSS 변수", "--text", "입력값 글자색입니다. 읽기 전용은 --text-readonly, 비활성은 --text-disabled를 유지합니다."],
            ["--control-radius / --focus", "공통 CSS 변수", "0 / 테마별 Blue", "Button·Select와 같은 모서리 반경과 키보드 포커스 링 색입니다."],
            ["적용 위치", "상속 범위", "—", "앞뒤 내용이나 지우기 버튼이 있는 입력은 감싼 그룹이 테두리와 배경을 그립니다. 필드 토큰은 className이나 상위 영역에 지정하세요."],
          ]}
        />
        <ReferenceTable
          label="TextArea 속성"
          contracts="TextArea"
          rows={[
            ["size"],
            ["rows / maxLength", "브라우저 기본값 / undefined", "여러 줄 입력의 행 수와 입력할 수 있는 최대 길이를 지정합니다."],
          ]}
        />
      </Section>
      <Section
        id="text-field-keyboard"
        title="키보드"
        description="입력은 브라우저 기본 키 동작을 따릅니다. 지우기와 비밀번호 표시 버튼은 입력 뒤의 Tab 순서에 포함됩니다."
      >
        <ReferenceTable
          label="TextField 키보드"
          rows={[
            ["Tab / Shift+Tab", "입력·보조 버튼", "기본 탐색", "입력, 지우기 버튼, 비밀번호 표시 버튼 순서로 이동합니다. 지우기 버튼은 값이 있을 때만 표시하며 readOnly·disabled에서는 숨깁니다."],
            ["Enter / Space", "지우기·표시 버튼", "지우기·표시 전환", "지우기 버튼은 onChange로 빈 문자열을 전달하고 입력에 포커스를 돌려줍니다. 비밀번호 표시 버튼은 값을 보이거나 가리며 버튼 이름도 표시·숨기기로 바뀝니다."],
            ["Enter", "입력", "기본 동작", "TextField는 브라우저의 폼 제출 동작을 따르고, TextArea는 줄을 바꿉니다."],
          ]}
        />
      </Section>
    </>
  );
}
