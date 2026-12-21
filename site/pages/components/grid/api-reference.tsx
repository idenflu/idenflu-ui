import { Section } from "../../../components/Section";
import { ReferenceTable } from "../field-api-table";

export function APIReference() {
  return (
    <>
      <Section
        id="grid-api"
        numbered={false}
        title="Grid API"
        description="컨테이너의 콘텐츠 너비를 기준으로 xs는 처음부터, sm은 26rem, md는 40rem, lg는 60rem, xl은 80rem부터 적용합니다. 루트 글꼴이 16px이면 각각 0, 416, 640, 960, 1280px입니다. 열 수, 병합, 간격과 정렬은 단일 값 또는 반응형 객체를 받습니다. 생략한 구간은 앞의 값을 이어받습니다. 서버에서는 xs로 시작합니다."
      >
        <ReferenceTable
          label="Grid 속성"
          contracts="Grid"
          rows={[
            ["container", "false", "true이면 자식을 배치할 CSS Grid 영역을 만듭니다. 중첩할 때는 바깥 Grid의 항목과 안쪽 컨테이너로 함께 동작합니다."],
            ["columns", "12", "컨테이너의 전체 열 수입니다. 양의 정수로 지정하며 일반 자식은 한 칸씩 자동 배치합니다. 예를 들어 { xs: 1, sm: 2, md: 3 }은 1~3열로 바뀝니다."],
            ["size", "1", "부모 Grid의 너비에 따라 항목이 차지할 열 수입니다. 숫자는 부모의 열 수로 제한합니다. full은 항상 한 행 전체를 차지합니다."],
            ["rowSpan", "1", "부모 Grid에서 항목이 차지할 행 수입니다. 배치할 항목은 Grid 컨테이너의 직접 자식으로 둡니다."],
            ["gap / rowGap / columnGap", "gap space-06", "숫자는 고정 px입니다. space-01부터 space-20까지의 토큰 이름은 CSS 변수로 변환하며 1rem이나 var(--space-03) 같은 CSS 값도 받습니다. 각 축에 지정한 값은 그 구간부터 gap보다 우선합니다."],
            ["alignItems / justifyItems", "stretch", "컨테이너 안의 항목을 세로·가로로 정렬합니다."],
            ["alignSelf / justifySelf", "auto", "부모 Grid에서 이 항목만 세로·가로로 정렬합니다."],
            ["ref", "undefined", "Grid 루트 div를 가리킵니다."],
          ]}
        />
      </Section>
      <Section
        id="grid-styles"
        numbered={false}
        title="스타일"
        description={"Grid는 Box 스타일 속성을 인라인 스타일로 적용합니다. 같은 CSS 속성을 style에도 지정하면 style이 우선합니다."}
      >
        <ReferenceTable
          label="Grid 스타일"
          rows={[
            ["--grid-breakpoint-sm", "CSS 길이", "26rem", "두 번째 구간의 시작 너비입니다. 분기점은 앱 전체나 상위 영역에서 양의 px 또는 rem 값으로 지정합니다."],
            ["--grid-breakpoint-md", "CSS 길이", "40rem", "md 구간의 시작 너비입니다."],
            ["--grid-breakpoint-lg", "CSS 길이", "60rem", "lg 구간의 시작 너비입니다."],
            ["--grid-breakpoint-xl", "CSS 길이", "80rem", "xl 구간의 시작 너비입니다. 네 값은 작은 순서대로 지정합니다."],
            [".idsGrid-root / .idsGrid-container", "CSS 선택자", "컴포넌트 루트", "모든 Grid에는 루트 클래스가 붙고 컨테이너에만 idsGrid-container가 추가됩니다."],
            ["padding / width / backgroundColor / pt / mt 등", "Box 스타일 속성", "undefined", "Box와 같은 기준으로 인라인 스타일을 적용합니다. GridItem의 gap·rowGap·columnGap은 반응형이 아닌 Box 스타일 속성입니다."],
            ["style", "지원 속성", "undefined", "기본 배치와 Box 스타일 속성보다 우선하므로 필요한 CSS Grid 설정을 직접 확장할 수 있습니다."],
          ]}
        />
        <p className="site-caption"><a href="#/customization?section=customization-grid-title">Customization에서 영역별 분기점 예제 보기</a></p>
      </Section>
    </>
  );
}
