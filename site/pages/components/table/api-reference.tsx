import { Section } from "../../../components/Section";
import { ReferenceTable } from "../field-api-table";

export function APIReference() {
  return (
    <Section
      id="table-api"
      numbered={false}
      title="Table / Pagination API"
      description={"TableHeader와 TableBody에 행과 셀을 배치합니다. Pagination을 사용할 때 현재 페이지와 표시할 데이터는 호출부에서 관리합니다."}
    >
      <ReferenceTable
        label="Table 속성"
        contracts="Table"
        rows={[
          ["scrollLabel", "undefined", "Table 자체의 스크롤 영역에 접근 가능한 이름을 지정합니다. TableContainer로 감싸면 바깥 영역의 이름은 TableContainer의 label을 사용합니다."],
          ["ref", "undefined", "실제 table 요소를 가리킵니다."],
          ["size", "md", "셀 위아래 여백으로 행 높이를 sm·md·lg로 정합니다. 셀 안의 Badge 크기는 바꾸지 않습니다."],
          ["interactive", "false", "행에 포인터 커서와 hover 배경을 표시합니다. 행 전체가 동작할 때 사용합니다."],
          ["maxHeight", "undefined", "표 영역의 최대 높이입니다. 숫자는 픽셀이며 넘치면 표 안에서 스크롤합니다."],
          ["fillHeight", "false", "높이가 정해진 세로 flex 레이아웃에서 남은 높이를 채웁니다."],
        ]}
      />
      <ReferenceTable
        label="TableContainer 속성"
        contracts="TableContainer"
        rows={[
          ["label", "필수", "테이블을 감싸는 영역의 접근 가능한 이름입니다."],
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
  );
}
