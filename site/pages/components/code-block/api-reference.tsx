import { Section } from "../../../components/Section";
import { focusProps, ReferenceTable } from "../field-api-table";

export function APIReference() {
  return (
    <Section
      id="code-block-api"
      numbered={false}
      title="CodeBlock API"
      description={"텍스트를 코드로 표시하고, 필요할 때 현재 표시된 코드를 복사할 수 있습니다."}
    >
      <ReferenceTable
        label="CodeBlock 속성"
        contracts="CodeBlock"
        rows={[
          ["code", "필수", "표시할 코드 문자열입니다."],
          ["language", "필수", "구문 강조와 포맷에 사용할 언어를 정합니다. 대소문자는 구분하지 않습니다. TSX, JSX, TypeScript(ts), JavaScript(js), HTML, CSS, SCSS, JSON, XML, YAML(yml), Markdown(md), SQL, GraphQL(gql), Shell(bash, sh), Dockerfile, Python(py), Java, C, C++(cpp), C#(cs), Go, Rust, PHP, Ruby, Swift, Kotlin, Dart를 지원합니다. 지원하지 않는 언어는 단색으로 표시합니다."],
          ["filename", "미지정", "머리글에 표시할 파일명입니다. 생략하거나 공백만 입력하면 언어 이름을 표시합니다. 확장자는 구문 강조와 포맷에 영향을 주지 않으며 파일명은 복사되지 않습니다."],
          ["highlight", "default", "default, subtle, vivid 중 하나를 지정하거나 false로 끕니다. subtle은 차분한 색상, vivid는 키워드와 함수 이름을 선명하게 강조합니다. 생략하면 CodeBlockHighlightContext 값을 따르고, 블록에 지정한 값이 Context보다 우선합니다."],
          ["format", "none", "pretty를 지정하면 유효한 JSON과 XML에 줄바꿈과 들여쓰기를 적용합니다."],
          ["indentSize", "2", "pretty 포맷의 들여쓰기 너비입니다. 0 이상의 정수를 받습니다."],
          ["copy", "false", "표시된 텍스트를 서식 없이 클립보드에 복사하는 버튼과 결과 안내를 제공합니다."],
          ["wrap", "false", "긴 줄을 영역 너비에 맞춰 표시합니다. 복사한 코드에는 줄바꿈을 추가하지 않습니다."],
          ["maxHeight", "미지정", "코드 본문의 최대 높이입니다. 숫자는 px로 적용하며 넘치는 내용은 본문 안에서 스크롤합니다."],
          ["aria-label", "머리글 + 코드", "코드 영역에 접근 가능한 이름을 지정합니다. 생략하면 파일명 또는 언어 이름에 ‘코드’를 붙입니다."],
          ["ref", "undefined", "코드 블록의 루트 div를 가리킵니다."],
          ["className", "undefined", "코드 블록 바깥 요소에 추가할 클래스입니다."],
          ["id", "undefined", "코드 블록 바깥 요소의 id입니다. data-*도 같은 요소에 전달합니다."],
          ...focusProps,
        ]}
      />
    </Section>
  );
}

export function KeyboardReference() {
  return (
    <Section
      id="code-block-keyboard"
      numbered={false}
      title="키보드"
      description="코드 본문은 Tab으로 포커스할 수 있는 영역입니다. copy를 지정하면 머리글에 복사 버튼을 표시합니다."
    >
      <ReferenceTable
        label="CodeBlock 키보드"
        rows={[
          ["Tab / Shift+Tab", "복사 버튼·코드 본문", "이동", "복사 버튼과 코드 본문 영역으로 이동합니다. aria-label을 생략하면 파일명 또는 언어 이름에 ‘코드’를 붙여 본문 영역을 안내합니다."],
          ["Enter / Space", "복사 버튼", "복사", "화면에 표시된 코드를 클립보드에 복사하고 결과 문구를 상태 메시지로 알립니다."],
          ["방향키", "코드 본문", "스크롤", "maxHeight나 긴 줄 때문에 넘친 본문을 스크롤합니다."],
        ]}
      />
    </Section>
  );
}
