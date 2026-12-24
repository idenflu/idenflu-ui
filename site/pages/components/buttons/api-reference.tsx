import { CodeBlock } from "@idenflu/idf-ui-react";
import { Section } from "../../../components/Section";
import {
  sourceDocumentedAPINote,
  type APIPropertyRow,
  type SourceDocumentedRow,
} from "../../../public-api";
import { ReferenceTable, type Row } from "../field-api-table";

// [name] rows read the default and description from the prop's TSDoc in
// packages/react/src/components/button/Button.tsx. Props inherited from the
// native button keep their text here.
const buttonProps: readonly (APIPropertyRow | SourceDocumentedRow)[] = [
  ["variant"],
  ["color"],
  ["size"],
  ["fullWidth"],
  ["iconOnly"],
  ["loading"],
  [
    "children",
    "undefined",
    "버튼에 표시할 텍스트나 아이콘입니다. 동작을 드러내는 이름을 사용합니다.",
  ],
  ["type"],
  [
    "disabled",
    "false",
    "버튼을 비활성화해 클릭과 키보드 포커스를 막습니다. color와 관계없이 variant의 형태만 유지하며 전체 opacity를 낮추지 않고 크기와 호버·눌림 색도 바꾸지 않습니다. IconButton에도 같은 규칙을 적용합니다.",
  ],
  [
    "aria-pressed",
    "undefined",
    "켜고 끄는 버튼의 상태입니다. true이면 variant와 color에 관계없이 선택 배경과 강조 테두리로 표시합니다. 일반 버튼에서는 생략합니다.",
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

const buttonLinkProps: readonly APIPropertyRow[] = [
  ["children", "undefined", "링크에 표시할 텍스트나 아이콘입니다. 이동할 곳이 드러나는 이름을 사용합니다."],
  ["href", "undefined", "이동할 주소입니다. href와 render 중 하나는 반드시 지정합니다. render를 쓸 때는 라우터 링크에 주소를 지정합니다."],
  ["render", "undefined", "앱의 라우터가 제공하는 링크 요소입니다. href를 생략하면 필수입니다. 이 요소는 전달받은 className, 이벤트와 ref를 실제 a 요소에 연결해야 합니다. React Router와 Next.js의 Link를 그대로 사용할 수 있습니다."],
  ["variant / color / size / fullWidth / iconOnly", "Button과 같음", "모양과 크기는 Button과 같은 값으로 지정합니다. ButtonGroup 안에서도 버튼과 같은 모양으로 표시합니다."],
  ["target", "undefined", "_blank를 지정하면 새 탭에서 엽니다. 화면의 이름이나 aria-label로 새 탭에서 열린다는 것을 알립니다."],
  ["aria-label", "undefined", "아이콘만 표시할 때 링크의 접근 가능한 이름을 지정합니다."],
  ["onClick", "undefined", "링크를 누를 때 호출합니다. event.preventDefault()를 호출하면 이동하지 않습니다."],
  ["ref", "undefined", "실제 HTMLAnchorElement를 가리킵니다."],
];

// Public tokens are read with color-specific fallbacks; the package never declares them.
const buttonTokens: readonly Row[] = [
  [
    "--button-bg",
    "CSS 변수",
    "primary --primary · secondary --secondary · danger --danger",
    "default의 기본 배경입니다. 이 값만 바꾸면 호버·눌림은 color의 기본값을 유지하므로 세 배경을 함께 지정하세요. 비활성 default는 --surface-disabled를, soft는 이보다 옅은 배경을, outline·ghost는 투명한 배경을 사용합니다.",
  ],
  [
    "--button-bg-hover",
    "CSS 변수",
    "primary --primary-hover · secondary --secondary-hover · danger --danger-hover",
    "default의 호버 배경입니다. 다크 테마의 primary는 채움색을 밝게 섞은 값입니다.",
  ],
  [
    "--button-bg-pressed",
    "CSS 변수",
    "primary --primary-pressed · secondary --secondary-pressed · danger --danger-pressed",
    "default의 눌림 배경입니다. aria-pressed로 켠 default도 이 값을, 없으면 --button-bg를 사용합니다. 둘 다 지정하지 않으면 outline과 같은 켠 배경을 표시합니다.",
  ],
  [
    "--button-text",
    "CSS 변수",
    "default --text-on-color · primary --primary · secondary --text · danger --danger",
    "모든 variant의 레이블 색입니다. default는 --text-on-color(secondary는 --text), outline·ghost는 color의 글자색, soft는 color를 --text 쪽으로 섞은 색(secondary는 --text)이 기본값입니다. aria-pressed로 켠 버튼은 --text-accent를 사용합니다. 채움 버튼 안의 inverse Spinner도 이 색을 따릅니다. 비활성은 모든 variant에서 --text-disabled를 유지합니다.",
  ],
  [
    "--button-text-pressed",
    "CSS 변수",
    "--button-text, 없으면 primary --primary-pressed · secondary --text · danger --danger-pressed",
    "눌린 레이블 색입니다. aria-pressed로 켠 버튼도 이 색을 따르며 기본값은 --text-accent입니다.",
  ],
  [
    "--button-border",
    "CSS 변수",
    "primary --border-accent · secondary 라이트 #939393(회색 배경 위 #888888), 다크 #797979 · danger --border-danger",
    "outline과 aria-pressed로 켠 버튼의 테두리입니다. secondary는 같은 배경에 놓인 입력창의 기본 테두리와 같은 색이지만 --field-border를 따라가지는 않습니다. 켠 버튼은 color와 관계없이 --border-accent가 기본값입니다. 비활성은 --border-disabled를 유지합니다.",
  ],
  [
    "--button-tint-hover",
    "CSS 변수",
    "primary --primary-lightest · secondary --control-bg-hover(soft는 --secondary-hover) · danger --danger-lightest",
    "outline과 soft의 호버 배경입니다. ghost는 같은 값을 72% 농도로 표시합니다. soft는 이 값에 --surface-raised를 섞어 기본 배경을 만들고, 생략하면 primary와 danger의 배경을 --primary·--danger에서 계산합니다. secondary soft의 기본 배경은 --secondary입니다.",
  ],
  [
    "--button-tint-pressed",
    "CSS 변수",
    "primary --primary-lighter · secondary --control-bg-pressed(soft는 --secondary-pressed) · danger --danger-lighter",
    "outline과 soft의 눌림 배경입니다. ghost는 같은 값을 72% 농도로 표시합니다. aria-pressed로 켠 버튼도 이 배경을 사용하며 기본값은 --surface-selected, 호버에서는 --surface-selected-hover입니다.",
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
    "className으로 버튼 하나에, 상위 요소에 지정하면 그 영역의 Button·ButtonLink·IconButton에 적용합니다. 앱의 a:hover·a:visited 색은 ButtonLink에 적용되지 않으므로 글자색은 --button-text로 바꿉니다. ButtonGroup 안의 버튼은 그룹 배경을 사용하며 --button-text만 따릅니다.",
  ],
];

export const ButtonAPIReference = () => {
  return (
    <Section
      id="button-api"
      title="Button API"
      description="Button은 네이티브 button을, ButtonLink는 a를 렌더링하며 각 요소의 HTML 속성과 ref를 전달합니다."
    >
      <p className="site-caption">{sourceDocumentedAPINote}</p>
      <ReferenceTable
        label="Button 속성"
        contracts="Button"
        rows={buttonProps}
      />
      <ReferenceTable
        label="ButtonLink 속성"
        contracts="ButtonLink"
        rows={buttonLinkProps}
      />
    </Section>
  );
};

const quietBorderCss = `/* <Button color="secondary" variant="outline" className="quietButton"> */
.quietButton {
  --button-border: var(--control-border);
}`;

export const ButtonStyleReference = () => {
  return (
    <Section
      id="button-styles"
      numbered={false}
      title="스타일"
      description="공개 CSS 변수로 배경·글자·테두리 색을 바꿉니다. 변수를 지정한 요소와 그 안의 버튼에만 적용됩니다."
    >
      <ReferenceTable label="Button 스타일 토큰" rows={buttonTokens} />
      <p className="site-caption">
        상위 영역에 지정한 값은 그 안의 모든 color와 IconButton에 적용됩니다. 버튼 하나만 바꿀 때는 className에 지정하세요. secondary 외곽선을 입력창보다 옅게 표시하려면 다음과 같이 지정합니다.
      </p>
      <CodeBlock code={quietBorderCss} language="css" copy aria-label="옅은 외곽선 CSS 코드" />
      <p className="site-caption">
        적용 순서와 실행 예제는 <a href="#/customization?section=customization-component-title">Customization</a>에서 확인합니다.
      </p>
    </Section>
  );
};
