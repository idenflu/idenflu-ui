import { ClassNamesTable } from "../style-target-tables";
import { Section } from "../../../components/Section";
import { ReferenceTable } from "../field-api-table";

export function APIReference() {
  return (
    <Section id="timeline-api" numbered={false} title="Timeline API" description="Timeline은 전달받은 기록을 순서대로 표시합니다.">
      <ReferenceTable
        label="Timeline 속성"
        contracts="Timeline"
        rows={[
          ["items", "필수", "표시할 순서대로 정렬한 기록입니다."],
          ["className", "undefined", "목록 전체에 적용할 클래스입니다. ol의 속성도 함께 전달할 수 있습니다."],
          ["classNames", "undefined", "기록의 각 부분에 클래스를 추가합니다."],
          ["ref", "undefined", "목록 ol을 가리킵니다."],
        ]}
      />
      <ReferenceTable
        label="TimelineItem 항목"
        contracts="TimelineItem"
        rows={[
          ["id", "필수", "기록을 구분하는 안정적인 식별자입니다."],
          ["title", "필수", "기록의 제목입니다."],
          ["time", "필수", "화면에 표시할 발생 시각입니다."],
          ["dateTime", "undefined", "지정하면 time 요소의 dateTime에 넣습니다."],
          ["actor", "undefined", "작업한 사람이나 시스템입니다."],
          ["description", "undefined", "본문입니다. 줄바꿈 문자는 줄을 나눕니다."],
          ["status", "undefined", "결과를 글로 적는 상태 표시입니다."],
          ["color", "'neutral'", "상태 표시와 표시점의 색입니다. neutral, primary, info, success, warning, danger를 사용합니다."],
          ["icon", "undefined", "표시점 안의 장식 아이콘입니다."],
          ["action", "undefined", "상세 보기 같은 Link나 Button입니다."],
        ]}
      />
      <ClassNamesTable
        label="Timeline classNames"
        rows={[
          ["item", "기록 한 건을 나타내는 목록 항목입니다.", "기록마다 1개"],
          ["title", "제목입니다.", "기록마다 1개"],
          ["time", "발생 시각입니다.", "시각을 표시할 때 1개"],
          ["actor", "작업한 사람이나 시스템입니다.", "작업자를 표시할 때 1개"],
          ["description", "본문입니다.", "본문을 표시할 때 1개"],
          ["action", "링크나 버튼을 감싼 요소입니다.", "작업을 표시할 때 1개"],
        ]}
      />
    </Section>
  );
}
