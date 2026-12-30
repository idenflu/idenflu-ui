import * as React from 'react';
import { Table, TableContainer, TableHeader, TableBody, TableRow, TableHeaderCell, TableCell } from '@idenflu/idf-ui-react';
import {Section} from '../../../components/Section';
import {publicAPIType, publicAPINote, type APIContracts, type APIPropertyRow} from '../../../public-api';
import { ClassNamesTable, StateTable } from '../style-target-tables';
import {pickerClassProps, focusProps, labelPositionProps} from '../field-api-table';

function ReferenceTable({label, contracts, rows}: {label:string; contracts:APIContracts; rows:readonly APIPropertyRow[]}) {
  return <TableContainer label={label} className="site-time-reference-table"><Table>
    <caption className="sr-only">{label}: 타입, 기본값과 사용 방법</caption>
    <TableHeader><TableRow><TableHeaderCell scope="col">속성</TableHeaderCell><TableHeaderCell scope="col">타입</TableHeaderCell><TableHeaderCell scope="col">기본값</TableHeaderCell><TableHeaderCell scope="col">설명</TableHeaderCell></TableRow></TableHeader>
    <TableBody>{rows.map(([name,initial,description])=><TableRow key={name}><TableHeaderCell scope="row"><code>{name}</code></TableHeaderCell><TableCell><code>{publicAPIType(contracts,name)}</code></TableCell><TableCell><code>{initial}</code></TableCell><TableCell>{description}</TableCell></TableRow>)}</TableBody>
  </Table></TableContainer>;
}

