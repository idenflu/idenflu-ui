import * as React from 'react';
import { Section } from '../../../components/Section';
import { ApiTable, type PropertyRow } from '../../../convenience-api-reference';
import { ReferenceTable } from '../field-api-table';

const iconButtonProps: readonly PropertyRow[] = [
  ['label', 'string', '필수', '버튼의 접근 가능한 이름입니다. 동작이 드러나는 짧은 이름을 지정합니다.'],
  ['children', 'ReactNode', '필수', '버튼 안에 표시할 아이콘입니다. Icon은 장식으로 처리하고 의미는 label로 전달합니다.'],
  ['tooltip', 'ReactNode', 'undefined', '툴팁에 표시할 내용입니다. 값 없이 tooltip만 쓰거나 true를 지정하면 label을 표시하고, 문자열이나 JSX를 지정하면 그 내용을 표시합니다. 생략하거나 false, null을 지정하면 툴팁을 렌더링하지 않습니다. label과 같은 문구는 이름으로만, 다른 내용은 버튼의 접근 가능한 설명으로도 전달합니다.'],
  ['variant', "'default' | 'soft' | 'outline' | 'ghost'", "'ghost'", '버튼의 형태를 지정합니다. 값의 의미는 Button과 같습니다.'],
  ['color', "'primary' | 'secondary' | 'danger'", "'secondary'", '버튼의 색상을 지정합니다.'],
  ['tooltipPlacement', "'top' | 'bottom' | 'left' | 'right'", "'top'", '툴팁을 표시할 트리거의 방향입니다. Tooltip의 placement와 같습니다.'],
  ['tooltipEnterDelay', 'number', '0', '포인터가 들어온 뒤 툴팁을 표시하기까지의 시간(ms)입니다. 키보드 포커스에서는 즉시 표시합니다.'],
  ['tooltipLeaveDelay', 'number', '0', '포인터가 떠난 뒤 툴팁을 숨기기까지의 시간(ms)입니다.'],
  ['loading', 'boolean', 'false', '아이콘 대신 스피너를 표시하고 동작을 비활성화합니다.'],
  ['size', "'sm' | 'md' | 'lg'", '기본 컨트롤 크기', 'Button과 같은 크기 체계를 따릅니다.'],
  ['disabled', 'boolean', 'false', '동작을 비활성화하고 키보드 탐색에서 제외합니다.'],
  ['aria-pressed', 'boolean', 'undefined', '북마크처럼 두 상태를 전환할 때 현재 선택 상태를 전달합니다. true이면 선택 배경과 강조 테두리로 표시합니다.'],
  ['onClick / ref', 'MouseEventHandler / Ref<HTMLButtonElement>', 'undefined', 'Button의 네이티브 이벤트와 ref를 지원합니다. ref는 실제 button 요소를 가리킵니다.'],
];

export function IconButtonReference() {
  return <Section id="icon-button-api" title="IconButton API" description="label은 접근 가능한 이름을 지정합니다. 같은 이름을 툴팁으로 보여 주려면 tooltip만 추가합니다.">
    <ApiTable title="아이콘 버튼 속성" rows={iconButtonProps} />
  </Section>;
}

export function IconButtonKeyboardReference() {
  return <Section id="icon-button-keyboard" numbered={false} title="키보드" description="IconButton은 네이티브 button입니다. tooltip을 지정하면 Tooltip의 키보드 동작을 함께 따릅니다.">
    <ReferenceTable label="IconButton 키보드" rows={[
      ['Tab / Shift+Tab', '버튼', '이동·툴팁 표시', '버튼으로 이동하면 tooltipEnterDelay와 관계없이 툴팁을 바로 표시하고, 벗어나면 tooltipLeaveDelay 뒤에 숨깁니다. disabled나 loading인 버튼은 건너뜁니다.'],
      ['Enter / Space', '버튼', '실행', 'onClick을 실행하고 툴팁을 숨깁니다. 포커스는 버튼에 남습니다.'],
      ['Escape', '버튼', '툴팁 숨김', '열린 툴팁을 숨깁니다. 툴팁이 닫힌 뒤의 Escape는 버튼을 감싼 Dialog나 팝업을 닫습니다.'],
    ]} />
  </Section>;
}
