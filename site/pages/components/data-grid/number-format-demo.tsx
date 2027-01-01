import { ExampleFrame } from '../../../components/ExampleFrame';
import { Section } from '../../../components/Section';
import { DeferredExample } from '../../../components/DeferredExample';
import sources from '../../../dist/demo-sources.json';
import ProjectBudgets from './number-format.example';
import ContractBudgets from './value-setter.example';

export function DataGridNumberFormatDemo() {
  return <Section id="data-grid-number-format" numbered={false} title="숫자 형식과 저장값 변환" description="예산은 셀, 편집기와 필터에서 천 단위 쉼표와 단위를 함께 표시합니다. 진행률은 56%로 편집하고 0.56으로 저장합니다.">
    <ExampleFrame language="tsx" maxHeight={360} label="숫자 형식과 저장값 변환 코드" code={sources['data-grid/number-format']}>
      <DeferredExample height={400}>
        <ProjectBudgets />
      </DeferredExample>
    </ExampleFrame>
    <dl className="detail-list">
      <div><dt>금액</dt><dd>numberOptions를 한 번 지정하면 셀, 숫자 편집기와 최소·최대 필터에 적용합니다. 1,300,000원처럼 쉼표와 단위를 붙여 넣어도 "1300000"을 전달합니다. 필터에는 쉼표, 단위와 증감 폭만 적용하고 min, max와 decimals로 조건을 제한하지 않습니다.</dd></div>
      <div><dt>소수 자릿수</dt><dd>셀에는 decimals에 맞춰 반올림해 표시하지만 원시 값은 그대로입니다. 편집기는 자릿수를 넘긴 입력을 반올림하지 않고 오류로 안내합니다.</dd></div>
      <div><dt>진행률</dt><dd>valueFormatter와 valueParser를 함께 지정하면 편집기도 표시 문자열로 시작합니다. 75를 입력하면 "0.75"를 전달합니다. 두 함수는 서로 반대 방향으로 변환해야 하며, 숫자 편집기에서는 표시 단위를 numberOptions의 suffix에도 지정합니다.</dd></div>
      <div><dt>표시 우선순위</dt><dd>cell, valueFormatter, numberOptions, accessor 값 순서로 사용합니다. editor에 함수를 전달하면 numberOptions의 입력 설정은 적용하지 않습니다. 필터의 쉼표는 filterGrouping을 지정하면 그 값을, 생략하면 numberOptions.grouping을 따릅니다.</dd></div>
      <div><dt>저장 순서</dt><dd>입력 형식과 min·max를 검사한 뒤 valueParser, validate, valueSetter, 저장 콜백 순서로 실행합니다. Enter, 저장 버튼, editOnTab의 Tab은 모두 같은 순서를 따릅니다. 중간에 실패하면 저장하지 않고 입력값과 오류를 남깁니다. Escape는 저장하지 않습니다.</dd></div>
      <div><dt>빈 값과 바꾸지 않은 값</dt><dd>비우면 0이 아닌 ""를 전달하고 valueParser는 호출하지 않습니다. 바꾸지 않은 값도 다시 변환하지 않습니다. 저장에 실패하면 입력한 글자를 보관하므로 재시도해도 변환이 겹치지 않습니다.</dd></div>
      <div><dt>정렬·필터·내보내기</dt><dd>표시 문자열이 아니라 accessor, sortAccessor와 exportAccessor의 값을 사용합니다. valueParser가 있는 열의 숫자 필터는 원시 값으로 비교하므로 단위를 표시하지 않습니다. 이 예제의 진행률에 필터를 켜면 50이 아니라 0.5를 입력합니다.</dd></div>
    </dl>
  </Section>;
}

export function DataGridValueSetterDemo() {
  return <Section id="data-grid-value-setter" numbered={false} title="편집한 값을 행에 반영" description="예산은 row.project.budget에 있습니다. 열의 valueSetter가 새 행을 만들고, 앱이 저장에 성공한 뒤 반영합니다.">
    <ExampleFrame language="tsx" maxHeight={360} label="편집한 값을 행에 반영하는 코드" code={sources['data-grid/value-setter']}>
      <DeferredExample height={340}>
        <ContractBudgets />
      </DeferredExample>
    </ExampleFrame>
    <dl className="detail-list">
      <div><dt>새 행 만들기</dt><dd>valueSetter는 기존 행과 검사를 통과한 저장값을 받습니다. 바꿀 필드까지 복사해 새 행을 반환하고 원본은 바꾸지 마세요. 빈 문자열은 앱의 데이터에 맞춰 null 등으로 바꿉니다.</dd></div>
      <div><dt>바로 반영</dt><dd>‘서버에 저장’을 끄면 onCellEdit을 사용합니다. 변경 후보인 nextRow로 기존 행을 교체합니다. row와 value는 이전과 같고, valueSetter가 없는 담당자 열에는 nextRow가 없습니다.</dd></div>
      <div><dt>서버 저장</dt><dd>onCellSave에서는 nextRow를 요청에 사용할 수 있습니다. 응답을 기다리는 동안 같은 행의 다른 셀이 바뀔 수 있으므로, 성공하면 최신 행에 편집한 값만 반영합니다.</dd></div>
      <div><dt>실패와 재시도</dt><dd>‘서버 연결 끊기’를 켜고 저장하면 원본과 입력값을 모두 유지합니다. 다시 저장하면 현재 행으로 새 행을 만들고, 성공했을 때 한 번 반영합니다.</dd></div>
      <div><dt>호출하지 않는 경우</dt><dd>취소하거나 값을 바꾸지 않았을 때, 변환이나 검사를 통과하지 못했을 때는 valueSetter와 저장 콜백을 호출하지 않습니다.</dd></div>
    </dl>
  </Section>;
}
