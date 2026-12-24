import { Section } from "../../../components/Section";
import { ReferenceTable } from "../field-api-table";

export function APIReference() {
  return (
    <Section
      id="description-list-api"
      numbered={false}
      title="DescriptionList API"
      description="DescriptionList는 dl, DescriptionListItem은 dt와 dd를 감싼 div를 렌더링하며 각 요소의 기본 속성을 받습니다. 키보드로 조작하는 요소는 추가하지 않습니다."
    >
      <ReferenceTable
        label="DescriptionList 속성"
        contracts="DescriptionList"
        rows={[
          ["labelPosition", "top", "이름을 값 위(top) 또는 왼쪽(left)에 둡니다. left에서 값의 너비가 160px보다 좁아지면 이름을 값 위로 올립니다."],
          ["columns", "1", "한 줄에 놓는 항목 수의 최댓값입니다. 화면이 아니라 목록의 너비를 기준으로, 값의 너비가 160px보다 좁아지면 수를 줄입니다. 항목이 적어도 남은 열을 채우려고 넓히지 않습니다."],
          ["emptyValue", "undefined", "값이 비어 있는 항목에 표시할 내용입니다. 생략하면 —를 표시하고, 보조 기술에는 LocaleProvider의 descriptionList.noValue(기본 ‘값 없음’)로 알립니다."],
          ["aria-label / aria-labelledby", "undefined", "목록의 이름입니다. 바로 위에 제목이 있으면 aria-labelledby로 연결합니다."],
          ["children", "undefined", "DescriptionListItem을 배치합니다. 조건에 맞지 않는 항목은 {조건 && <DescriptionListItem … />}으로 뺍니다."],
          ["ref", "undefined", "루트 dl을 가리킵니다."],
        ]}
      />
      <ReferenceTable
        label="DescriptionListItem 속성"
        contracts="DescriptionListItem"
        rows={[
          ["label", "필수", "항목의 이름입니다."],
          ["children", "undefined", "항목의 값입니다. null, undefined, true·false와 공백뿐인 문자열은 빈 값으로 보고 emptyValue를 표시합니다. 0은 그대로 표시합니다. 컴포넌트를 전달하면 아무것도 그리지 않아도 값으로 봅니다."],
          ["fullWidth", "false", "주소나 메모처럼 긴 값이 한 줄 전체를 차지합니다."],
          ["emptyValue", "undefined", "이 항목의 값이 비어 있을 때 표시할 내용입니다. DescriptionList의 emptyValue보다 우선합니다."],
          ["className", "undefined", "이름과 값을 감싼 div에 클래스를 추가합니다."],
          ["classNames", "undefined", "내부 요소에 기본 클래스 뒤로 클래스를 추가합니다. label은 이름(dt), value는 값(dd)입니다."],
          ["ref", "undefined", "이름과 값을 감싼 div를 가리킵니다."],
        ]}
      />
      <ReferenceTable
        label="DescriptionList 스타일"
        rows={[
          ["--ids-field-label-width", "CSS 변수", "120px", "labelPosition=\"left\"에서 이름 열의 너비입니다. 필드 라벨과 같은 변수이므로 상위 요소에 지정하면 폼과 상세 정보에 함께 적용됩니다."],
        ]}
      />
    </Section>
  );
}
