import { ExampleFrame } from "../../../components/ExampleFrame";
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
        <ExampleFrame language="tsx" maxHeight={320} label="검색과 작업 실행 코드" code={sources["command-palette/quick"]}>
          <QuickSearchExample />
        </ExampleFrame>
      </Section>
      <Section id="command-palette-usage-guide" numbered={false} title="사용 기준"
        description="여러 화면의 항목과 작업을 이름으로 찾아 바로 실행할 때 CommandPalette를 사용합니다.">
        <ul>
          <li>폼에 저장할 값을 고를 때는 <a className="foundation-token-link" href="#/components/select">SearchSelect</a>를 사용합니다. CommandPalette는 고른 항목을 값으로 보관하지 않고 onSelect로 동작을 실행합니다.</li>
          <li>한 버튼에 딸린 몇 개의 동작은 검색이 필요 없는 <a className="foundation-token-link" href="#/components/dropdown-menu">DropdownMenu</a>로 제공합니다.</li>
          <li>목록이나 표의 조회 조건은 <a className="foundation-token-link" href="#/components/filter-bar">FilterBar</a>에 둡니다. 검색 결과를 화면에 계속 표시할 때도 같습니다.</li>
          <li>어느 화면에서나 열어야 하면 <a className="foundation-token-link" href="#/components/dialog">Dialog</a> 안에 넣고 단축키를 연결합니다. 단축키를 모르는 사용자도 열 수 있도록 버튼을 함께 둡니다.</li>
          <li>이곳에서만 실행할 수 있는 작업을 만들지 않습니다. 같은 작업을 메뉴나 화면의 버튼에서도 실행할 수 있게 합니다.</li>
        </ul>
      </Section>
      <Section id="command-palette-dialog" title="단축키로 빠른 검색 열기"
        description="빠른 검색 버튼이나 ⌘ K, Ctrl K로 창을 엽니다. Esc로 닫으면 이전 위치에 포커스가 돌아갑니다. 앱이 단축키를 등록하고 열려 있을 때만 검색을 렌더링합니다.">
        <ExampleFrame language="tsx" maxHeight={320} label="단축키와 Dialog 코드" code={sources["command-palette/dialog"]}>
          <SearchDialogExample />
        </ExampleFrame>
      </Section>
      <APIReference />
    </>
  );
}
