import { CodeBlock } from "@idenflu/idf-ui-react";
import { Section } from "../../../components/Section";
import { ReferenceTable } from "../field-api-table";

export function APIReference() {
  return (
    <Section
      id="chips-api"
      numbered={false}
      title="Chip API"
      description={"동작 속성이 없는 Chip은 상태·분류를 표시하는 span입니다. onClick, onClickCapture, aria-pressed, type 중 하나를 지정하면 button이 되고, onClose나 closable을 지정하면 내용과 삭제 버튼을 분리합니다. className은 바깥 요소에 추가되며, 버튼의 기본 타입은 button입니다."}
    >
      <ReferenceTable
        label="Chip 속성"
        contracts="Chip"
        rows={[
          ["children", "undefined", "칩의 레이블을 표시합니다. 문구와 함께 장식 아이콘을 넣을 수 있습니다."],
          ["onClick / onClickCapture / aria-pressed", "undefined", "하나라도 지정하면 칩을 button으로 렌더링합니다. 선택형 칩의 선택 여부는 호출부에서 aria-pressed로 전달합니다. type까지 모두 생략하면 포커스를 받지 않는 읽기 전용 span입니다."],
          ["type", "button(버튼일 때)", "button·submit·reset을 명시하면 onClick이 없어도 button으로 렌더링합니다. form·name·value 같은 버튼 전용 속성도 같습니다."],
          ["variant", "읽기 전용 soft · 선택·삭제형 기본 테두리", "outline은 배경이 투명합니다. tintedOutline은 선택·삭제형의 기본 외형과 같은 배경·테두리·글자색을 쓰므로 표시형에도 같은 모양을 줍니다(neutral은 투명 배경). soft는 테두리 없이 연한 배경을, fill은 진한 배경에 반전 글자색을 씁니다. 외형을 바꿔도 요소와 동작은 유지되며 선택한 칩은 모든 외형에서 구분됩니다."],
          ["closable", "false", "레이블 옆에 삭제 버튼을 표시합니다. 생략해도 onClose를 지정하면 삭제형이 되고, closable={false}를 명시하면 onClose가 있어도 삭제 버튼을 표시하지 않습니다. 삭제형은 선택 속성보다 우선합니다. 본문은 라벨로 표시하고 X 버튼만 포커스와 클릭을 받으며, onClick, onClickCapture, aria-pressed, type은 본문 버튼에서만 사용합니다."],
          ["closeLabel", "aria-label → 레이블 + 제거 → 제거", "삭제 버튼의 접근 가능한 이름을 지정합니다. '홍길동 제거'처럼 항목과 동작을 함께 설명합니다."],
          ["onClose", "undefined", "삭제 버튼을 누르면 클릭 이벤트와 함께 호출합니다. closable을 생략하고 지정하면 삭제형 칩이 되며, 호출부에서 항목을 제거합니다."],
          ["disabled", "false", "본문 버튼이나 삭제 버튼을 비활성화합니다. 읽기 전용 칩은 흐리게 표시하고 aria-disabled를 설정합니다."],
          ["ref", "undefined", "읽기 전용 칩의 span, 선택형 칩의 button 또는 삭제형 칩의 삭제 버튼을 가리킵니다."],
          ["size", "읽기 전용은 상위 컨트롤 크기, 그 밖에는 md", "sm·md·lg 크기입니다. 기본 높이는 20·24·28px입니다. size를 생략한 읽기 전용 칩은 Button 같은 컨트롤 안에서 그 크기를 따르고, 그 밖에서는 md를 사용합니다. 긴 라벨이 줄바꿈되면 높이가 늘어납니다."],
          ["color", "neutral", "neutral, info, primary, secondary, success, warning, danger 중 색입니다. 진행 중·검토 중·안내는 Blue 상태색을 유지하는 info를, 브랜드 강조는 브랜드 단계를 따르는 primary를 사용합니다. 선택된 칩(aria-pressed=true)은 neutral에서 --ids-primary-lightest 배경과 --ids-primary 테두리·글자를, 그 밖의 색에서는 해당 색 배경과 --ids-text-on-color 글자를 사용합니다."],
          ["shape", "rounded", "rounded는 --ids-control-radius를 따르고, pill은 양끝을 둥글게 합니다."],
        ]}
      />
    </Section>
  );
}

export function KeyboardReference() {
  return (
    <Section
      id="chips-keyboard"
      numbered={false}
      title="키보드"
      description="선택형 Chip은 네이티브 button의 키 동작을 사용합니다. 읽기 전용 칩은 포커스를 받지 않고, 삭제형 칩은 본문이 아닌 X 버튼만 포커스를 받습니다. variant를 바꿔도 포커스 순서는 같습니다."
    >
      <ReferenceTable
        label="Chip 키보드"
        rows={[
          ["Tab / Shift+Tab", "칩 · X 버튼", "이동", "다음·이전 선택형 칩이나 X 버튼으로 이동합니다. 읽기 전용 칩, 비활성 칩과 비활성 X 버튼은 건너뜁니다."],
          ["Enter / Space", "선택형 칩 · X 버튼", "실행 · 제거", "선택형 칩은 onClick을, X 버튼은 onClose를 호출합니다. 선택형 칩의 aria-pressed와 칩을 지운 뒤 이동할 포커스는 호출부에서 지정합니다."],
        ]}
      />
    </Section>
  );
}

