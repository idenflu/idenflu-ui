import { Section } from "../../../components/Section";
import { ReferenceTable } from "../field-api-table";

export function APIReference() {
  return (
    <Section
      id="grid-api"
      numbered={false}
      title="Grid API"
      description={"배치 속성은 단일 값 또는 { base, sm, md, lg, xl } 객체를 받습니다. sm 600px·md 900px·lg 1200px·xl 1440px부터 적용하며 생략한 구간은 앞 구간의 값을 이어받습니다."}
    >
      <ReferenceTable
        label="Grid 속성"
        contracts="Grid"
        rows={[
          ["columns", "1", "양의 정수로 열 수를 지정합니다."],
          ["gap / rowGap / columnGap", "gap var(--space-06)", "Box와 같이 숫자는 px, 문자열은 CSS 길이입니다. 기본값은 기본 여백에서 24px이며 여백 배율을 따릅니다. 숫자 간격은 고정되므로 여백 배율을 따르려면 var(--space-06) 같은 토큰 문자열을 지정합니다."],
          ["alignItems / justifyItems", "stretch", "항목의 세로·가로 정렬입니다."],
          ["ref", "undefined", "Grid 루트 div를 가리킵니다."],
        ]}
      />
      <ReferenceTable
        label="GridItem 속성"
        contracts="GridItem"
        rows={[
          ["colSpan", "1", "병합할 열 수입니다. full은 현재 Grid의 전체 열을 사용합니다. 숫자는 현재 열 수 안으로 제한합니다."],
          ["rowSpan", "1", "병합할 행 수입니다."],
          ["alignSelf / justifySelf", "auto", "개별 항목의 세로·가로 정렬입니다."],
        ]}
      />
    </Section>
  );
}
