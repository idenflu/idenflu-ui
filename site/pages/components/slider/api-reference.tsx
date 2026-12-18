import { Section } from "../../../components/Section";
import { ReferenceTable } from "../field-api-table";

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
          ["value", "undefined", "외부에서 제어하는 현재 숫자값입니다."],
          ["defaultValue", "0", "내부 상태를 사용할 때의 초기값입니다."],
          ["min / max / step", "0 / 100 / 1", "선택할 수 있는 최솟값과 최댓값, 값의 증감 간격입니다."],
          ["onValueChange", "undefined", "조작으로 값이 변경되면 숫자를 전달합니다."],
          ["name / disabled", "undefined / false", "폼 제출 이름을 지정하거나 입력을 비활성화합니다."],
          ["aria-label / aria-labelledby", "undefined", "화면에 보이는 레이블이 직접 연결되지 않은 경우 입력에 이름을 붙입니다."],
          ["size", "md", "sm·md·lg 크기입니다."],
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
          ["label", "슬라이드", "슬라이드 영역의 접근 가능한 이름입니다. 생략하면 LocaleProvider의 slides.label 문구를 씁니다."],
          ["height", "undefined", "슬라이드 영역의 높이입니다. CSS height 값을 그대로 씁니다."],
          ["className", "undefined", "루트에 추가할 클래스입니다."],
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
        ]}
      />
    </Section>
  );
}
