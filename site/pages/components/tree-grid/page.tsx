import { Link, Table, TableBody, TableCell, TableContainer, TableHeader, TableHeaderCell, TableRow } from "@idenflu/idf-ui-react";
import sources from "../../../dist/demo-sources.json";
import { ExampleFrame } from "../../../components/ExampleFrame";
import { Section } from "../../../components/Section";
import { TreeGridAPIReference } from "./api-reference";
import { ControlledTreeGrid } from "./controlled.example";
import { LazyTreeGrid } from "./lazy.example";
import { OrganizationGrid } from "./organization.example";
import { TreeGridPlaygroundDemos } from "./playground-demo";
import { SearchTreeGrid } from "./search.example";
import { SelectableTreeGrid } from "./selection.example";
import { SortedTreeGrid } from "./sort.example";
import { StickyTreeGrid } from "./sticky.example";

function LoadStatusTable({ rows }: { rows: readonly (readonly [status: string, meaning: string, behavior: string])[] }) {
  return (
    <TableContainer label="하위 행의 상태">
      <Table size="sm" style={{ minWidth: "34rem" }}>
        <caption className="sr-only">getChildRowsStatus가 반환하는 상태와 동작</caption>
        <TableHeader>
          <TableRow>{["상태", "뜻", "펼쳤을 때"].map((name) => <TableHeaderCell key={name} scope="col">{name}</TableHeaderCell>)}</TableRow>
        </TableHeader>
        <TableBody>
          {rows.map(([status, ...cells]) => (
            <TableRow key={status}>
              <TableHeaderCell scope="row"><code>{status}</code></TableHeaderCell>
              {cells.map((cell) => <TableCell key={cell}>{cell}</TableCell>)}
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </TableContainer>
  );
}

export function TreeGridPage() {
  return <>
    <Section
      id="tree-grid-organization"
      title="조직별 현황"
      description="첫 열의 화살표로 조직, 부서, 팀을 펼치고 접으며 인원과 처리 현황을 비교합니다. 하위 행이 없는 감사실과 팀에는 화살표가 없습니다."
    >
      <ExampleFrame language="tsx" filename="OrganizationGrid.tsx" code={sources["tree-grid/organization"]}>
        <OrganizationGrid />
      </ExampleFrame>
    </Section>
    <Section
      id="tree-grid-usage-guide"
      numbered={false}
      title="사용 기준"
      description="상위와 하위 항목을 펼쳐 가며 여러 열의 값을 비교할 때 TreeGrid를 사용합니다."
    >
      <ul>
        <li>계층에서 이름만 보고 이동하거나 선택할 때는 <Link href="#/components/tree">Tree</Link>를, 폼에서 값 하나를 고를 때는 <Link href="#/components/tree-select">TreeSelect</Link>를 사용합니다.</li>
        <li>계층이 없는 목록을 정렬하고 필터링하거나 셀을 편집할 때는 <Link href="#/components/data-grid">DataGrid</Link>를 사용합니다.</li>
        <li>첫 열에는 행의 이름을 두고, 금액과 수량 열에는 align="end"를 지정합니다. id, header, accessor, cell, align은 DataGrid 열과 뜻이 같습니다.</li>
        <li>getRowId에는 배열 순서나 이름 대신 바뀌지 않는 ID를 반환합니다. 펼침 상태와 포커스가 이 값을 따라갑니다.</li>
        <li>상위 행의 합계는 앱에서 계산해 값으로 전달합니다. 편집, 열별 필터와 가상 스크롤은 지원하지 않습니다.</li>
      </ul>
    </Section>
    <TreeGridPlaygroundDemos />
    <Section
      id="tree-grid-expanded"
      title="펼침 상태 제어"
      description="펼친 행의 ID를 앱에서 관리합니다. 순서를 바꿔도 같은 ID의 행이 펼쳐져 있습니다. 상태를 직접 관리하지 않으려면 defaultExpanded로 처음 펼칠 행만 지정합니다."
    >
      <ExampleFrame language="tsx" filename="ControlledTreeGrid.tsx" code={sources["tree-grid/controlled"]}>
        <ControlledTreeGrid />
      </ExampleFrame>
    </Section>
    <Section
      id="tree-grid-selection"
      title="행 선택"
      description="다른 조직에 속한 두 팀을 고르고 본사를 접었다 펼쳐 보세요. 접힌 팀의 선택도 유지됩니다. 폐지한 출력실은 선택할 수 없습니다."
    >
      <ExampleFrame language="tsx" maxHeight={480} filename="SelectableTreeGrid.tsx" code={sources["tree-grid/selection"]}>
        <SelectableTreeGrid />
      </ExampleFrame>
      <ul>
        <li>selectionMode를 지정해야 선택 표시가 나타납니다. multiple은 체크박스, single은 라디오로 선택 상태를 배경색과 함께 표시합니다. single에서도 고른 행을 다시 누르면 해제합니다.</li>
        <li>상위 행을 선택해도 하위 행은 선택하지 않고, 하위 행을 모두 선택해도 상위 행은 그대로입니다. 하위 조직까지 함께 처리하려면 onSelectedRowIdsChange에서 필요한 ID를 더하세요.</li>
        <li>선택은 화면에 보이는지와 관계없이 ID로 유지합니다. 접힌 행과 지금 데이터에 없는 행의 ID도 목록에 남으므로, 삭제한 행의 ID는 앱에서 뺍니다.</li>
        <li>펼침 버튼과 셀 안의 링크·버튼을 눌러도 선택은 바뀌지 않습니다. 선택을 켜면 Space는 행 선택, Enter는 펼치기와 접기를 맡습니다.</li>
      </ul>
    </Section>
    <Section
      id="tree-grid-sort"
      title="같은 단계의 행 정렬"
      description="열 제목을 누를 때마다 오름차순, 내림차순, 원래 순서로 바뀝니다. 팀은 자기 조직 아래에서만 순서를 바꿉니다. 부산지사를 펼치면 팀도 현재 순서로 나타납니다."
    >
      <ExampleFrame language="tsx" maxHeight={480} filename="SortedTreeGrid.tsx" code={sources["tree-grid/sort"]}>
        <SortedTreeGrid />
      </ExampleFrame>
      <ul>
        <li>정렬할 열에 sortable을 지정합니다. 최상위 행끼리, 각 상위 행의 바로 아래 행끼리 정렬하고 전달한 배열은 바꾸지 않습니다.</li>
        <li>숫자는 크기로, 글자는 한국어 순서로 비교하며 글자 속 숫자도 크기로 봅니다. 그래서 2층이 10층보다 앞섭니다. 값이 같으면 전달한 순서를 유지합니다.</li>
        <li>null, undefined, 빈 문자열과 NaN은 방향과 관계없이 마지막에 둡니다. 0은 값으로 정렬합니다. 표시하는 값과 순서가 다르면 sortAccessor를 지정하세요.</li>
        <li>정렬은 받은 행에만 적용합니다. 서버가 정렬한 행을 전달해도 화면에서 같은 규칙으로 다시 정렬하므로, 서버의 기준이 다르면 sortAccessor로 맞추세요.</li>
      </ul>
    </Section>
    <Section
      id="tree-grid-search"
      // Unnumbered, so the numbered addresses of later sections stay the same.
      numbered={false}
      title="하위 행 검색"
      description="‘운영’을 검색하면 서로 다른 본부의 운영팀이 상위 경로와 함께 나타납니다. 검색어를 지우면 검색 전에 펼친 행으로 돌아갑니다."
    >
      <ExampleFrame language="tsx" maxHeight={480} filename="SearchTreeGrid.tsx" code={sources["tree-grid/search"]}>
        <SearchTreeGrid />
      </ExampleFrame>
      <ul>
        <li>query에 검색어를 전달합니다. 접힌 행을 포함해 getChildRows가 반환하는 모든 단계에서 찾고, 일치하는 행이 없는 가지는 숨깁니다. 대소문자와 띄어쓰기는 구분하지 않습니다.</li>
        <li>상위 행이 일치하면 그 아래 행은 일치하지 않아도 모두 볼 수 있습니다. 일치하는 하위 행이 없으면 자동으로 펼치지 않으므로 필요할 때 펼치세요. 경로로만 표시한 상위 행 아래에는 일치하는 하위 행만 나타납니다.</li>
        <li>일치하는 행까지의 경로는 임시로 펼칩니다. 검색 중에 펼치거나 접은 상태는 같은 검색어에서만 유지되고 expanded와 onExpandedChange에는 반영되지 않습니다.</li>
        <li>정렬은 검색 결과의 같은 단계 안에서 적용합니다. 숨은 행의 선택도 유지되므로 선택한 행을 처리하는 화면에서는 전체 선택 개수를 함께 표시하세요.</li>
        <li>getSearchText를 생략하면 모든 열의 accessor 값을 검색합니다. 금액이나 상태 코드처럼 화면과 다른 값이 있으면 검색할 문구를 직접 반환하세요.</li>
      </ul>
    </Section>
    <Section
      id="tree-grid-sticky"
      // Unnumbered, so the numbered addresses of later sections stay the same.
      numbered={false}
      title="머리글과 첫 열 고정"
      description="월별 처리 건수를 오른쪽과 아래로 스크롤해 보세요. 조직 이름과 월이 남아 있어 어느 값인지 확인할 수 있습니다."
    >
      <ExampleFrame language="tsx" maxHeight={480} filename="StickyTreeGrid.tsx" code={sources["tree-grid/sticky"]}>
        <StickyTreeGrid />
      </ExampleFrame>
      <ul>
        <li>maxHeight를 지정하면 넘치는 행을 표 안에서 스크롤하고 머리글을 고정합니다. stickyFirstColumn은 첫 열만 고정하며, 두 속성은 따로 쓸 수 있습니다.</li>
        <li>화면이 좁아 첫 열과 나머지 중 가장 넓은 열을 함께 보일 수 없으면 첫 열도 함께 스크롤합니다. 휴대폰에서도 고정하려면 첫 열의 width를 줄이세요.</li>
        <li>방향키로 이동한 셀은 고정한 머리글과 첫 열에 가려지지 않게 스크롤합니다.</li>
        <li>고정한 첫 열은 행의 배경색을 따릅니다. classNames.row로 배경을 바꿀 때는 뒤의 값이 비치지 않게 불투명한 색을 쓰세요.</li>
      </ul>
    </Section>
    <Section
      id="tree-grid-lazy"
      title="펼칠 때 하위 행 불러오기"
      description="본사와 부산지사를 이어서 펼치면 부산지사의 응답이 먼저 옵니다. 대전지사는 처음에 실패하므로 다시 시도하고, 제주지사에서는 빈 결과를 확인하세요."
    >
      <ExampleFrame language="tsx" maxHeight={480} filename="LazyTreeGrid.tsx" code={sources["tree-grid/lazy"]}>
        <LazyTreeGrid />
      </ExampleFrame>
      <LoadStatusTable rows={[
          ["idle", "아직 요청하지 않음", "행이 펼쳐져 보이면 onLoadChildRows를 한 번 호출합니다. defaultExpanded나 expanded로 처음부터 펼친 행도 같습니다."],
          ["loading", "요청 중", "하위 행 자리에 대기 상태를 표시합니다. 접었다 다시 펼쳐도 새로 요청하지 않습니다."],
          ["loaded", "완료", "getChildRows의 행을 표시합니다. 빈 배열이면 하위 항목이 없다고 알립니다. 다시 펼쳐도 요청하지 않습니다."],
          ["error", "실패", "그 행 아래에만 실패를 표시합니다. 버튼을 누르거나 상태 행에서 Enter 또는 Space를 누르면 onLoadChildRows를 호출합니다."],
          ["undefined", "나중에 불러오지 않음", "getChildRows의 행을 표시합니다. 하위 행이 없으면 펼침 버튼이 없는 말단 행입니다."],
        ]} />
      <ul>
        <li>요청, 취소와 보관은 앱이 맡습니다. onLoadChildRows가 불리면 상태를 loading으로 바꾸고, 응답을 부모 ID로 저장하세요. 부모마다 따로 저장하면 응답 순서가 바뀌어도 섞이지 않습니다.</li>
        <li>응답은 펼침 상태를 바꾸지 않습니다. 요청 중에 접은 행은 응답이 와도 접혀 있고, 다시 펼치면 받은 행을 바로 표시합니다. 삭제한 행의 요청은 취소하고 늦게 온 응답은 버리세요. 펼친 행을 삭제했다 되살리면 펼친 상태로 돌아와 다시 요청합니다.</li>
        <li>받은 행을 다시 조회하려면 상태를 idle로 되돌립니다. 이미 있는 하위 행은 그대로 두고 그 아래에 상태를 표시합니다.</li>
        <li>query는 이미 받은 행에서만 찾고 요청을 보내지 않습니다. 검색 중에 도착한 하위 행도 같은 검색어로 거릅니다. 아직 받지 않은 범위를 화면에 알리고, 전체에서 찾아야 하면 서버에서 검색한 결과를 rows로 전달하세요.</li>
        <li>재시도 버튼이 사라지면 포커스는 상태 행에 남고, 하위 행이 도착해 상태 행도 없어지면 상위 행으로 옮깁니다. 대기, 실패와 도착은 스크린 리더에도 알립니다.</li>
      </ul>
    </Section>
    <TreeGridAPIReference />
  </>;
}
