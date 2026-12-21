import { Section } from "../../../components/Section";
import { ReferenceTable } from "../field-api-table";

export function APIReference() {
  return (
    <>
      <Section
        id="grid-api"
        numbered={false}
        title="Grid API"
        description={"배치 속성은 단일 값 또는 { base, sm, md, lg, xl } 객체를 받습니다. sm 600px·md 900px·lg 1200px·xl 1440px부터 적용하며 생략한 구간은 앞 구간의 값을 이어받습니다. base도 생략하면 속성의 기본값을 사용합니다. 이 구간은 모두 화면 너비 기준이며, Grid 자신의 너비로 열 수를 정할 때만 containerColumns를 사용합니다. 화면이나 Grid 크기에 따라 DOM을 교체하지 않으므로 입력값과 포커스를 유지합니다."}
      >
        <ReferenceTable
          label="Grid 속성"
          contracts="Grid"
          rows={[
            ["columns", "1", "양의 정수로 열 수를 지정합니다. 각 열은 가용 너비를 균등하게 나눕니다. 구간별 값은 화면 너비를 기준으로 적용합니다. containerColumns를 함께 지정하면 containerColumns가 우선하고 columns는 적용하지 않습니다."],
            ["containerColumns", "undefined", "Grid 자신의 너비에 따라 열 수를 정합니다. { base: 1, '26rem': 2, '40rem': 3 }처럼 base는 필수이고, 나머지 키는 px 또는 rem 단위의 최소 너비입니다. 안쪽 여백과 테두리를 뺀 콘텐츠 너비 이하인 키 중 가장 큰 값을 적용합니다. 같은 너비를 가리키는 키가 여럿이면 더 큰 열 수를 사용합니다. 첫 구간 전에는 base를 적용합니다. rem은 문서 루트 글꼴 크기를 따릅니다. columns와 함께 지정하면 이 값이 우선합니다. 서버 렌더링 결과는 base 열 수입니다. gap·정렬과 GridItem의 구간별 값은 계속 화면 너비를 따릅니다."],
            ["gap / rowGap / columnGap", "gap var(--space-06)", "Box와 같이 숫자는 px, 문자열은 CSS 길이입니다. 기본값은 기본 여백에서 24px이며 여백 배율을 따릅니다. 숫자 간격은 고정되므로 여백 배율을 따르려면 var(--space-06) 같은 토큰 문자열을 지정합니다. rowGap·columnGap은 지정한 구간부터 값을 이어받고, 지정하기 전 구간은 gap을 따릅니다."],
            ["alignItems / justifyItems", "stretch", "항목의 세로·가로 정렬입니다."],
            ["ref", "undefined", "Grid 루트 div를 가리킵니다."],
          ]}
        />
        <ReferenceTable
          label="GridItem 속성"
          contracts="GridItem"
          rows={[
            ["colSpan", "1", "병합할 열 수입니다. full은 현재 Grid의 전체 열을 사용합니다. 숫자는 현재 열 수 안으로 제한하며, containerColumns로 정한 열 수에도 같게 적용합니다. 예를 들어 colSpan={2}는 1열에서 한 칸, 2열 이상에서 두 칸을 차지합니다. GridItem은 Grid의 직접 자식으로 배치합니다."],
            ["rowSpan", "1", "병합할 행 수입니다."],
            ["alignSelf / justifySelf", "auto", "개별 항목의 세로·가로 정렬입니다."],
          ]}
        />
      </Section>
      <Section
        id="grid-styles"
        numbered={false}
        title="스타일"
        description={"Grid와 GridItem은 Box 스타일 속성을 인라인 스타일로 적용합니다. 같은 CSS 속성을 style에도 지정하면 style이 우선합니다."}
      >
        <ReferenceTable
          label="Grid 스타일"
          rows={[
            [".idsGrid-root / .idsGridItem-root", "CSS 선택자", "컴포넌트 루트", "Grid와 GridItem의 루트 요소입니다."],
            ["padding / width / backgroundColor / pt / mt 등", "Box 스타일 속성", "undefined", "Box와 같은 기준으로 인라인 스타일을 적용합니다. GridItem의 gap·rowGap·columnGap은 반응형이 아닌 Box 스타일 속성입니다."],
            ["style", "지원 속성", "undefined", "기본 배치와 Box 스타일 속성보다 우선하므로 필요한 CSS Grid 설정을 직접 확장할 수 있습니다."],
          ]}
        />
      </Section>
    </>
  );
}