const areaCss = `/* 상태 칩 영역: 이 안의 칩 배경이 바뀝니다. */
.statusSummary {
  --ids-chip-background: var(--ids-surface-raised);
}

/* 필터 칩 영역 */
.filterChips {
  --ids-chip-border: var(--ids-border-strong);
  --ids-chip-border-hover: var(--ids-text-secondary);
}`;

export function StyleReference() {
  return (
    <Section
      id="chips-styles"
      numbered={false}
      title="스타일"
      description="칩의 className에 지정하면 그 칩에, 상위 요소에 지정하면 영역 안의 모든 color에 적용됩니다."
    >
      <ReferenceTable
        label="Chip 스타일"
        rows={[
          ["--ids-chip-background", "CSS 변수", "neutral transparent · info --ids-info-lightest · primary --ids-primary-lightest · secondary --ids-secondary · success --ids-success-lightest · warning --ids-warning-lightest · danger --ids-danger-lightest", "읽기 전용 칩과 선택하지 않은 칩의 배경입니다. --ids-info-tint, --ids-primary-tint, --ids-danger-tint로 해당 색의 연한 배경을 바꿉니다. soft는 같은 색을 쓰되 neutral만 --ids-surface-hover입니다. outline은 투명하고 tintedOutline은 이 기본값을 그대로 씁니다. fill은 --ids-chip-pressed-background의 기본값과 같은 진한 색이며 neutral만 --ids-surface-inverse입니다."],
          ["--ids-chip-text", "CSS 변수", "fill --ids-text-on-color · neutral --ids-text · info --ids-info · primary --ids-primary · secondary --ids-text · 라이트 --ids-success-dark · --ids-warning-dark · --ids-danger-dark · 다크 --ids-success · --ids-warning · --ids-danger · 아이콘 --ids-success-graphic · --ids-warning-graphic · --ids-danger-graphic", "읽기 전용 칩과 선택하지 않은 칩의 글자색입니다. 연한 배경에서 완료·주의·오류 아이콘은 표시색을 쓰고 --ids-chip-text를 지정하면 글자색을 따릅니다. 연한 배경 위에는 --ids-info-tint-text, --ids-primary-tint-text, --ids-danger-tint-text를 지정할 수 있습니다. fill과 선택 상태는 --ids-primary-fill-text, --ids-info-fill-text, --ids-success-fill-text, --ids-warning-fill-text, --ids-danger-fill-text로 조정합니다."],
          ["--ids-chip-border", "CSS 변수", "soft·fill transparent · neutral --ids-border · info --ids-info-lighter · primary --ids-primary-lighter · secondary --ids-border-strong · success --ids-success-lighter · warning --ids-warning-lighter · danger --ids-danger-lighter", "읽기 전용 칩과 선택하지 않은 칩의 1px 테두리입니다. tintedOutline은 이 기본값을 그대로 쓰고, outline은 info·primary·success·warning·danger에서 -lighter 대신 한 단계 진한 -light를 사용합니다."],
          ["--ids-chip-border-hover", "CSS 변수", "neutral --ids-border-hover · info --ids-info · primary --ids-primary · secondary --ids-secondary-darkest · success --ids-success · warning --ids-warning · danger --ids-danger", "버튼으로 동작하는 칩의 호버 테두리입니다. fill은 글자색과 같습니다."],
          ["--ids-chip-pressed-background", "CSS 변수", "neutral --ids-primary-lightest · info --ids-info · primary --ids-primary · secondary --ids-secondary-darkest · success --ids-success · warning --ids-warning · danger --ids-danger", "선택한 칩(aria-pressed=\"true\")의 배경과 테두리입니다. 선택한 neutral 칩은 --ids-primary 테두리와 글자를 유지합니다."],
          ["--ids-chip-padding-inline", "CSS 변수", "--ids-space-02", "md의 좌우 여백입니다. sm은 2px 작고 lg는 2px 큽니다."],
          ["--ids-chip-font-size", "CSS 변수", "--ids-font-size-body보다 1px 작게", "md와 lg의 글자 크기입니다. sm은 1px 더 작습니다."],
        ]}
      />
      <p className="site-caption">비활성 칩은 변수와 관계없이 --ids-surface-disabled·--ids-border-disabled·--ids-text-disabled로 표시합니다.</p>
      <CodeBlock code={areaCss} language="css" copy aria-label="칩 영역 CSS 코드" />
    </Section>
  );
}
