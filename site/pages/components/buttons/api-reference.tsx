import { Section } from "../../../components/Section";
import { publicAPINote, type APIPropertyRow } from "../../../public-api";
import { ReferenceTable, type Row } from "../field-api-table";

const buttonProps: readonly APIPropertyRow[] = [
  [
    "variant",
    "'default'",
    "강조 강도를 정합니다. default는 채운 버튼, outline은 테두리 버튼, ghost는 테두리 없는 버튼입니다. outline과 ghost는 호버와 눌림에서 color 계열의 옅은 배경을 표시하며 ghost가 더 은은합니다.",
  ],
  [
    "color",
    "'primary'",
    "색상 계열을 정합니다. primary는 기본 동작, secondary는 보조 동작, danger는 삭제 등 위험한 동작에 사용합니다.",
  ],
  [
    "size",
    "상위 컨트롤 크기 또는 'md'",
    "높이와 좌우 여백을 조정합니다. 값을 생략하면 상위 컨트롤의 크기를 따릅니다.",
  ],
  [
    "fullWidth",
    "false",
    "텍스트 버튼이 컨테이너 너비를 채웁니다. 기본 너비는 내용과 좌우 여백에 맞춥니다.",
  ],
  [
    "iconOnly",
    "false",
    "아이콘을 정사각형 버튼에 표시합니다. aria-label 또는 aria-labelledby로 동작의 이름을 지정합니다.",
  ],
  [
    "loading",
    "false",
    "스피너를 표시하고 버튼을 비활성화하며 aria-busy를 true로 설정합니다. 기존 레이블은 너비를 유지합니다.",
  ],
  [
    "children",
    "undefined",
    "버튼에 표시할 텍스트나 아이콘입니다. 동작을 드러내는 이름을 사용합니다.",
  ],
  ["type", "'button'", "폼 제출에는 submit, 폼 초기화에는 reset을 지정합니다."],
  [
    "disabled",
    "false",
    "버튼을 비활성화해 클릭과 키보드 포커스를 막습니다. color와 관계없이 variant의 형태만 유지하며 전체 opacity를 낮추지 않고 크기와 호버·눌림 색도 바꾸지 않습니다. IconButton에도 같은 규칙을 적용합니다.",
  ],
  [
    "aria-label",
    "undefined",
    "화면에 보이는 텍스트 레이블이 없을 때 버튼의 접근 가능한 이름을 지정합니다.",
  ],
  [
    "onClick",
    "undefined",
    "버튼이 활성화될 때 호출되는 네이티브 클릭 이벤트 핸들러입니다.",
  ],
  [
    "ref",
    "undefined",
    "실제 HTMLButtonElement를 가리킵니다. 필요한 경우 ref.current?.focus()로 포커스를 이동할 수 있습니다.",
  ],
];

// Public tokens are read with color-specific fallbacks; the package never declares them.
const buttonTokens: readonly Row[] = [
  [
    "--button-bg / --button-bg-hover / --button-bg-pressed",
    "CSS 변수",
    "color별 채움색",
    "default의 기본·호버·눌림 배경입니다. primary는 --primary·--primary-hover·--primary-pressed를 기본값으로 사용하며 다크 테마의 두 상태 토큰은 채움색을 밝게 섞은 값입니다. 세 상태를 함께 지정하세요. 비활성 default는 --surface-disabled 배경을, outline·ghost는 투명한 배경을 유지합니다.",
  ],
  [
    "--button-text",
    "CSS 변수",
    "--text-on-color · color별 글자색",
    "모든 variant의 레이블 색입니다. default는 --text-on-color(secondary는 --text), outline·ghost는 color의 글자색이 기본값입니다. 채움 버튼 안의 inverse Spinner도 이 색을 따릅니다. 비활성은 모든 variant에서 --text-disabled를 유지합니다.",
  ],
  [
    "--button-text-pressed",
    "CSS 변수",
    "--button-text",
    "눌린 레이블 색입니다. 생략하면 --button-text를, 둘 다 없으면 color의 눌림 글자색을 사용합니다.",
  ],
  [
    "--button-border",
    "CSS 변수",
    "--border-accent / --control-border / --border-danger",
    "outline의 테두리입니다. 비활성은 --border-disabled를 유지합니다.",
  ],
  [
    "--button-tint-hover / --button-tint-pressed",
    "CSS 변수",
    "color별 옅은 배경",
    "outline의 호버·눌림 배경입니다. ghost는 같은 값을 72% 농도로 표시합니다.",
  ],
  [
    "--control-radius / --focus",
    "공통 CSS 변수",
    "0 / 테마별 Blue",
    "TextField·Select와 같은 모서리 반경과 키보드 포커스 링 색입니다. 포커스 링 안쪽에는 --canvas 선을 표시합니다.",
  ],
  [
    "--surface-disabled / --text-disabled / --border-disabled",
    "공통 CSS 변수",
    "테마별 Neutral",
    "비활성 버튼의 배경·글자·테두리 색입니다. 비활성 색을 바꾸려면 버튼이나 상위 영역에서 재정의합니다. 라이트·다크 테마를 따르며 강제 색상 모드에서는 브라우저의 시스템 색을 따릅니다.",
  ],
  [
    "적용 위치",
    "상속 범위",
    "—",
    "className으로 버튼 하나에, 상위 요소에 지정하면 그 영역의 Button·IconButton에 적용합니다. ButtonGroup 안의 버튼은 그룹 배경을 사용하며 --button-text만 따릅니다.",
  ],
];

export const ButtonAPIReference = () => {
  return (
    <Section
      id="button-api"
      title="Button API"
      description="Button은 네이티브 button을 렌더링하며 HTML 버튼 속성과 ref를 전달합니다."
    >
      <p className="site-caption">{publicAPINote}</p>
      <ReferenceTable
        label="Button 속성"
        contracts="Button"
        rows={buttonProps}
      />
      <ReferenceTable label="Button 스타일 토큰" rows={buttonTokens} />
    </Section>
  );
};
