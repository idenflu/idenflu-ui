import { CodeBlock } from "@idenflu/idf-ui-react";
import { Section } from "../../../components/Section";
import sources from "../../../dist/demo-sources.json";
import { APIReference } from "./api-reference";
import { SearchDialogExample } from "./dialog.example";
import { QuickSearchExample } from "./quick.example";

export function CommandPalettePage() {
  return (
    <>
      <Section id="command-palette-search" title="프로젝트 검색과 작업 실행"
        description="프로젝트 번호나 ‘담당자’를 검색해 보세요. ↑·↓로 그룹 사이를 이동하고 Enter나 클릭으로 선택합니다. 멤버 배정과 테마 변경은 이 예제에만 적용됩니다.">
        <QuickSearchExample />
        <CodeBlock language="tsx" copy maxHeight={320} aria-label="검색과 작업 실행 코드"
          code={sources["command-palette/quick"]} />
      </Section>
      <Section id="command-palette-dialog" title="단축키로 빠른 검색 열기"
        description="빠른 검색 버튼이나 ⌘ K, Ctrl K로 창을 엽니다. Esc로 닫으면 이전 위치에 포커스가 돌아갑니다. 앱이 단축키를 등록하고 열려 있을 때만 검색을 렌더링합니다.">
        <SearchDialogExample />
        <CodeBlock language="tsx" copy maxHeight={320} aria-label="단축키와 Dialog 코드"
          code={sources["command-palette/dialog"]} />
      </Section>
      <APIReference />
    </>
  );
}
