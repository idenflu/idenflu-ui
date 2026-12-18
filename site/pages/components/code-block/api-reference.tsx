import { Section } from "../../../components/Section";
import { ReferenceTable } from "../field-api-table";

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
          ["language", "필수", "표시할 언어와 구문 분석 방식을 정합니다. 대소문자 구분 없이 tsx, js, python, c++, sh 등으로 지정합니다."],
          ["highlight", "default", "default, subtle, vivid 중 하나를 지정하거나 false로 끕니다. 생략하면 CodeBlockHighlightContext 값을 따릅니다. idenflu ui 문서의 초기값은 subtle입니다."],
          ["format", "none", "pretty를 지정하면 유효한 JSON과 XML에 줄바꿈과 들여쓰기를 적용합니다."],
          ["indentSize", "2", "pretty 포맷의 들여쓰기 너비입니다. 0 이상의 정수를 받습니다."],
          ["copy", "false", "표시된 텍스트를 클립보드에 복사하는 버튼과 결과 안내를 제공합니다."],
          ["wrap", "false", "긴 줄을 영역 너비에 맞춰 표시합니다. 복사한 코드에는 줄바꿈을 추가하지 않습니다."],
          ["maxHeight", "미지정", "코드 본문의 최대 높이입니다. 숫자는 px로 적용하며 넘치는 내용은 본문 안에서 스크롤합니다."],
          ["aria-label", "언어 + 코드", "코드 영역에 접근 가능한 이름을 지정합니다."],
          ["ref", "undefined", "코드 블록의 루트 div를 가리킵니다."],
          ["className", "undefined", "코드 블록 바깥 요소에 추가할 클래스입니다."],
        ]}
      />
    </Section>
  );
}
