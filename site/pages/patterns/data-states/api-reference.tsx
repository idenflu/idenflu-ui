import { Section } from "../../../components/Section";
import { ReferenceTable } from "../../components/field-api-table";

export function APIReference() {
  return (
    <Section
      id="data-state-api"
      numbered={false}
      title="DataState API"
      description="DataState와 useDataState는 같은 조회·검색 옵션을 받습니다. 검색어는 내부 상태로 두거나 query와 onQueryChange로 앱 상태와 맞춥니다. useDataState가 반환하는 setQuery도 onQueryChange로 새 검색어를 알리며 렌더링 사이에 바뀌지 않습니다. DataState의 ref는 루트 section을 가리킵니다. 루트에는 idsDataState-root 클래스와 현재 상태(loading·error·empty·no-results·success)의 data-state 속성이 붙습니다. 상태 문구와 버튼 문구는 LocaleProvider의 dataState 문구를 따릅니다."
    >
      <ReferenceTable
        label="DataState 속성"
        contracts="DataState<T>"
        rows={[
          ["load", "필수", "AbortSignal을 받아 목록을 반환하는 조회 함수입니다. 새 요청을 시작하거나 화면에서 제거되면 이전 요청을 취소합니다."],
          ["matches", "필수", "항목이 앞뒤 공백을 제외한 검색어와 맞는지 판단합니다. 검색어가 비어 있으면 모든 항목을 표시합니다."],
          ["initialItems", "[]", "첫 조회 전에 표시할 목록입니다."],
          ["query", "undefined", "외부에서 제어하는 검색어입니다. 입력과 검색 초기화는 onQueryChange로만 알리므로 부모가 값을 갱신해야 합니다."],
          ["defaultQuery", "''", "query를 지정하지 않을 때 처음 사용할 검색어입니다."],
          ["onQueryChange", "undefined", "검색 필드 입력, 지우기 버튼, 검색 초기화로 검색어가 바뀌면 새 값을 전달합니다."],
          ["renderItem", "필수", "결과 목록의 각 항목 내용을 렌더링합니다."],
          ["getKey", "필수", "결과 목록 항목의 React key를 반환합니다."],
          ["searchLabel", "검색", "검색 필드의 라벨입니다. 생략하면 LocaleProvider의 dataState.search 문구를 씁니다."],
          ["id", "undefined", "루트 section의 id입니다. data-*도 루트에 전달하며 data-state는 바꿀 수 없습니다."],
          ["onFocus / onBlur", "undefined", "포커스가 검색 필드·버튼·목록에 들어오거나 모두 벗어날 때 한 번 호출합니다. 조회하는 동안 버튼이 비활성화되어 포커스를 잃으면 onBlur를, 조회가 끝나 버튼으로 돌아오면 onFocus를 호출합니다."],
        ]}
      />
    </Section>
  );
}
