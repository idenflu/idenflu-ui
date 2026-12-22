import { Section } from "../../../components/Section";
import { ReferenceTable } from "../field-api-table";

export function APIReference() {
  return (
    <Section
      id="spinner-api"
      numbered={false}
      title="Spinner API"
      description={"Spinner는 status 역할로 로딩 상태를 표현합니다."}
    >
      <ReferenceTable
        label="Spinner 속성"
        contracts="Spinner"
        rows={[
          ["label", "로딩 중", "현재 처리 중인 작업의 접근 가능한 이름을 지정합니다."],
          ["variant", "ring", "ring·dual·dots·bars 중 모양입니다."],
          ["size", "md", "sm·md·lg·xl 순으로 높이는 16·24·32·48px입니다."],
          ["color", "primary", "primary·neutral·inverse·inherit 중 선택합니다. inverse는 진한 배경에 쓰고 inherit은 주변 글자색을 따릅니다."],
          ["speed", "1000", "한 주기의 시간(ms)입니다. 값이 작을수록 빠르며 양의 유한수가 아니면 기본값을 씁니다."],
          ["delay", "0", "처음 표시하기 전 대기 시간(ms)입니다. 양의 유한수가 아니면 바로 표시합니다."],
          ["thickness", "크기별 자동", "ring과 dual의 선 두께(px)입니다. 기본값은 sm부터 2·2.5·3·4px이고 최댓값은 지름의 1/4입니다."],
          ["track", "ring만 true", "ring과 dual에서 회전하는 호 뒤에 배경 원을 표시합니다."],
          ["ref", "undefined", "status 역할의 span을 가리킵니다."],
        ]}
      />
    </Section>
  );
}
