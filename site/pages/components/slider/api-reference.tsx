import { Section } from "../../../components/Section";
import { focusProps, ReferenceTable } from "../field-api-table";

export function APIReference() {
  return (
    <Section
      id="slider-api"
      numbered={false}
      title="Slider / Slides API"
      description={"Slider는 범위 안의 숫자를 선택하고, Slides는 여러 콘텐츠를 순서대로 탐색합니다."}
    >
      <ReferenceTable
        label="Slider 속성"
        contracts="Slider"
        rows={[
          ["label", "undefined", "입력과 연결할 필드 레이블입니다. 지정하면 다른 필드와 같은 레이블을 입력 위에 표시합니다."],
          ["hideLabel", "false", "label을 화면에서 숨기고 보조 기술에는 입력의 이름으로 전달합니다."],
          ["value", "undefined", "외부에서 제어하는 현재 숫자값입니다."],
          ["defaultValue", "0", "내부 상태를 사용할 때의 초기값입니다."],
          ["min / max / step", "0 / 100 / 1", "선택할 수 있는 최솟값과 최댓값, 값의 증감 간격입니다."],
          ["onValueChange", "undefined", "조작으로 값이 변경되면 숫자를 전달합니다."],
          ["name / disabled", "undefined / false", "폼 제출 이름을 지정하거나 입력을 비활성화합니다."],
          ["readOnly", "false", "키와 포인터로 값을 바꾸지 못하며 onValueChange를 호출하지 않습니다. 포커스와 폼 제출은 유지하고 입력에 aria-readonly를 지정합니다."],
          ["aria-label / aria-labelledby", "undefined", "label 없이 입력에 이름을 붙입니다. label과 함께 지정하면 이 값이 이름이 됩니다."],
          ["size", "md", "sm·md·lg 크기입니다."],
          ["ref", "undefined", "실제 range input을 가리킵니다."],
          ["className", "undefined", "가장 바깥 요소에 추가합니다. label이 있으면 라벨과 입력을 감싼 필드 요소, 없으면 input 자체입니다."],
          ["classNames", "undefined", "label은 라벨, input은 실제 range input에 기본 클래스 뒤로 클래스를 추가합니다. label 유무와 관계없이 같은 요소에 적용합니다."],
        ]}
      />
      <ReferenceTable
        label="Slides 속성"
        contracts="Slides"
        rows={[
          ["slides", "필수", "순서대로 탐색할 콘텐츠 배열입니다."],
          ["index", "undefined", "외부에서 제어하는 현재 슬라이드의 0부터 시작하는 인덱스입니다. 범위를 벗어나면 첫·마지막 슬라이드를 표시합니다."],
          ["defaultIndex", "0", "index를 지정하지 않을 때 처음 표시할 슬라이드의 인덱스입니다."],
          ["onIndexChange", "undefined", "이전·다음 버튼으로 이동을 요청하면 새 인덱스를 전달합니다. index를 제어할 때는 이 값으로 상태를 갱신합니다."],
          ["label", "슬라이드", "슬라이드 영역의 접근 가능한 이름입니다. 생략하면 LocaleProvider의 slides.label 문구를 씁니다. 이전·다음 버튼 문구는 slides.previous·slides.next를 따릅니다."],
          ["height", "undefined", "슬라이드 영역의 높이입니다. CSS height 값을 그대로 씁니다."],
          ["className", "undefined", "루트에 추가할 클래스입니다."],
          ["id", "undefined", "슬라이드 영역 section의 id입니다. data-*도 같은 요소에 전달합니다."],
          ["ref", "undefined", "슬라이드 영역 section을 가리킵니다."],
          ...focusProps,
        ]}
      />
      <ReferenceTable
        label="SlideTitle 속성"
        contracts="SlideTitle"
        rows={[
          ["as", "h3", "슬라이드 제목의 HTML 계층을 지정합니다."],
          ["size", "heading", "caption·body·title·heading 중 글자 크기입니다."],
          ["weight", "semibold", "regular·medium·semibold·bold 중 굵기입니다."],
          ["align", "undefined", "start·center·end 중 가로 정렬입니다."],
          ["ref", "undefined", "제목 요소를 가리킵니다."],
        ]}
      />
    </Section>
  );
}

export function KeyboardReference() {
  return (
    <Section
      id="slider-keyboard"
      numbered={false}
      title="키보드"
      description="Slider는 네이티브 range input의 키보드 동작을 사용합니다. Slides는 이전·다음 버튼으로 이동합니다."
    >
      <ReferenceTable
        label="Slider / Slides 키보드"
        rows={[
          ["← / ↓", "Slider", "값 감소", "step만큼 값을 줄이고 onValueChange에 새 값을 전달합니다."],
          ["→ / ↑", "Slider", "값 증가", "step만큼 값을 늘리고 onValueChange에 새 값을 전달합니다."],
          ["Home / End", "Slider", "최솟값·최댓값", "min이나 max로 이동합니다. 비활성 Slider는 Tab 순서에서 제외합니다."],
          ["Enter / Space", "Slides 이전·다음 버튼", "슬라이드 이동", "이전·다음 슬라이드를 표시하고 onIndexChange에 새 인덱스를 전달합니다. 첫·마지막 슬라이드에서는 해당 버튼을 비활성화하고, 그 버튼으로 도착했다면 포커스를 반대쪽 버튼으로 옮깁니다. 중간 슬라이드에서는 누른 버튼에 포커스가 남고, 그사이 다른 곳으로 옮긴 포커스나 index를 바꾼 부모의 변경은 포커스를 옮기지 않습니다. 현재 위치는 1 / 3 형식으로 읽어 줍니다."],
          ["Tab / Shift+Tab", "Slides 본문", "본문 이동", "height를 지정하면 본문이 포커스할 수 있는 영역이 됩니다. 포커스한 뒤 방향키로 넘친 내용을 스크롤합니다."],
        ]}
      />
    </Section>
  );
}
