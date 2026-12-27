import { Section } from "../../../components/Section";
import { ReferenceTable } from "../field-api-table";

export function APIReference() {
  return (
    <Section id="splitter-api" numbered={false} title="Splitter API"
      description="두 패널의 너비를 사용자가 바꿀 때 사용합니다. 고정 구분선은 Divider를 사용합니다. 비율은 손잡이를 제외한 두 패널의 너비 합을 기준으로 계산합니다.">
      <ReferenceTable label="Splitter 속성" contracts="Splitter" rows={[
        ["label", "필수", "손잡이의 접근 가능한 이름입니다. 조절할 영역을 알 수 있는 이름을 지정합니다."],
        ["start", "필수", "너비 조절의 기준이 되는 첫 패널입니다. 왼쪽에서 오른쪽으로 읽는 화면에서는 왼쪽에 놓입니다."],
        ["end", "필수", "남은 너비를 차지하는 두 번째 패널입니다."],
        ["value", "undefined", "첫 패널의 너비 비율(%)입니다. 지정하면 앱이 onValueChange로 받은 값을 반영합니다."],
        ["defaultValue", "50", "비제어형의 초기 비율입니다. 제어형과 비제어형 모두 Enter와 더블클릭으로 이 값에 복귀합니다."],
        ["min", "10", "첫 패널의 최소 비율입니다. 0 이상으로 지정합니다."],
        ["max", "90", "첫 패널의 최대 비율입니다. min 이상 100 이하로 지정합니다."],
        ["step", "1", "방향키 한 번에 바뀌는 퍼센트포인트입니다. 드래그는 1%p 단위로 조절하며 Escape를 누르면 끌기 전으로 돌아갑니다."],
        ["onValueChange", "undefined", "조작으로 바뀐 첫 패널의 비율을 범위 안에서 전달합니다. 패널을 접거나 펼칠 때는 호출하지 않습니다."],
        ["collapsed", "undefined", "접힌 패널입니다. start나 end를 접으면 반대쪽이 남은 너비를 모두 차지하고, null이면 직전 비율로 나란히 표시합니다. 접힌 상태에는 min과 max를 적용하지 않습니다. 지정하면 앱이 onCollapsedChange로 받은 값을 반영합니다."],
        ["defaultCollapsed", "null", "비제어형에서 처음 접어 둘 패널입니다."],
        ["onCollapsedChange", "undefined", "손잡이로 접힌 패널을 펼치면 null을, storageKey로 저장한 상태를 불러오면 접힌 패널을 전달합니다."],
        ["storageKey", "undefined", "비율과 접힌 패널을 localStorage에 저장할 키입니다. 저장한 배치는 마운트한 뒤 적용하고, value나 collapsed를 지정했다면 onValueChange와 onCollapsedChange로 전달합니다. 서버 렌더링한 첫 화면은 기본 배치입니다."],
        ["className", "undefined", "패널 두 개와 손잡이를 감싼 요소에 붙입니다. 패널에는 배경이 없으므로 필요하면 앱에서 지정합니다. 높이가 제한되면 각 패널 안에서 스크롤합니다."],
        ["id", "undefined", "키보드 포커스를 받는 구분선 요소의 id입니다. data-*도 구분선에 전달합니다."],
        ["ref", "undefined", "키보드 포커스를 받는 구분선 요소입니다."],
        ["onFocus / onBlur", "undefined", "포커스가 두 패널과 구분선 바깥에서 들어오거나 모두 벗어날 때 한 번 호출합니다. 패널과 구분선 사이를 이동할 때는 호출하지 않습니다."],
      ]} />
    </Section>
  );
}
