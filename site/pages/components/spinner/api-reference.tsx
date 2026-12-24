import { Section } from "../../../components/Section";
import { ReferenceTable } from "../field-api-table";
import type { APIPropertyRow } from "../../../public-api";

const commonProps: readonly APIPropertyRow[] = [
  ["label", "로딩 중", "현재 처리 중인 작업의 접근 가능한 이름을 지정합니다."],
  ["size", "md", "sm·md·lg·xl 순으로 높이는 16·24·32·48px입니다."],
  ["color", "primary", "primary·neutral·inverse·inherit 중 선택합니다. inverse는 진한 배경에 쓰고 inherit은 주변 글자색을 따릅니다."],
  ["speed", "1000", "한 주기의 시간(ms)입니다. 값이 작을수록 빠르며 양의 유한수가 아니면 기본값을 씁니다."],
  ["delay", "0", "처음 표시하기 전 대기 시간(ms)입니다. 양의 유한수가 아니면 바로 표시합니다."],
  ["ref", "undefined", "status 역할의 span을 가리킵니다."],
];

const thickness: APIPropertyRow = ["thickness", "크기별 자동", "선 두께(px)입니다. 기본값은 sm부터 2·2.5·3·4px이고 최댓값은 지름의 1/4입니다. 양의 유한수가 아니면 기본값을 씁니다."];
const count: APIPropertyRow = ["count", "3", "표시할 개수입니다. 소수는 버리고 2~8로 제한합니다."];
const markGap: APIPropertyRow = ["gap", "크기별 자동", "사이 간격(px)입니다. 기본값은 sm부터 3·4·6·8px이고 0부터 높이의 1/3까지로 제한합니다. 개수와 크기, 간격을 모두 최대로 지정해도 너비는 높이의 5배(xl에서 240px)입니다."];

export function APIReference() {
  return (
    <Section
      id="spinner-api"
      numbered={false}
      title="Spinner API"
      description="모든 스피너는 status 역할로 로딩 상태를 표현하고 네이티브 span 속성을 받습니다. 개수·크기·간격 같은 모양별 숫자 속성은 범위를 벗어나면 가까운 한계값을, 음수나 유한하지 않은 값이면 기본값을 씁니다."
    >
      <ReferenceTable
        label="RingSpinner 속성"
        contracts="RingSpinner"
        rows={[
          thickness,
          ["track", "true", "회전하는 호 뒤에 배경 원을 표시합니다."],
          ["arcLength", "68", "호가 가장 길 때의 길이입니다. 둘레에 대한 비율(%)이며 10~80으로 제한합니다. 가장 짧을 때와 동작 줄이기로 멈췄을 때의 길이도 같은 비율로 바뀝니다."],
          ...commonProps,
        ]}
      />
      <ReferenceTable
        label="DualRingSpinner 속성"
        contracts="DualRingSpinner"
        rows={[
          thickness,
          ["track", "false", "회전하는 두 호 뒤에 배경 원을 표시합니다."],
          ["gap", "크기별 자동", "앞선 호의 끝과 뒤따르는 호 사이의 빈 간격(px)입니다. 기본값은 둘레의 22%에서 선 두께를 뺀 값으로 sm부터 약 8·12·17·26px입니다. 움직이는 동안 둘레의 8%까지 더 벌어집니다. 0부터 두 호가 반대쪽에서 겹치지 않는 길이까지로 제한합니다."],
          ...commonProps,
        ]}
      />
      <ReferenceTable
        label="DotsSpinner 속성"
        contracts="DotsSpinner"
        rows={[
          count,
          ["dotSize", "크기별 자동", "점의 지름(px)입니다. 기본값은 sm부터 4·5·6·9px이고 1부터 높이의 1/3까지로 제한합니다."],
          markGap,
          ["animation", "pulse", "pulse는 점이 차례로 커지고 bounce는 차례로 튀어 오릅니다. bounce도 정해진 높이 안에서 움직입니다."],
          ...commonProps,
        ]}
      />
      <ReferenceTable
        label="BarsSpinner 속성"
        contracts="BarsSpinner"
        rows={[
          count,
          ["barWidth", "크기별 자동", "막대의 너비(px)입니다. 기본값은 sm부터 2·3·4·6px이고 1부터 높이의 1/3까지로 제한합니다."],
          markGap,
          ["radius", "막대 너비", "막대의 모서리 반경(px)입니다. 0이면 각진 막대이고 막대 너비의 절반부터는 끝이 반원입니다. 0부터 높이까지로 제한합니다."],
          ...commonProps,
        ]}
      />
      <ReferenceTable
        label="Spinner 속성"
        contracts="Spinner"
        rows={[
          ["variant", "ring", "ring·dual·dots·bars 중 모양입니다. 모양이 정해져 있으면 위의 모양별 컴포넌트를 사용합니다."],
          ["thickness", "크기별 자동", "ring과 dual의 선 두께(px)입니다. 기본값은 sm부터 2·2.5·3·4px이고 최댓값은 지름의 1/4입니다."],
          ["track", "ring만 true", "ring과 dual에서 회전하는 호 뒤에 배경 원을 표시합니다."],
          ...commonProps,
        ]}
      />
    </Section>
  );
}

export function StyleReference() {
  return (
    <Section
      id="spinner-styles"
      numbered={false}
      title="스타일"
      description="스피너의 className이나 상위 요소에 지정합니다."
    >
      <ReferenceTable
        label="Spinner 스타일"
        rows={[
          ["--ids-spinner-color", "CSS 변수", "primary --ids-border-accent · neutral --ids-border-dark · inverse --ids-text-on-color · inherit currentColor", "링의 호, 도트와 막대의 색입니다."],
          ["--ids-spinner-track", "CSS 변수", "--ids-border-subtle · inverse는 표시 색의 30% · inherit은 25%", "ring과 dual의 배경 원입니다. 백분율은 표시 색의 불투명도입니다."],
          ["--ids-spinner-duration", "CSS 변수", "1000ms", "한 주기의 시간입니다. 양수인 speed를 지정하면 그 값이 우선합니다."],
        ]}
      />
    </Section>
  );
}
