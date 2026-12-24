import { Section } from "../../../components/Section";
import { ReferenceTable } from "../field-api-table";

export function APIReference() {
  return (
    <Section
      id="empty-state-api"
      numbered={false}
      title="EmptyState API"
      description="아래 속성과 div의 기본 속성을 받습니다. 표시만 담당하며 role이나 aria-live를 스스로 지정하지 않습니다."
    >
      <ReferenceTable
        label="EmptyState 속성"
        contracts="EmptyState"
        rows={[
          ["title", "필수", "비어 있는 이유를 알리는 제목입니다."],
          ["titleAs", "h3", "문서 구조에 맞는 제목 태그입니다. h1~h6 또는 p를 지정합니다. 표나 좁은 패널처럼 제목 단계가 필요 없으면 p를 사용합니다. 글자 크기는 size로 정합니다."],
          ["icon", "undefined", "제목 위에 표시하는 장식 아이콘입니다. 보조 기술에는 전달하지 않습니다. size를 지정하지 않은 Icon은 단계에 따라 24·32·40px로 표시합니다."],
          ["description", "undefined", "다음에 할 일을 알려주는 설명입니다."],
          ["actions", "undefined", "등록이나 조건 초기화처럼 바로 실행할 버튼과 링크입니다. 한 줄에 들어가지 않으면 다음 줄에 배치합니다."],
          ["size", "md", "여백, 아이콘과 제목의 크기입니다. sm은 표와 좁은 패널, md는 카드와 목록, lg는 페이지 전체에 사용합니다."],
          ["className", "undefined", "루트에 추가할 클래스입니다. 높이를 지정하면 내용을 세로 가운데에 놓습니다."],
          ["ref", "undefined", "루트 div를 가리킵니다."],
        ]}
      />
    </Section>
  );
}
