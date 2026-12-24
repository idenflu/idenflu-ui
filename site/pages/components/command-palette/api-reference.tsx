import { ClassNamesTable, StateTable } from "../style-target-tables";
import { Section } from "../../../components/Section";
import { focusProps, ReferenceTable } from "../field-api-table";

export function APIReference() {
  return (
    <Section id="command-palette-api" numbered={false} title="CommandPalette API"
      description="입력과 결과 목록을 함께 표시합니다. 창 열기, 선택 후 이동, 검색어 초기화는 앱에서 처리합니다.">
      <ReferenceTable label="CommandPalette 속성" contracts="CommandPalette" rows={[
        ["label", "필수", "입력과 결과 목록에 전달하는 접근 가능한 이름입니다."],
        ["items", "필수", "같은 그룹의 항목을 모아 그룹이 처음 등장한 순서대로 표시합니다."],
        ["onSelect", "필수", "클릭하거나 Enter를 누르면 현재 항목을 전달합니다. 한글 조합 중에는 실행하지 않습니다."],
        ["placeholder", "label", "검색어가 없을 때 입력에 표시합니다."],
        ["query", "undefined", "앱이 관리하는 검색어입니다. onQueryChange와 함께 사용합니다."],
        ["defaultQuery", "빈 문자열", "query를 생략했을 때의 초기 검색어입니다."],
        ["onQueryChange", "undefined", "입력하거나 지우기 버튼을 누르면 바뀐 검색어를 전달합니다."],
        ["filter", "true", "공백과 대소문자를 무시하고 부분 일치로 찾습니다. 앱이 검색한 결과를 전달할 때는 false로 설정합니다."],
        ["emptyText", "지역화된 검색 결과 없음 문구", "결과가 없을 때 보조 기술에도 알릴 문구입니다."],
        ["className", "undefined", "입력과 목록을 감싼 영역에 클래스를 추가합니다."],
        ["classNames", "undefined", "option은 각 결과 항목, description은 항목의 설명에 클래스를 추가합니다. 키보드로 고른 항목은 option의 aria-selected=\"true\"로 구분합니다."],
        ["id", "자동 ID", "검색 입력의 id입니다. data-*도 검색 입력에 전달합니다."],
        ["ref", "undefined", "검색 입력을 가리킵니다. Dialog의 initialFocusRef로 사용할 수 있습니다."],
        ...focusProps,
      ]} />
      <ReferenceTable label="CommandPaletteItem 속성" contracts="CommandPaletteItem" rows={[
        ["id", "필수", "모든 그룹에서 고유한 식별자입니다. 검색 결과가 바뀌어도 같은 항목에는 같은 값을 사용합니다."],
        ["label", "필수", "검색 대상인 항목 이름입니다."],
        ["group", "undefined", "그룹 이름입니다. 생략하면 제목 없이 표시합니다. 그룹 이름도 검색됩니다."],
        ["description", "undefined", "오른쪽에 표시하는 보조 문구입니다. 프로젝트 번호처럼 검색에 쓸 수 있습니다."],
        ["icon", "undefined", "이름 앞의 장식용 아이콘입니다. 버튼 등 별도 조작 요소는 넣지 않습니다."],
        ["keywords", "undefined", "표시하지 않고 검색에만 사용하는 동의어 목록입니다."],
      ]} />
      <ClassNamesTable label="CommandPalette classNames" rows={[
        ["option", "결과 목록의 선택 항목입니다.", "표시한 결과마다 1개"],
        ["description", "결과의 보조 설명입니다.", "설명이 있는 결과마다 1개"],
      ]} />
      <StateTable label="CommandPalette 상태 속성" rows={[
        ["option", 'aria-selected="true"', "현재 가리키는 결과", '다른 결과는 "false"입니다.'],
      ]} />
    </Section>
  );
}