export function DateTimeAPIReference() {
  return <Section id="datetime-props" title="속성 · DateTimePicker / DateTimeRangePicker" description="DateTimeValue는 시간대 없는 YYYY-MM-DDTHH:mm[:ss] 문자열 또는 null입니다. DateTimeRangeValue는 readonly [DateTimeValue, DateTimeValue]입니다.">
    <p className="site-caption">{publicAPINote}</p>
    <ReferenceTable label="DateTimePicker 공통 속성" contracts={['DateTimePicker','DateTimeRangePicker']} rows={[
      ['label','필수','입력 이름입니다. 문자열이나 React 노드를 전달하며 입력과 범위 그룹의 접근 가능한 이름으로 사용합니다. 선택 패널의 이름은 LocaleProvider 문구를 따릅니다.'],
      ['value / defaultValue','null / [null, null]','단일 값 또는 시작·종료 배열입니다. showSeconds를 켜면 초가 00이어도 초를 포함합니다. value는 부모가 제어하고 defaultValue는 최초 비제어 값입니다. 외부에서 null 또는 [null, null]을 전달하면 입력값도 비웁니다. 종료 일시가 시작보다 빠르면 순서를 바꾸지 않고 오류로 안내합니다.'],
      ['onValueChange','undefined','직접 입력의 Enter·포커스 이탈 또는 팝업 확인에서 검증을 통과한 값만 전달합니다. 범위는 두 값을 함께 전달합니다. 팝업에서 선택 중인 값과 취소한 값은 전달하지 않습니다. 연도·월 탐색도 값을 바꾸지 않습니다. 취소·Escape·바깥 클릭은 패널에서 선택 중인 변경을 버리고 확정값을 유지합니다.'],
      ['id / name','자동 ID / undefined','단일 입력의 폼 제출 키는 name입니다. 범위는 name-start와 name-end로 제출합니다. id와 data-*는 실제 입력에 전달하며, 범위는 두 입력의 id에 -start와 -end를 붙이고 data-*는 시작 입력에 전달합니다. 폼에는 YYYY-MM-DDTHH:mm으로 정리한 값을 제출합니다. 읽을 수 없는 입력은 이전 값으로 바꾸지 않고 입력한 글자를 그대로 제출하므로, noValidate 폼에서는 제출값을 확인하세요.'],
      ['min / max','제한 없음','YYYY-MM-DDTHH:mm[:ss] 형식의 포함 경계입니다. 형식이 잘못되거나 min이 max보다 크면 RangeError가 발생합니다. 달력은 분·초 단위까지 고려해 선택할 수 있는 일시가 없는 날짜·연도·월과 그런 기간으로만 이동하는 이전·다음 버튼을 비활성화합니다.'],
      ['minuteStep','1','1·5·10·15·20·30·60처럼 60을 나누어떨어지게 하는 양의 정수를 사용합니다. 직접 입력과 팝업 모두 같은 단위로 검증합니다.'],
      ['showSeconds','false','초 선택을 켜면 일시를 YYYY-MM-DDTHH:mm:ss 형식으로 표시·제출합니다. 분 단위 값의 초는 00으로 보완합니다. 직접 입력은 숫자 12자리를, 초 선택 시 14자리도 지원합니다. 20261224 0930, 2026. 12. 24. 오후 3:30, 2026년 12월 24일 15시 30분처럼 DatePicker와 TimePicker가 읽는 형식을 이어 써도 됩니다. 시각은 분이나 오전·오후까지 적어야 합니다.'],
      ['secondStep','1','초 선택과 직접 입력의 단위입니다. 60을 나누어떨어지게 하는 양의 정수를 지정합니다.'],
      ['required / disabled / readOnly','false','필수값, 비활성, 읽기 전용 상태입니다. 비활성 값은 FormData에서 제외하며 읽기 전용 값은 포함합니다. required는 라벨에 필수 표시를 추가합니다.'],
      ['size','md','텍스트 필드와 같은 높이·간격·아이콘 크기 토큰을 사용합니다.'],
      ['variant',"'default'",'입력 영역의 스타일입니다. default는 기존 테두리, fill은 채운 배경과 얇은 하단선입니다. 읽기 전용은 기본형과 같은 옅은 배경과 테두리로, 비활성은 하단선 없이 표시합니다. DateTimePicker는 입력과 선택 버튼을, DateTimeRangePicker는 시작·구분자·종료·버튼을 하나의 영역으로 채웁니다. 마우스를 올리면 전체 테두리를, 입력에 포커스하면 포커스 링을 표시합니다. 달력·시간 선택 패널의 스타일과 키보드 조작은 같습니다.'],
      ['helperText / error','undefined','보조 설명과 외부 오류 메시지입니다. error는 React 노드이며 내부 오류보다 우선하고 실제 입력의 설명으로 연결합니다. 외부 error는 문구와 aria-invalid에만 반영하므로 폼 제출을 막지 않습니다. 브라우저의 폼 검증에는 필드의 형식·범위·필수 조건만 사용합니다.'],
      ['onValidityChange','undefined','입력한 글자를 값으로 확정할 수 있는지가 바뀌면 (valid, message)로 호출합니다. 잘못 입력한 동안에는 onValueChange가 호출되지 않아 앱에 이전 값이 남아 있으므로, valid가 false이면 저장을 막으세요. message는 이유를 설명하는 문구이고 유효하면 빈 문자열입니다. 처음부터 잘못된 값이나 비어 있는 필수 입력은 화면에 표시한 직후 호출합니다. 외부 error는 포함하지 않으며 비활성과 읽기 전용은 유효한 상태로 봅니다.'],
      ['ref','undefined','실제 input을 가리킵니다. 범위의 표준 ref는 시작 input입니다. ref.current?.focus()로 오류 포커스를 이동합니다.'],
      ['aria-describedby / aria-invalid','undefined','외부 설명 ID와 도움말·오류 ID를 함께 연결하며 범위는 양쪽 입력에 적용합니다. 내부 오류가 있으면 aria-invalid=true가 우선하며 그 외에는 전달한 값을 유지합니다.'],
      ...focusProps,
      ...labelPositionProps,
      ...pickerClassProps,
    ]} />
    <ReferenceTable label="Datetime range picker 추가 속성" contracts="DateTimeRangePicker" rows={[
      ['startLabel / endLabel',"LocaleProvider의 dateTimePicker.startLabel / endLabel · '시작 일시' / '종료 일시'",'각 입력과 팝업의 시작·종료 단계 이름입니다. 같은 화면에 범위 입력이 여러 개라면 용도가 드러나도록 지정하세요.'],
      ['rangeLayout',"'auto'",'시작·종료 일시 입력의 배치입니다. auto는 한 줄로 두고 필드 폭이 27em(기본 글자 크기 14px에서 378px)보다 좁으면 두 줄로 바꿉니다. inline은 폭과 관계없이 한 줄을 유지하며, 27em보다 좁으면 값이 입력 안에서 잘릴 수 있고 잘린 값은 입력 안을 가로로 스크롤해야 전체를 볼 수 있으므로 필드 폭을 27em 이상으로 확보하세요. 읽기 전용·비활성 필드는 전체 값이 보이도록 auto나 stacked를 권장합니다. stacked는 넓은 폭에서도 auto의 두 줄 배치를 사용합니다. 입력 이름, 포커스 순서, 선택 버튼과 값은 배치와 관계없이 같습니다.'],
      ['endInputRef','undefined','종료 input을 가리킵니다. 표준 ref로 시작 입력을, endInputRef로 종료 입력을 각각 제어할 수 있습니다.'],
    ]} />
    <ClassNamesTable label="DateTimePicker / DateTimeRangePicker classNames" rows={[
      ['label','라벨입니다.','1개'],
      ['input','실제 입력입니다.','1개, 범위 필드는 2개'],
      ['popup','달력과 시간 목록을 담은 팝업입니다.','열려 있을 때 1개'],
      ['helperText','도움말입니다.','표시할 때 1개'],
      ['error','오류 문구입니다.','1개. 오류가 없으면 hidden으로 숨깁니다.'],
    ]} />
    <StateTable label="DateTimePicker / DateTimeRangePicker 상태 속성" rows={[
      ['input','aria-invalid="true"','입력한 값이나 외부 error가 오류일 때','"false"이거나 속성이 없습니다.'],
      ['popup 안의 날짜 버튼','aria-pressed="true"','선택한 날짜. 범위는 시작일과 종료일입니다.','선택하지 않은 날짜는 "false"입니다.'],
      ['popup 안의 날짜 버튼','aria-current="date"','오늘','속성이 없습니다.'],
      ['popup 안의 날짜 버튼','data-in-range="true"','확정한 범위의 시작일과 종료일 사이','속성이 없습니다.'],
      ['popup 안의 날짜 버튼','data-preview-range="true"','종료일을 고르는 동안 미리 보여 주는 범위','속성이 없습니다.'],
      ['popup 안의 시·분·초 항목','aria-selected="true"','선택 중인 시·분·초','선택하지 않은 항목은 "false"입니다.'],
    ]} />
    <p className="site-caption">UTC 저장이 필요하면 서비스 기준 시간대를 명시해 변환하세요. 비제어 form.reset()은 최초 확정값을 복원하며, 제어형은 부모 값과 오류 상태를 함께 초기화합니다.</p>
  </Section>;
}
