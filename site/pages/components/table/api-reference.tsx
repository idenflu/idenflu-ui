import { Section } from "../../../components/Section";
import { ReferenceTable } from "../field-api-table";

export function APIReference() {
  return (
    <>
      <Section
        id="table-api"
        numbered={false}
        title="Table / Pagination API"
        description={"TableHeader·TableBody·TableFooter는 thead·tbody·tfoot으로 렌더링합니다. 각 섹션에 TableRow를 두고 머리글은 TableHeaderCell, 데이터는 TableCell을 사용합니다. 표 제목은 caption, 열 너비는 colgroup으로 지정합니다. Pagination을 사용할 때 현재 페이지와 표시할 데이터는 호출부에서 관리합니다."}
      >
        <ReferenceTable
          label="Table 속성"
          contracts="Table"
          rows={[
            ["scrollLabel", "undefined", "Table 자체의 스크롤 영역에 접근 가능한 이름을 지정합니다. TableContainer로 감싸면 바깥 영역의 이름은 TableContainer의 label을 사용합니다. Table은 좁은 화면에서 가로로 스크롤할 수 있는 영역을 기본으로 제공합니다."],
            ["ref", "undefined", "실제 table 요소를 가리킵니다."],
            ["size", "md", "셀 위아래 여백으로 행 높이를 sm·md·lg로 정합니다. 여백은 sm 4px(--space-01)·md 8px(--space-02)·lg 12px(--space-03)이며 글자 크기와 좌우 여백은 같습니다. 크기를 data-size가 아닌 data-density로 표시하므로 셀 안의 Badge 크기는 바꾸지 않습니다. 20px 배지가 필요하면 Badge에 size=\"sm\"을 지정합니다."],
            ["interactive", "false", "행에 포인터 커서와 hover 배경을 표시합니다. 행 전체가 동작할 때 사용합니다. 선택하지 않은 행은 안의 컨트롤에 키보드 포커스가 있을 때도 hover 배경을 표시하고, 선택한 행은 별도의 hover 배경을 사용합니다."],
            ["maxHeight", "undefined", "표 영역의 최대 높이입니다. 숫자는 픽셀이며 넘치면 표 안에서 스크롤합니다."],
            ["fillHeight", "false", "높이가 정해진 세로 flex 레이아웃에서 남은 높이를 채웁니다. Table을 flex 컨테이너의 직접 자식으로 배치하고, 높이를 바깥 flex 레이아웃에서 받는다면 중간 flex 항목에도 min-height: 0을 지정하세요."],
          ]}
        />
        <ReferenceTable
          label="TableContainer 속성"
          contracts="TableContainer"
          rows={[
            ["label", "필수", "테이블을 감싸는 영역의 접근 가능한 이름입니다. maxHeight·fillHeight가 없는 표를 감싸면 가로 스크롤은 TableContainer가 담당합니다."],
          ]}
        />
        <ReferenceTable
          label="TableHeaderCell 속성"
          contracts="TableHeaderCell"
          rows={[
            ["scope", "undefined", "열 또는 행의 머리글인지 명시합니다."],
          ]}
        />
        <ReferenceTable
          label="Pagination 속성"
          contracts="Pagination"
          rows={[
            ["page", "필수", "현재 페이지 번호이며 1부터 시작합니다."],
            ["pageCount", "필수", "전체 페이지 수입니다."],
            ["onPageChange", "필수", "페이지 버튼을 누르면 이동할 번호를 전달합니다. 호출부에서 page를 갱신합니다."],
            ["previousLabel / nextLabel", "이전 / 다음", "이전·다음 버튼의 접근 가능한 이름을 지정합니다."],
            ["pageLabel", "페이지 번호 + 페이지", "각 페이지 번호 버튼의 접근 가능한 이름을 생성합니다."],
            ["aria-label", "페이지 탐색", "페이지 탐색 영역의 접근 가능한 이름입니다."],
            ["size", "md", "페이지 버튼의 높이를 sm·md·lg로 정합니다."],
            ["ref", "undefined", "nav 요소를 가리킵니다."],
          ]}
        />
      </Section>
      <Section
        id="table-styles"
        numbered={false}
        title="스타일"
        description={"Table 컴포넌트는 아래 클래스를 자동으로 지정합니다. 기존 HTML 표에 패키지의 표 스타일을 적용하려면 같은 클래스를 직접 지정하세요. 헤더와 푸터는 진한 구분선, 본문 행 사이는 연한 구분선을 사용합니다. 본문의 마지막 행은 진한 구분선으로 마감하며, 세로 스크롤바가 생기면 이 선을 숨깁니다."}
      >
        <ReferenceTable
          label="Table 스타일"
          rows={[
            [".idsTable-root", "CSS 선택자", "Table", "table 요소에 지정합니다."],
            [".idsTable-header / .idsTable-body / .idsTable-footer", "CSS 선택자", "TableHeader / TableBody / TableFooter", "thead·tbody·tfoot 요소에 지정합니다."],
            [".idsTable-row / .idsTable-cell", "CSS 선택자", "TableRow / TableCell", "tr과 td 요소에 지정합니다."],
            [".idsTable-cell.idsTable-headerCell", "CSS 선택자", "TableHeaderCell", "th 요소에는 두 클래스를 함께 지정합니다."],
            [".idsTable-sm / .idsTable-md / .idsTable-lg", "CSS 선택자", "Table size", "table 요소에 지정해 셀 위아래 여백을 정합니다."],
            [".idsTable-interactive", "CSS 선택자", "Table interactive", "table 요소에 지정해 행 hover와 포인터 커서를 켭니다."],
            ["data-selected=\"true\"", "행 상태 속성", "undefined", "선택한 tr에 지정하면 배경과 시작선으로 강조합니다. interactive가 아니어도 적용합니다."],
          ]}
        />
      </Section>
    </>
  );
}

export function KeyboardReference() {
  return (
    <Section
      id="table-keyboard"
      numbered={false}
      title="키보드"
      description="표 영역은 Tab으로 포커스할 수 있습니다. 셀 안의 버튼, 체크박스, 링크는 네이티브 키보드 동작을 사용합니다."
    >
      <ReferenceTable
        label="Table 키보드"
        rows={[
          ["Tab / Shift+Tab", "스크롤 영역", "이동", "표 스크롤 영역과 셀 안의 컨트롤로 이동합니다. maxHeight나 fillHeight로 본문이 넘치면 세로·가로 스크롤바도 Tab 순서에 포함합니다."],
          ["방향키", "스크롤 영역", "스크롤", "포커스한 스크롤 영역을 브라우저 기본 동작으로 스크롤합니다."],
          ["↑ / ↓ / ← / →", "스크롤바", "40px 이동", "포커스한 스크롤바의 방향으로 40px씩 스크롤합니다. ↑·←는 앞으로, ↓·→는 뒤로 이동합니다. 헤더와 푸터는 고정한 채 본문만 스크롤합니다."],
          ["PageUp / PageDown", "스크롤바", "한 화면 이동", "세로 스크롤바는 고정된 헤더와 푸터를 뺀 본문 높이만큼, 가로 스크롤바는 보이는 너비만큼 이동합니다."],
          ["Home / End", "스크롤바", "처음·끝", "스크롤 위치를 처음이나 끝으로 옮깁니다."],
          ["Enter / Space", "Pagination 버튼", "페이지 이동", "이전·다음·번호 버튼으로 onPageChange에 새 페이지를 전달합니다. 첫·마지막 페이지에서는 이전·다음 버튼을 비활성화합니다."],
        ]}
      />
    </Section>
  );
}
