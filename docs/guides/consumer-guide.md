# React 프로젝트에 적용하기

컴포넌트는 `@idenflu/idf-ui-react` 패키지로 제공합니다. 설치·인증, 스타일 불러오기, 테마와 Provider 설정은 [문서 사이트의 Installation](https://idenflu.github.io/idenflu-ui/#/installation)을, 컴포넌트별 속성은 사이트의 API 표를 기준으로 합니다. 이 문서는 앱에서 스타일을 조정하고 폼을 연결하며 이전 HTML API에서 전환하는 방법을 다룹니다. [`@idenflu/mono-react`에서 전환](../../packages/react/README.md#idenflumono-react에서-전환) · [React 컴포넌트 참조](../reference/react-components.md)

```tsx
import { useState } from 'react';
import { Button, Select } from '@idenflu/idf-ui-react';
import '@idenflu/idf-ui-react/styles.css';

export function Settings() {
  const [team, setTeam] = useState('design');
  return <>
    <Select label="담당 팀" name="team" value={team} onValueChange={setTeam}
      options={[
        { value: 'design', label: '디자인' },
        { value: 'engineering', label: '개발' },
      ]} />
    <Button onClick={() => setTeam('design')}>선택 초기화</Button>
  </>;
}
```

## 스타일과 아이콘 전환

스타일의 이름과 아이콘을 한 번에 옮길 때는 [디자인 시스템 API 전환](../migrations/design-system.md)을 따릅니다. 변환 도구는 저장소에서만 실행합니다. 이 저장소의 루트에서 `node packages/react/scripts/migrate.mjs <앱 경로>/src --plan /tmp/idf-plan.json`으로 먼저 확인합니다. 다른 라이브러리와 이름이 겹치는 변수는 소유자를 확인한 뒤 파일별로 지정합니다.

고정 아이콘은 `@idenflu/idf-ui-react/icons`에서 가져옵니다. 목록과 이름 타입은 `/icons/names`, 실행 중 이름을 정하는 `Icon`은 `/icons/dynamic`에 있습니다. 아이콘의 ref 대상은 `SVGSVGElement`입니다.

0.24.0을 쓰는 앱은 [업그레이드 가이드](../migrations/upgrade-from-0.24.md)에서 달라진 점을 먼저 확인합니다.

## 이전 HTML 구현에서 전환하기

HTML 소비자용 `IdenfluMono` 런타임과 바닐라 어댑터는 제거했습니다. 기존 `<script>` 로드와 `IdenfluMono.init/get/destroy` 호출을 제거하고 React 컴포넌트를 렌더링합니다. 컴포넌트가 unmount될 때 내부 리스너와 타이머를 정리합니다.

| 이전 HTML API | React 적용 |
| --- | --- |
| `[data-select]`, `[data-search-select]`, `[data-multiselect]` | `Select`, `SearchSelect`, `MultiSelect` |
| `getValue()` / `setValue()` | 앱의 `value` 상태와 `onValueChange` |
| `selectchange`, `multiselectchange`, `datechange`, `numberchange` | 해당 컴포넌트의 `onValueChange` 콜백 |
| `[data-date-picker]`, `[data-number-field]` | `DatePicker`, `DateRangePicker`, `NumberField` |
| `datevalidation` DOM 이벤트 | 날짜 컴포넌트의 `error` prop과 폼 검증 |
| `[data-data-state]` | `DataState`, `useDataState` |
| `[role=tablist]`, `.segmented-control`, `[data-disclosure-tree]` | `Tabs`, `Segmented`, `Tree` |
| `reset()` / `destroy()` | 앱 상태 초기화 / React unmount |

선택 컴포넌트는 `defaultValue`로 비제어 방식으로 사용할 수도 있습니다. 날짜는 `YYYY-MM-DD` 또는 `null`, 기간은 두 날짜의 배열이며, 숫자는 정밀도를 보존하는 문자열을 사용합니다. `TimePicker`의 시간값은 날짜·시간대가 없는 `HH:mm` 또는 `null`이며 `showSeconds`를 켜면 `HH:mm:ss` 형식입니다. `TextField`와 같은 네이티브 입력 래퍼는 일반 React `onChange`를 받습니다. React 콜백의 값 형식과 지원 속성은 패키지 문서를 기준으로 확인합니다.

## 폼의 도움말·오류·포커스 연결

`TextField`, `Select`, `SearchSelect`, `MultiSelect`는 `helperText`로 도움말을, `error`로 부모 폼의 검증 메시지를 받습니다. 전달한 메시지는 컨트롤의 접근 가능한 설명에 연결되며, `error`가 있으면 오류 경계와 `aria-invalid`도 함께 적용합니다. 선택 컴포넌트의 기존 `aria-describedby`는 도움말·오류 ID와 함께 유지됩니다.

`ref`는 실제 조작 요소를 가리킵니다. `TextField`·`SearchSelect`는 `HTMLInputElement`, `Select`·`MultiSelect`는 `HTMLButtonElement`이므로 `ref.current?.focus()`로 첫 오류 항목에 포커스를 옮길 수 있습니다. 태그형 `MultiSelect`도 옵션을 여는 버튼을 가리킵니다.

외부 `error`는 부모가 관리합니다. 입력값을 수정하거나 폼을 초기화할 때 부모의 오류 상태도 함께 갱신하세요. 선택 컴포넌트는 외부 오류 메시지를 우선 표시하고, 외부 오류가 없으면 기존 `required` 검증 안내를 사용합니다. 제출 가능 여부는 앱의 검증 로직과 네이티브 `required` 조건이 결정합니다. 컴포넌트 화면의 **Select → 도움말과 오류 연결**에서 검증·초기화·포커스 이동 예제를 확인할 수 있습니다.

### 선택 목록과 선택값 꾸미기

`Select`와 `SearchSelect`는 선택한 항목에만 체크 아이콘을 표시합니다. 기존처럼 모든 항목에 체크박스를 표시하려면 `checkbox`를 지정하세요. `MultiSelect`는 체크박스가 기본이며 `checkbox={false}`로 체크 아이콘을 사용할 수 있습니다.

`Select`, `SearchSelect`, `MultiSelect`에서 `renderOption(option, state)`으로 목록의 내용을, `renderValue(option)`으로 선택한 항목 하나의 표시를 정합니다. `options`에 추가한 속성도 그대로 전달됩니다. 항목별로 기본 표시를 쓰려면 `null`을 반환하세요.

```tsx
import { Chip, Select } from '@idenflu/idf-ui-react';

const projects = [
  { value: 'portal', label: '고객 포털', description: '진행 중', color: 'success' },
  { value: 'checkout', label: '결제 개선', description: '검토 중', color: 'info' },
] as const;

export function ProjectField() {
  return (
    <Select label="프로젝트" name="project" options={projects}
      renderOption={(item) => <>{item.label}<Chip color={item.color}>{item.description}</Chip></>}
      renderValue={(item) => <Chip color={item.color}>{item.label}</Chip>}
    />
  );
}
```

목록에서 `state.selected`는 선택 여부, `state.active`는 현재 탐색 위치, `state.disabled`는 옵션의 비활성 여부입니다. 검색과 선택값 안내는 `label`, 제출값은 `value`를 따릅니다. 목록에서 스크린 리더가 항목의 내용을 읽을 수 있도록 `label`과 필요한 설명을 포함하세요. 버튼·링크처럼 포커스를 받는 요소는 넣지 마세요.

검색 중에는 실제 입력창이 표시됩니다. 서버 검색에서 아직 조회하지 않은 선택값에 추가 데이터가 필요하면 `selectedOptions`를 함께 전달합니다. 태그형은 너비 측정에도 같은 내용을 쓰므로 고정된 HTML id는 피하세요.

## 같은 작업을 간트 차트와 칸반 보드에서 편집하기

[프로젝트 일정 관리](https://idenflu.github.io/idenflu-ui/#/patterns/project-planning) 예제처럼 작업 목록을 한 곳에서 관리합니다. 작업의 `id`는 카드를 옮기거나 목록을 정렬한 뒤에도 같아야 합니다.

- `GanttChart`에 `editable`을 켜고 `onTasksChange`에서 바뀐 작업의 시작일, 종료일, 진행률을 원본에 반영합니다. 종료일도 작업 기간에 포함합니다.
- 작업 추가·수정·복제·삭제는 `onTaskListChange`, 선후 관계 편집은 `onDependenciesChange`를 전달하면 켜집니다. 둘 다 첫 번째 인자로 새 작업 목록을 받으므로 `setTasks`를 그대로 전달할 수 있습니다. 바뀐 작업만 서버에 보내려면 두 번째 인자의 `type`과 대상을 확인합니다. 새 작업의 ID를 서버에서 정하면 `parentId`, `dependsOn`, `dependencies`에 적힌 ID도 함께 바꿉니다.
- 작업의 순서와 상위 작업을 끌어서 바꾸게 하려면 `onTaskListChange`와 함께 `reorderable`을 켭니다. 하위 작업까지 함께 옮기며 `parentId`와 목록 순서만 바뀌므로, 서버에는 바뀐 `parentId`와 순서를 함께 저장합니다. 최상위로 옮긴 작업의 `parentId`는 `null`입니다. 작업의 `id`와 선후 관계는 그대로입니다. 사용자는 **이동 실행 취소**로 마지막 이동 한 번을 되돌릴 수 있으며, 이때도 `onTaskListChange`를 호출합니다. 저장에 실패하면 이전 작업 목록을 다시 전달합니다. [작업 순서와 단계 변경 예제](https://idenflu.github.io/idenflu-ui/#/components/gantt-chart?section=gantt-chart-reorder-title)
- 권한이 없거나 마감한 화면에는 `GanttChart`와 `KanbanBoard`에 `readOnly`를 지정합니다. 변경 콜백을 그대로 두어도 데이터를 바꿀 수 없고 조회와 보기 설정은 사용할 수 있습니다. 작업 하나는 `readOnly`, 카드 하나는 `disabled`로 막습니다. 서버에서도 권한을 확인합니다.
- 종료 후 시작이 아닌 관계는 `dependsOn` 대신 `dependencies`에 `{ taskId, type }`으로 적습니다. `dependencies`가 있으면 `dependsOn`은 사용하지 않으므로 저장할 때 `dependencies`를 먼저 확인합니다.
- 담당자, 시작일, 종료일, 기간, 진행률을 열로 나눠 비교하려면 `defaultColumns`에 `['assignee', 'start', 'end', 'duration', 'progress']` 가운데 필요한 값을 표시할 순서로 전달합니다. 선택한 열을 저장하려면 `columns`와 `onColumnsChange`를 함께 사용합니다. 차트가 좁으면 열을 접고 작업 ID는 작업 이름 위에, 나머지는 아래에 표시하지만 선택한 값은 유지합니다. 세 속성을 모두 생략하면 기존 배치 그대로입니다. [작업 정보 열 예제](https://idenflu.github.io/idenflu-ui/#/components/gantt-chart?section=gantt-chart-columns-title)
- 작업을 번호로 찾고 이야기하려면 열 목록에 `'id'`를 추가합니다. 작업 이름 앞에 계층 번호를 표시하고, 사용자가 **열 설정**에서 자동 순번이나 실제 ID로 바꿀 수 있습니다. 작업 ID를 누르거나 작업에서 Ctrl+C/⌘C를 누르면 표시된 값을 복사하며, 브라우저가 클립보드 쓰기를 허용해야 합니다. 형식을 고정하려면 `taskIdMode`에 `'wbs'`, `'sequence'`, `'id'` 중 하나를 전달합니다. 계층 번호와 순번은 작업을 추가하거나 순서를 바꾸면 달라지므로 저장하거나 다른 시스템과 연결할 때는 작업의 `id`를 사용합니다. 표시 형식은 `id` 값과 내보낸 파일에 영향을 주지 않습니다.
- 기준 일정은 `showBaseline`을 켤 때만 표시합니다. 기본값이 `true`에서 `false`로 바뀌었으므로, `baselineStart`와 `baselineEnd`를 전달해 기준 일정을 표시하던 앱은 `showBaseline`을 추가해야 합니다. 데이터는 바꾸지 않아도 됩니다. Excel, PDF, PNG 파일에도 켰을 때만 기준 일정을 넣습니다.
- 간트 차트를 파일로 저장하려면 `exportable`을 켭니다. `exportFormats`로 `xlsx`, `pdf`, `png` 가운데 필요한 형식만 고릅니다. 이 세 기능의 버튼은 도구 모음에 있어 `showToolbar={false}`이면 표시하지 않습니다.
- `KanbanBoard`의 `onCardsChange`에서는 같은 ID의 상태와 담당자, 순서를 갱신합니다. 검색으로 카드를 숨길 때는 전체 목록을 `cards`로 넘기고 `filterCard`를 사용하면 숨긴 카드도 열의 한도에 포함됩니다.
- 작업이 많으면 두 컴포넌트에 `virtualized`를 켭니다. 간트 차트는 `maxHeight`로, 칸반 보드는 `className`이나 `style`로 높이를 정합니다. 파일로 저장할 때는 화면 밖 작업도 포함하도록 필터를 적용한 데이터를 사용합니다.

## 테마와 스타일 조정

앱 CSS는 패키지 스타일 다음에 불러옵니다. 패키지 규칙과 우선순위가 같으면 뒤에 불러온 앱 규칙이 적용되므로 `!important`나 `.ids*` 내부 클래스 선택자가 필요하지 않습니다.

```tsx
import '@idenflu/idf-ui-react/styles.css';
import './overrides.css'; // 앱 CSS는 항상 마지막
```

다크 테마의 적용 범위, `color-scheme`, 첫 화면부터 저장한 테마를 표시하는 초기화 스크립트는 [문서 사이트의 테마 설정](https://idenflu.github.io/idenflu-ui/#/installation?section=installation-theme-title)을 따릅니다. 테마마다 다른 변수 값은 `[data-theme="dark"]`에 지정합니다.

변수의 이름과 기본값, 적용 대상은 문서 사이트에서 관리합니다. 여러 컴포넌트가 함께 읽는 변수와 적용 순서는 [Customization](https://idenflu.github.io/idenflu-ui/#/customization?section=customization-variables-title)에, 한 컴포넌트가 읽는 변수는 그 문서의 ‘스타일’ 섹션에 있습니다. 문서 검색에 `--ids-button-bg`처럼 변수 이름을 입력해도 찾을 수 있습니다.

### 카드 표면과 그림자 강도

앱 전체나 특정 영역에 `data-surface-style`을 지정합니다. 기본값은 `outline`(테두리형)입니다. `flat`(평면형)은 배경색으로 구분하고 `shadow`(그림자형)는 `data-shadow-strength`로 강도를 조절합니다. 강도는 `weak`, `medium`(기본), `strong` 중에서 고릅니다.

```tsx
import { Card, CardTitle } from "@idenflu/idf-ui-react";

<section data-surface-style="shadow" data-shadow-strength="strong">
  <Card><CardTitle>이번 달 매출</CardTitle></Card>
  <Card shadowStrength="weak"><CardTitle>지난달 매출</CardTitle></Card>
  <Card variant="outline"><CardTitle>집계 기준</CardTitle></Card>
</section>
```

`variant`를 생략하거나 `default`로 두면 가장 가까운 영역의 설정을 따릅니다. 카드 하나에 스타일을 고정할 때는 `fill`(평면형), `outline`, `shadow`를 사용합니다. `shadowStrength`는 그림자형에서만 보입니다. 표면을 바꿔도 모서리와 여백, 팝업과 대화상자의 그림자는 바뀌지 않습니다.

### 중첩 테마와 앱 스타일

가장 가까운 `data-theme="light"` 또는 `data-theme="dark"`가 색을 정합니다. 테마 경계는 해당 테마의 기본 의미 색을 다시 선언합니다. 앱이 바꾼 의미 색을 그 안에도 쓰려면 경계에도 지정합니다. 브랜드별 두 테마의 CSS를 미리 만드는 방법은 [브랜드 테마](brand-themes.md)를 참고합니다.

앱의 클래스 하나로 지정한 배경은 같은 속성을 쓰는 호버와 누름 효과도 덮을 수 있습니다. 상태를 유지하려면 컴포넌트별 변수를 쓰거나 앱 CSS에서 각 상태를 명시합니다. 토글 Button과 Chip은 선택할 때 기본 앱 색 위에 선택 표시를 그립니다. 선택 중에도 앱 색을 쓰려면 `.my-button[aria-pressed="true"]`로 지정합니다. 키보드 포커스와 선택 표시는 별도로 확인합니다. 클래스에 조합할 수 있는 속성은 [공개 상태 속성](../reference/public-states.md)을 따릅니다.

### 다크 영역의 변수

[Customization의 우선순위와 변수 상속](https://idenflu.github.io/idenflu-ui/#/customization?section=customization-precedence-title)에서 `:root[data-theme="dark"]`와 `[data-theme="dark"]`의 차이를 확인합니다.

### 적용 범위

공개 CSS 변수는 CSS 상속을 따릅니다. 가장 가까운 요소에 지정한 값이 적용되고, 지정한 범위 밖의 컴포넌트는 영향을 받지 않습니다.

| 범위 | 지정 위치 | 예 |
| --- | --- | --- |
| 앱 전체 | `:root`, `[data-theme="dark"]` | [모서리·포커스 색 통일](https://idenflu.github.io/idenflu-ui/#/customization?section=customization-app-title) |
| 특정 영역 | 상위 요소의 클래스 | [필터 영역의 컨트롤 높이 축소](https://idenflu.github.io/idenflu-ui/#/customization?section=customization-area-title) |
| 개별 컴포넌트 | `className` | [강조 버튼 하나의 배경](https://idenflu.github.io/idenflu-ui/#/customization?section=customization-component-title) |
| 내부 요소 | `classNames`의 각 키 | [Select 트리거만 다른 모서리](https://idenflu.github.io/idenflu-ui/#/customization?section=customization-element-title) |

### 공통 변수

`--ids-control-radius`, `--ids-focus`, `--ids-control-base-height`와 글자·간격 기준의 기본값, 적용 대상은 [Customization의 공통 변수](https://idenflu.github.io/idenflu-ui/#/customization?section=customization-variables-title)에 있습니다.

`Card`의 `shape` 속성은 제거했습니다. 기존 코드에서 `shape`를 지우면 기본 카드와 `<Card variant="fill">` 모두 `--ids-control-radius`를 따릅니다. 특정 카드의 모서리를 고정하려면 기존 `rounded`에는 `style={{ borderRadius: 8 }}`, `square`에는 `style={{ borderRadius: 0 }}`을 사용합니다.

### 제목과 본문

문서의 제목 단계는 `Heading`의 `as`로, 화면에 보이는 크기는 `size`로 지정합니다. 카드와 대화상자에는 기존 `CardTitle`, `DialogTitle`, `DrawerTitle`을 사용합니다. 특히 `DialogTitle`과 `DrawerTitle`은 제목을 해당 창의 접근 가능한 이름으로 연결합니다.

```tsx
import { useId } from 'react';
import { Caption, Heading, Text } from '@idenflu/idf-ui-react';

export function OrderSummary() {
  const headingId = useId();
  return (
    <section className="order-summary" aria-labelledby={headingId}>
      <Heading id={headingId} as="h2" size="lg">결제 내역</Heading>
      <Text as="p" weight="semibold" tabularNums>12,500원</Text>
      <Caption as="p">부가세 포함</Caption>
    </section>
  );
}
```

`Heading`의 `sm`, `md`, `lg`는 각각 `title`, `heading`, `page-title` 역할을 사용합니다. `Text`는 `body`, `Caption`은 `caption`을 사용합니다. 기본 설정에서 `--ids-font-size-page-title`과 `--ids-line-height-page-title`은 각각 24px과 32px입니다. 두 값은 기준 글자 크기와 행간에 각각 10px을 더해 계산합니다.

앱 전체의 기준값은 `:root`에서 조정합니다. 특정 영역만 바꾸려면 해당 영역에 역할별 변수 쌍을 지정합니다. 같은 역할을 공유하는 컴포넌트도 함께 바뀝니다. [본문 크기를 쓰는 요소](#본문-크기를-쓰는-요소)를 확인하세요.

```css
.order-summary {
  --ids-font-size-page-title: 1.375rem;
  --ids-line-height-page-title: 1.875rem;
}
```

### 본문 크기를 쓰는 요소

다음 요소는 앱의 글자 크기를 물려받지 않고 `Table`, `Alert`, `Text`와 같은 `--ids-font-size-body`(14px)와 `--ids-line-height-body`(22px)를 사용합니다. 본문을 16px로 표시하는 앱에서도 같은 크기로 보이므로 목록이나 메뉴를 앱 본문에 맞추려면 변수를 바꿉니다.

| 컴포넌트 | 본문 크기를 쓰는 부분 |
| --- | --- |
| `List`, `SelectableList` | 항목 |
| `DescriptionList` | 값 |
| `Accordion` | 제목과 내용 |
| `Card` | `CardDescription` |
| `Stepper` | 단계 이름 |
| `DataState` | 조회한 항목 |
| `DropdownMenu` | 메뉴 항목 |
| `Select`, `SearchSelect`, `MultiSelect` | 옵션 이름과 `renderOption`으로 그린 내용 |

```css
/* 앱 전체: 캡션과 제목도 같은 비율로 바뀝니다. */
:root {
  --ids-font-size-base: 1rem;
  --ids-line-height-base: 1.5rem;
}

/* 한 영역의 목록과 메뉴만 바꿉니다. */
.wide-list {
  --ids-font-size-body: 1rem;
  --ids-line-height-body: 1.5rem;
}
```

`List`, `SelectableList`, `Accordion`은 `className`에 `font-size`와 `line-height`를 지정해도 됩니다. 항목이 그 값을 물려받습니다.

`DialogContent`, `DrawerContent`, `Popover`의 내용은 앱의 글자 크기를 그대로 물려받습니다. 앱이 문단, 폼, 표를 자유롭게 넣는 영역이라 패키지가 크기를 정하면 같은 문단이 페이지와 창 안에서 다르게 보이기 때문입니다. 창 안의 글자도 패키지 본문에 맞추려면 `<Text as="p">`를 쓰거나 내용에 아래 규칙을 지정합니다.

```css
/* <DialogContent className="dialog-body"> */
.dialog-body {
  font-size: var(--ids-font-size-body);
  line-height: var(--ids-line-height-body);
}
```

### 한글 줄바꿈

패키지가 글자 모양을 정하는 요소는 글자 사이가 아니라 띄어쓰기에서 줄을 바꿉니다. `Heading`·`Text`·`Caption`, 필드의 라벨과 문구, `Card`·`Alert`·`Dialog`의 제목과 설명, 표의 셀, 목록과 메뉴 항목에 적용됩니다. 영역보다 긴 낱말은 영역 안에서 끊습니다.

`Tabs`의 패널과 `Splitter`처럼 앱 화면을 통째로 넣는 영역, 앱이 직접 쓴 `p`나 `div`는 앱의 규칙을 따릅니다. 화면 전체를 맞추려면 앱에 다음 규칙을 추가합니다. 패키지 규칙은 선택자 우선순위가 가장 낮아 앱에서 다른 값을 지정하면 그 값을 씁니다.

```css
body {
  word-break: keep-all;
  overflow-wrap: break-word;
}
```

`Table`의 열은 가장 긴 낱말보다 좁아지지 않습니다. 열이 다 들어가지 않으면 표 안에서 가로로 스크롤합니다. 긴 주소나 파일 이름처럼 띄어쓰기가 없는 값을 여러 줄로 표시하려면 그 셀에 `overflow-wrap: anywhere`를 지정합니다.

### 그래프와 일러스트의 원시 색

역할 토큰이 없는 그래프나 일러스트에서 항목을 구분할 때는 `--ids-color-orange-*`(주황), `--ids-color-violet-*`(보라), `--ids-color-slate-*`(청회색)를 쓸 수 있습니다. 각 색상군은 100부터 900까지 100 단위이며 숫자가 클수록 어둡습니다. 500 단계의 기본값은 각각 `#CA6515`, `#A36EC3`, `#667791`입니다.

원시 색은 두 테마에서 같습니다. 앱 전체의 기본값은 `:root`에서 바꾸고 테마에 따라 달라질 색은 앱의 역할 변수에서 단계를 선택합니다. 예를 들어 주황색 계열을 라이트에서 `var(--ids-color-orange-500)`, 다크에서 `var(--ids-color-orange-400)`으로 지정할 수 있습니다. 기본 차트 색과 주의 상태 색은 그대로 유지됩니다.

### 브랜드 색

라이트 주요 버튼, 두 테마의 링크와 포커스 링, 선택한 행·옵션의 배경은 브랜드 단계 `--ids-color-brand-100`~`--ids-color-brand-900`에서 계산합니다. `:root`에서 브랜드 단계를 바꾸면 중첩된 영역에도 적용됩니다. Info의 기본 파랑은 브랜드 단계와 독립적으로 유지됩니다.

다크 테마는 강조색에 300, 선택 배경에 900, 선택 항목 호버에 800을 씁니다. 세 단계 모두 전용 값입니다. 브랜드 단계를 직접 참조하면 라이트와 다크 모두 같은 값이 적용됩니다. 테마에 맞춰 색을 바꾸려면 `--ids-primary`, `--ids-surface-selected`, `--ids-surface-selected-hover`를 쓰세요. 라이트의 Chip 테두리는 `--ids-primary-light`를 통해 350단계(기본 Blue 300)를 사용합니다.

```css
/* overrides.css */
:root {
  --ids-color-brand-100: #f3edff;
  --ids-color-brand-200: #d9c8fb;
  --ids-color-brand-300: #b79cf2;
  --ids-color-brand-350: #b79cf2;
  --ids-color-brand-400: #9370e4;
  --ids-color-brand-500: #6d28d9;
  --ids-color-brand-600: #5b21b6;
  --ids-color-brand-700: #4c1d95;
  --ids-color-brand-800: #3b1773;
  --ids-color-brand-900: #261050;
}

[data-theme="dark"] {
  --ids-primary-control: var(--ids-color-brand-500);
  --ids-primary-control-hover: var(--ids-color-brand-600);
  --ids-primary-control-pressed: var(--ids-color-brand-700);
  --ids-text-on-primary: var(--ids-color-white);
}
```

다크에서는 링크와 선택에 밝은 300을 씁니다. CSS에서 `--ids-primary`만 바꿔도 다크의 채움 버튼은 진한 파랑을 유지합니다. 위 예제처럼 버튼 배경 세 단계와 글자색을 지정하면 이 버튼에도 브랜드 색을 적용할 수 있습니다. 세 배경 모두 글자와 4.5:1 이상 대비되는 색을 고릅니다.

`Avatar`의 `primary` 배경도 브랜드 단계의 `--ids-primary-lightest`를 사용합니다. `--ids-info-lightest`를 바꿔 배경을 조정했다면 `--ids-primary-lightest`를 바꾸거나 `className`에 `background`를 지정합니다.

### 진행 상태와 브랜드 강조

진행 중·검토 중·안내 같은 상태와 진행 표시는 Info 상태 색을, 브랜드 강조는 Primary를 사용합니다. 브랜드 단계를 바꾸면 `color="primary"`를 지정한 Chip·Badge와 진행 표시만 바뀌고, Info와 진행 표시의 기본 색은 유지됩니다.

| 대상 | 적용 기준 |
| --- | --- |
| 진행 상태 문구 | `<Chip color="info">`를 사용합니다. Info 상태 색으로 표시합니다. |
| 브랜드 강조 | `color="primary"`를 지정하면 Chip과 알림 Badge에 브랜드 색이 적용됩니다. |
| `Progress`·`CircleProgress`·`SegmentedProgress` | 기본 색은 `info`이며, 브랜드 색이 필요할 때 `primary`를 지정합니다. |
| 진행 표시의 남은 구간 | 라이트 진행률 전용 `#EFEFEF`, 다크 Neutral 700(`#4F4F4F`) |

분할형에는 남은 칸의 수가 보이도록 각 빈 칸 안쪽에 1px 경계선을 추가했습니다. 남은 구간은 채운 구간과 3:1 이상 구분되도록 바꿨습니다. 기본 Info는 라이트에서 `#1062D3`, 다크에서 `#76AFFF`입니다. 다크 안내 배경은 `#222F3E`를 바탕색에 70% 섞습니다.

라이트의 완료·주의·오류는 아이콘, 진행률, 게이지 구간에 각각 `--ids-success-graphic`, `--ids-warning-graphic`, `--ids-danger-graphic`을 씁니다. 연한 배경 위 글자는 각 역할의 `-dark`를 쓰고, 채움 버튼과 채움 Chip은 기본 상태색을 유지합니다. `createThemeCss`에 상태색을 지정하면 표시색도 함께 바뀝니다. CSS로 직접 바꿀 때는 표시색과 글자색을 따로 지정할 수 있습니다. 슬라이더의 `--ids-control-border`는 바뀌지 않습니다. 고대비 모드에서는 채운 구간을 시스템 `Highlight`로 칠하고, 남은 구간은 `Canvas` 배경에 `CanvasText` 테두리를 그립니다. 원형은 남은 구간을 `CanvasText` 선으로 표시합니다.

```tsx
import { CircleDotIcon } from '@idenflu/idf-ui-react/icons';

// 진행 상태와 진행률
<Chip color="info"><CircleDotIcon />진행 중</Chip>
<Progress value={60} max={100} aria-label="파일 업로드" />

// 브랜드 강조로 유지할 때만 primary를 지정합니다.
<Chip color="primary">NEW</Chip>
<Progress value={60} max={100} color="primary" aria-label="온보딩 진행률" />
<SegmentedProgress value={3} total={5} color="primary" label="온보딩 단계" />
```

`--ids-badge-bg`·`--ids-badge-text`·`--ids-badge-fill-bg`는 `info`와 `primary`에도 그대로 적용됩니다. 진행 표시의 채움색과 남은 구간 색은 공개 변수가 아니므로 `color`로 지정합니다.

### 상태 Chip과 알림 Badge

진행 상태나 분류는 [Chip](https://idenflu.github.io/idenflu-ui/#/components/chips)으로 표시합니다. 아이콘·버튼·아바타에 알림을 붙일 때는 [Badge](https://idenflu.github.io/idenflu-ui/#/components/badge)로 대상을 감쌉니다.

```tsx
import { BellIcon, CheckCircleIcon } from '@idenflu/idf-ui-react/icons';

<Chip color="success"><CheckCircleIcon />완료</Chip>
<Badge count={unread} max={99}>
  <IconButton label={`읽지 않은 알림 ${unread}개`}><BellIcon /></IconButton>
</Badge>
<Badge dot={hasUnread}>
  <Avatar role="img" aria-label={hasUnread ? "김민수, 새 메시지 있음" : "김민수"}>김</Avatar>
</Badge>
```

- 표시만 하는 Chip은 `span`이고 Tab 순서에서 빠집니다. 버튼으로 사용하려면 `onClick`, `aria-pressed` 또는 `type`을 지정합니다. 삭제형은 삭제 버튼만 포커스를 받습니다.
- Badge의 표시는 스크린 리더가 읽지 않습니다. 알림 정보를 대상의 접근 가능한 이름에 포함하세요. 알림이 없어지면 감싼 요소는 유지하고 `count`나 `dot`과 대상의 이름을 함께 바꿉니다.
- `count`가 0 이하면 표시만 사라집니다. `max`를 넘으면 최대값 뒤에 +가 붙습니다. 개수와 `dot`을 함께 지정하면 개수가 양수일 때만 점이 보입니다.

`BadgeAnchor`와 문구를 넣은 Badge는 계속 동작하므로 기존 화면을 바꾸지 않아도 됩니다. 새로 만드는 화면에서는 [Badge로 대상을 감싸거나](https://idenflu.github.io/idenflu-ui/#/components/badge?section=badge-anchor-title) [상태 문구에 Chip을](https://idenflu.github.io/idenflu-ui/#/components/chips?section=chip-status-title) 사용하세요.

### 레이어·모션·그림자 변수

쌓임 순서는 `--ids-z-*`, 전환 시간과 곡선은 `--ids-motion-*`, 떠 있는 표면의 그림자는 `--ids-shadow-*`로 조정합니다. 기본값과 적용 대상은 [레이어·모션·그림자](../reference/react-components.md#레이어모션그림자)에 있습니다. 그림자는 테마마다 값이 다르므로 다크 값은 `[data-theme="dark"]`에 따로 지정합니다.

모달 Dialog·Drawer와 Popover·DropdownMenu·Select·Tooltip·날짜·시간 팝업은 브라우저가 지원하면 최상위 레이어에 표시되어 앱의 z-index와 관계없이 위에 놓입니다. `ToastProvider`의 알림도 이 패키지의 모달이 열려 있는 동안 그 위에 표시됩니다. z-index 변수는 Toast, 모달이 아닌 Dialog·Drawer와 Popover API를 지원하지 않는 브라우저의 팝업 순서에 적용됩니다. 앱의 고정 헤더에는 `--ids-z-sticky`를 사용하면 패키지 팝업과 Toast 아래에 놓입니다.

```css
/* overrides.css */
:root {
  --ids-z-toast: 2100; /* 앱 헤더(z-index 2000)보다 위 */
  --ids-motion-fast: 80ms;
}

[data-theme="dark"] {
  --ids-shadow-popup: 0 6px 20px rgb(0 0 0 / 48%);
}

.appHeader {
  position: sticky;
  top: 0;
  z-index: var(--ids-z-sticky);
}
```

### 앱과 영역별 모션 설정

앱의 최상위 요소나 영역에 `data-motion`을 지정합니다. 가장 가까운 설정을 따르며 생략하면 기존 전환 시간을 유지합니다. 운영체제에서 움직임 줄이기를 켜면 모션을 끕니다.

| 설정 | 짧은 전환 | 일반 전환 | 긴 전환 | 반복 로딩 표시 |
| --- | ---: | ---: | ---: | --- |
| `smooth` 부드럽게 | 120ms | 240ms | 320ms | 기본 속도 |
| `quick` 간결하게 | 60ms | 120ms | 160ms | 기본 속도 |
| `none` 없음 | 0ms | 0ms | 0ms | 정지 |

```tsx
<section data-motion="quick">
  <Progress value={65} aria-label="처리율" />
  <div data-motion="none"><RingSpinner label="조회 중" /></div>
</section>
```

표시는 즉시 갱신되며 작업 완료나 오류 알림을 생략하지 않습니다. 앱에서 만든 전환도 같은 설정을 따르려면 `--ids-motion-fast`, `--ids-motion-normal`, `--ids-motion-slow`를 사용합니다.

### Dialog·Drawer 모션

Dialog와 Drawer는 창과 모달 배경에 여닫는 모션을 함께 적용합니다. 열 때는 `--ids-motion-normal`, 닫을 때는 `--ids-motion-fast`를 사용합니다. 모션 없이 바로 여닫으려면 `motion={false}`를 지정합니다. 사용자가 동작 줄이기를 켰다면 지정하지 않아도 바로 여닫습니다.

```tsx
<Dialog motion={false} open={open} onOpenChange={setOpen}>…</Dialog>
```

닫는 모션은 화면에만 나타납니다. `onOpenChange` 호출, 포커스 복귀, 스크롤 잠금 해제는 모션을 기다리지 않습니다. 닫히는 동안에는 창을 누르거나 Tab으로 들어갈 수 없습니다. 다음 경우에는 닫는 모션 없이 바로 사라집니다.

- Safari나 Firefox처럼 닫힌 창을 최상위 레이어에 잠시 유지하는 기능을 지원하지 않는 브라우저
- `{open && <Dialog open>…</Dialog>}`처럼 닫을 때 컴포넌트를 렌더링에서 제거하는 경우

창이 사라질 때까지 내용도 그대로 두세요. `open={item !== null}`처럼 표시할 값으로 열림 상태를 정하면, 닫는 순간 내용이 비어 창이 줄어 보입니다. 열림 상태를 따로 관리하고 표시할 값은 다음에 열 때 바꿉니다.

```tsx
const [target, setTarget] = useState<Project | null>(null);
const [open, setOpen] = useState(false);
const askDelete = (project: Project) => { setTarget(project); setOpen(true); };

<Dialog open={open} onOpenChange={setOpen}>
  <DialogTitle>‘{target?.name}’ 프로젝트를 삭제할까요?</DialogTitle>
</Dialog>
```

앱에서 `[open]` 선택자로 창의 배치를 바꿨다면 `display`만 남기고 나머지 규칙은 `[open]` 밖으로 옮깁니다. `[open]`은 닫기 시작할 때 제거되므로 그 안의 규칙은 창이 사라지기 전에 풀립니다.

테스트도 모션이 끝난 뒤 확인하게 합니다. 닫은 뒤에는 약 120ms 동안 창이 보이고, 연 직후에는 창의 위치와 글자 명암비가 최종값과 다를 수 있습니다.

### Spinner 변수

`--ids-spinner-color`, `--ids-spinner-track`, `--ids-spinner-duration`은 [Spinner의 스타일](https://idenflu.github.io/idenflu-ui/#/components/spinner?section=spinner-styles-title)에 있습니다.

### DataGrid 조건부 서식

열의 `conditionalFormat`에서 행마다 색과 문구를 고릅니다. `tone`은 `danger`, `warning`, `success`, `info` 중 하나이며 상태 아이콘이 함께 표시됩니다. 색을 구분하기 어려운 사용자도 판단할 수 있게 `label`에 짧은 설명을 씁니다.

```tsx
const stock: DataGridColumn<{ stock: number | null; minimum: number }> = {
  id: "stock", header: "재고", accessor: row => row.stock, align: "end",
  conditionalFormat: ({ stock, minimum }) => {
    if (stock === null) return null;
    if (stock === 0) return { tone: "danger", label: "품절" };
    if (stock < minimum) return { tone: "warning", label: "부족" };
    return { tone: "success", label: "충분" };
  },
};
```

표와 카드 모두 `cell`로 가공한 값에 서식을 붙입니다. 서식을 생략하거나 `null` 또는 `undefined`를 반환하면 원래 표시를 유지합니다. 편집 중에는 서식을 숨기며 검색·정렬·내보내기 기준은 그대로입니다.

### Table과 DataGrid의 세로선

기본값에서 표의 위아래 경계와 행 구분선은 유지되고 좌우 외곽선은 사라집니다.
이전처럼 양옆을 닫으려면 `Table` 또는 `DataGrid`에 `showSideBorders`를 지정합니다.
`TableContainer`로 감쌀 때도 속성은 `Table`에 지정합니다.

본문에서 이웃한 열 사이에만 선을 넣으려면 `showColumnDividers`를 사용합니다.
두 속성의 기본값은 모두 `false`이며 각각 켜거나 함께 켤 수 있습니다.
고정 열 경계와 열 너비 조절선은 이 설정과 관계없이 표시됩니다.

### Button 변수

채움 버튼의 기본·호버·누름 배경은 `--ids-button-bg`, `--ids-button-bg-hover`, `--ids-button-bg-pressed`로 바꿉니다. 기본값만 바꾸면 나머지 상태는 원래 색을 유지합니다. soft는 `--ids-button-text`와 `--ids-button-tint-hover`, `--ids-button-tint-pressed`를 사용합니다. 개별 값은 같은 영역의 테마 색보다 우선합니다.

주요 동작 옆에서 옅은 배경으로 버튼 영역을 드러내려면 `variant="soft"`를 지정합니다.
Secondary는 기본형의 배경이 이미 옅어 soft도 기본형과 모양이 같습니다.
선택된 행처럼 `--ids-surface-selected`를 칠한 영역에서는 soft의 배경이 묻히므로 `variant="outline"`을 사용합니다.
아이콘만 표시할 때는 `<IconButton label="삭제" tooltip>`처럼 쓰면 이름을 툴팁으로도 표시합니다.
기존에 `tooltip`에 불리언을 넘기던 앱은 이제 값이 참일 때 이름이 표시됩니다.
툴팁을 숨기려면 생략하거나 `false`를 지정합니다.

`ButtonLink`에는 `href` 또는 라우터 링크 요소를 받는 `render` 중 하나가 필요합니다.
주소가 준비된 뒤에 링크를 렌더링하고, 화면 이동 없이 작업을 실행할 때는 `Button`을 사용합니다.

`--ids-button-*` 변수의 기본값과 상태별 적용 범위는 [Button의 스타일](https://idenflu.github.io/idenflu-ui/#/components/buttons?section=button-styles-title)에 있습니다.

`<Button color="secondary" variant="outline">`의 기본 테두리는 같은 배경에 놓인 입력창과 같은 색입니다. 이전에는 `--ids-control-border`를 사용했습니다. 이전 테두리가 필요하거나 `--ids-control-border`로 버튼 테두리를 바꾸던 앱은 해당 버튼에 `--ids-button-border: var(--ids-control-border)`를 지정합니다.

### 필드 변수

TextField·TextArea·NumberField, Select 계열, 날짜·시간 선택이 함께 읽는 `--ids-field-*` 변수의 기본값과 적용 상태는 [Text fields의 스타일](https://idenflu.github.io/idenflu-ui/#/components/text-fields?section=text-fields-styles-title)에 있습니다.

`--ids-field-label-width`는 `DescriptionList`의 왼쪽 이름 열에도 적용됩니다. 폼과 상세 정보를 감싼 요소에 한 번 지정하면 두 열의 너비가 같습니다.

이전 버전에서 `--ids-control-border`로 입력 테두리를 바꿨다면 같은 값을 `--ids-field-border`로 옮깁니다.

### Badge·Chip·Dialog 변수

변수의 기본값과 적용 상태는 각 컴포넌트 문서에 있습니다.

- `--ids-badge-*`: [Badge의 스타일](https://idenflu.github.io/idenflu-ui/#/components/badge?section=badge-styles-title)
- `--ids-chip-*`: [Chip의 스타일](https://idenflu.github.io/idenflu-ui/#/components/chips?section=chips-styles-title)
- `--ids-dialog-size`, `--ids-dialog-shadow`, 비모달 Dialog의 위치: [Dialog의 스타일](https://idenflu.github.io/idenflu-ui/#/components/dialog?section=dialog-styles-title)

### 차트 색상과 모양

차트는 개발 중이며 기본값이 바뀔 수 있습니다. `--ids-chart-*` 변수의 기본값과 막대 모서리를 `--ids-control-radius`에 연결하는 방법은 [앱에서 색과 모양 바꾸기](https://idenflu.github.io/idenflu-ui/#/components/charts?section=charts-style-title)에, 서버나 사용자가 정한 색을 `colors`로 넘기는 예제는 [Charts 문서](https://idenflu.github.io/idenflu-ui/#/components/charts)에 있습니다. 선을 잇는 방식처럼 기본 모양을 정한 이유는 [차트 설계 결정](../reference/charts.md)을 확인합니다.

차트는 자체 팔레트를 사용합니다. 버튼처럼 앱의 강조색을 따르던 첫째 계열을 유지하려면 차트를 감싼 영역에 `--ids-chart-series-1: var(--ids-primary)`를 지정합니다. 이 값은 첫째 강조 막대에도 적용됩니다. 막대만 따로 바꾸려면 `--ids-chart-bar-emphasis`를 지정합니다. 이전처럼 면을 직접 지정하려면 `--ids-chart-area`를 사용합니다.

`PieChart`는 값과 비중을 범례에 함께 표시하고, 라이트에서는 조각을 2px 벌립니다. 이전처럼 비중만 표시하고 조각을 붙이려면 `legendValues="share" sliceGap={0}`을 지정합니다. 도넛의 기본 두께는 반지름의 45%에서 30%로 바뀌었습니다. 조각 안에 긴 라벨을 쓰려면 `thickness`를 픽셀로 지정하거나 `valueLabelPlacement="outside"`로 옮깁니다. 실제 지름은 부모 너비와 라벨 배치에 따라 달라지므로 일괄 변환하지 않습니다.

파이와 도넛은 포인터를 올리면 크기를 유지하고 밝기만 바뀝니다. 클릭이나 탭, 키보드로 고른 조각만 바깥 반지름이 4px 커지고, 공간이 충분하면 양옆 간격이 각각 2px 늘어납니다. 기존 호출 코드는 그대로 쓸 수 있습니다. 포인터를 올렸을 때 확대를 확인하던 화면 검사는 선택한 뒤에 크기를 확인합니다. 조각에 1px 윤곽선이 필요하면 `bordered`를 켭니다.

표의 추이선은 `Sparkline`의 `color="series-2"`처럼 같은 계열 번호로 맞춥니다. 파이와 비율 막대의 다섯째 항목은 표에서도 `<ChartMarker marker="dash" />`로 표시합니다.

차트 밖의 `Sparkline`과 `ChartMarker`에는 차트 하나에 지정한 `colors`가 전달되지 않습니다. 여러 차트와 표에 공통으로 적용하려면 같은 영역에 `--ids-chart-series-1`부터 `--ids-chart-series-4`를 지정합니다. 개별 마커에는 `color`로 같은 CSS 변수를 넘길 수도 있습니다.

```css
.channels { --channel-web: #03998c; }
[data-theme="dark"] .channels { --channel-web: #3cc4c9; }
```

```tsx
<div className="channels">
  <LineChart colors={["var(--channel-web)"]} series={channels} {...rest} />
  <ChartMarker marker="circle" color="var(--channel-web)" /> 홈페이지
</div>
```

### 차트 모션

`BarChart`, `LineChart`, `PieChart`, `ProportionBar`, `Sparkline`은 처음 표시하거나 값을 바꿀 때 기본으로 모션을 사용합니다. 실시간으로 자주 갱신하는 차트나 표 안의 작은 추이선에는 `motion={false}`를 지정하면 바로 최종값이 표시됩니다. 운영체제에서 동작 줄이기를 켜면 이 설정이 우선합니다.

### `classNames`

`classNames`는 기본 클래스 뒤에 앱 클래스를 추가합니다. 바깥 요소는 `className`으로 지정하므로 `root` 키는 없습니다. 모든 필드가 같은 키 이름을 사용하며, 지원하지 않는 키는 TypeScript에서 오류로 표시합니다. 외형과 동작은 `variant`, `color`, `size` 같은 속성으로 지정합니다.

| 컴포넌트 | 키 | 적용 요소 |
| --- | --- | --- |
| `TextField`, `TextArea`, `NumberField`, 날짜·시간 입력, `FileUpload` | `label` | 라벨 |
| | `input` | 실제 `input`·`textarea`. 범위 입력은 두 입력 모두입니다. |
| | `helperText` · `error` | 입력 아래의 도움말 · 오류 문구 |
| `Select`, `SearchSelect`, `MultiSelect` | `label` | 라벨 |
| | `trigger` | 보이는 입력 상자. Select·MultiSelect는 트리거 버튼, SearchSelect는 검색 입력 그룹, 태그형 MultiSelect는 태그 입력 상자입니다. |
| | `popup` | 옵션 목록 팝업. 읽기 전용 태그의 전체 값 팝업에도 적용합니다. |
| | `option` | 각 옵션 |
| | `helperText` · `error` | 필드 아래의 도움말 · 오류 문구 |
| `Checkbox`, `Radio`, `Switch` | `label` · `control` · `input` · `description` | 컨트롤과 글자를 감싼 `label` · 입력과 선택 표시를 감싼 영역 · 실제 `input` · 설명 |
| `DatePicker`, `DateRangePicker`, `DateTimePicker`, `DateTimeRangePicker`, `TimePicker` | `popup` | 열린 날짜·시간 선택 팝업 |
| `DataGrid` | `toolbar` · `tools` · `search` · `selection` · `toolbarActions` | 상단 영역 · 도구 묶음 · 검색 필드 · 선택 작업 또는 그 자리 · 추가 작업 영역 |
| | `scroll` · `table` · `headerCell` · `row` · `cell` · `footer` | 스크롤 영역 · 표 · 각 열 머리글 · 각 행 또는 카드 · 고정 열을 포함한 각 본문 셀 · 하단 영역 |
| `Tabs` | `list` · `tab` · `panel` · `closeButton` · `scrollButton` · `allTabsButton` | 목록 · 각 탭 · 숨긴 패널을 포함한 각 내부 패널 · 닫기 버튼 · 이전과 다음 이동 버튼 · 전체 탭 버튼 |
| `Segmented` | `item` | 각 옵션 버튼 |
| `Tree` | `branch` · `summary` · `label` · `children` · `item` · `categoryGroup` · `categoryLabel` | 가지 · 펼침 버튼 · 버튼 이름 · 하위 목록 · 끝 항목 · 분류 그룹 · 분류 제목 |
| `FilterBar` | `fields` · `details` · `actions` | 기본 조건 · 상세 조건 · 작업 영역 |
| `CommandPalette` | `option` · `description` | 각 결과 항목 · 항목 설명 |
| `Popover`, `DropdownMenu` | `popup` | 팝업 |
| `ImageViewer` | `stage` · `image` | 이미지를 표시하는 영역 · 현재 이미지. `className`은 `dialog`에 붙습니다. |
| `CheckboxGroup`, `RadioGroup` | `label` · `helperText` · `error` | 묶음 제목인 `legend` · 항목 아래의 도움말 · 오류 문구. `className`은 `fieldset`에 붙습니다. |
| `DescriptionListItem` | `label` · `value` | 항목 이름인 `dt` · 값인 `dd`. `className`은 둘을 감싼 `div`에 붙습니다. |
| `Slider` | `label` · `input` | 라벨 · 실제 range `input`. `label`이 없으면 `className`도 `input`에 붙습니다. |
| `TransferList` | `label` · `list` · `item` · `helperText` · `error` | 묶음 제목인 `legend` · 항목이 스크롤되는 두 영역 · 각 항목 · 목록 아래의 도움말 · 오류 문구. `className`은 `fieldset`에 붙습니다. |
| `RichTextEditor` | `label` · `toolbar` · `input` · `helperText` · `error` | 라벨 · 읽기 전용이 아닐 때의 서식 도구 모음 · 글을 쓰는 본문 영역 · 편집기 아래의 도움말 · 오류 문구. `className`은 바깥 `div`에 붙습니다. |
| `KanbanBoard` | `column` · `card` | 제목과 카드 목록을 포함한 열 · 카드인 `li` |
| `GanttChart` | `row` · `name` · `bar` | 작업 행 · 이름과 기간이 있는 셀 · 기간 막대 |
| `BarChart`, `LineChart`, `PieChart` | `legend` · `plot` · `tooltip` | 계열이나 항목 이름 · 포커스를 받는 그림 영역 · 가리키거나 고른 항목의 값 |
| `ProportionBar` | `legend` · `plot` · `tooltip` | 구간 이름 · 막대와 기호가 있는 영역 · 가리키거나 누른 구간의 값 |

```tsx
<TextField
  label="이름"
  className="custom-field"
  classNames={{ label: 'custom-label', input: 'custom-input', helperText: 'custom-helper' }}
/>

<Select
  label="팀"
  options={options}
  className="custom-field"
  classNames={{ trigger: 'custom-trigger', popup: 'custom-popup', option: 'custom-option' }}
/>
```

`classNames.trigger`나 `classNames.popup`에 지정한 CSS 변수는 그 요소와 하위 요소에 상속되고, 같은 Select의 다른 부분에는 적용되지 않습니다. `trigger`에 지정한 `--ids-control-radius`·`--ids-focus`·`--ids-field-*`는 입력 상자와 그 안에서 같은 변수를 읽는 검색 입력에 적용됩니다. `popup`에 지정하면 `--ids-control-radius`는 팝업 모서리와 팝업 안 검색창에, `--ids-field-*`·`--ids-focus`는 팝업 안 검색창에 적용되고, `--ids-focus`는 선택 값 목록의 포커스 표시에도 적용됩니다. `popup`의 `--ids-field-bg`는 팝업 전체 배경을 바꾸지 않습니다. 팝업 배경은 `--ids-surface-raised`를 유지합니다. 크기 변수 `--ids-control-base-height`는 컴포넌트 루트에서 계산하므로 `className`이나 상위 영역에 지정합니다. `--_ids-`로 시작하는 변수와 `.ids*` 클래스의 내부 구조는 구현용이며 공개 계약이 아닙니다.

### 화면 조정 CSS 복사

문서 상단 **화면 조정 → CSS 복사**에서 받은 CSS를 패키지 스타일 뒤에 적용합니다. 모서리는 `--ids-control-radius`, Primary를 바꾼 테마의 포커스는 `--ids-focus`입니다. 채움 버튼은 `--ids-primary-control`과 상태별 `-hover`·`-pressed`, `--ids-text-on-primary`를 사용합니다. Badge와 Chip은 `--ids-primary-tint`·`--ids-primary-tint-text`로 옅은 배경과 글자를, `--ids-primary-fill-text`로 채움 위 글자를 정합니다. Info와 Danger도 각 역할에 맞는 변수를 씁니다.

Canvas를 바꿔 입력 테두리나 호버 테두리와 배경의 대비가 3:1(반올림 전)보다 낮아지면 Neutral 단계에서 보정합니다. 기본 테두리는 배경에서 멀어지는 쪽으로 처음 3:1에 닿는 단계로 옮기고, 호버 테두리는 거기서 같은 쪽으로 세 단계 떨어진 단계를 씁니다. 예를 들어 라이트 Canvas `#F5F5F5`에서는 Neutral 450(2.82:1)을 Neutral 500(3.25:1)으로, 호버를 Neutral 650으로 바꿉니다. 기본 Canvas와 두 테두리 모두 3:1을 넘는 Canvas는 패키지 값을 그대로 씁니다. 이 보정은 테마별로 적용하고, `--ids-border-field`·`--ids-border-field-hover`로 내보내므로 앱의 `--ids-field-border`·`--ids-field-border-hover`, DataGrid 필터 행과 셀 편집기의 테두리가 우선합니다.

```css
:root {
  --ids-font-size-base: 16px;
  --ids-line-height-base: 24px;
  --ids-space-unit: 5px;
  --ids-control-base-height: 42px;
  --ids-control-radius: 4px;
}
```

이전 변수 이름에서 옮기는 방법은 [CSS 변수 전환](../migrations/css-variables.md)을 확인합니다. 문서의 화면 조정 UI와 개인 저장값은 재사용 React 컴포넌트 패키지에 포함되지 않습니다. 실제 데이터 조회·서버 저장·파일 전송·예약 동작은 앱에서 연결합니다.

### Grid 분기점

`--ids-grid-breakpoint-sm`부터 `--ids-grid-breakpoint-xl`까지의 기본값은 [Grid의 스타일](https://idenflu.github.io/idenflu-ui/#/components/grid?section=grid-styles-title)에, 앱 전체나 일부 영역의 기준을 바꾸는 예제와 값을 지정하는 규칙은 [Customization의 Grid 분기점](https://idenflu.github.io/idenflu-ui/#/customization?section=customization-grid-title)에 있습니다. 기존 코드는 [Grid 전환 안내](../migrations/grid.md)를 따라 옮깁니다.

## 캔버스와 차트에서 토큰 읽기

캔버스나 차트 라이브러리처럼 CSS 변수를 바로 읽기 어려운 코드는 `@idenflu/idf-ui-react/tokens.json`에서 `styles.css`와 같은 색상, 간격, 글자, 컨트롤 크기, 그림자, 모션과 레이어 기본값을 읽습니다. 앱의 라이트·다크 테마에 맞춰 캔버스 범례를 그리는 전체 예제는 [문서 사이트의 캔버스와 차트의 토큰](https://idenflu.github.io/idenflu-ui/#/installation?section=installation-tokens-title)에 있습니다.

```ts
import tokens from '@idenflu/idf-ui-react/tokens.json' with { type: 'json' };

const theme = canvas.closest('[data-theme]')?.getAttribute('data-theme') === 'dark' ? 'dark' : 'light';
context.fillStyle = tokens.color['--ids-text'][theme].value; // 테마별 본문 색
const gap = tokens.space['--ids-space-02'][theme].value; // px 숫자
```

Node의 ESM에서는 `with { type: 'json' }`가 필요하고 CommonJS는 `require('@idenflu/idf-ui-react/tokens.json')`로 읽습니다. 번들러는 import 속성 없이도 읽을 수 있습니다. TypeScript에서는 `resolveJsonModule`을 켜면 토큰 이름과 값의 형식이 추론됩니다. JSON은 이 파일을 불러온 코드의 번들에만 포함되며, 패키지 진입점과 `styles.css`는 JSON을 참조하지 않습니다.

### 파일 구조

| 필드 | 내용 |
| --- | --- |
| `schemaVersion` | 형식 버전. 현재 `2`입니다. 필드를 추가하면 유지하고, 필드 이름이나 값 형식을 바꾸거나 제거하면 올립니다. |
| `themes` | 테마 이름과 적용 위치. `light`는 `:root`와 `[data-theme="light"]`, `dark`는 `[data-theme="dark"]`입니다. |
| `units` | `dimension` 값의 단위 `px`, `duration` 값의 단위 `ms`와 rem을 계산한 루트 글자 크기 `16` |
| `color` | `colors.css`의 원시 팔레트(`--ids-color-*`)와 의미 색, 이를 그대로 가리키는 `--ids-control-*` 색 |
| `space` | `--ids-space-unit`과 `--ids-space-01`~`--ids-space-20` |
| `typography` | 글꼴, 굵기, 글자 크기와 행간 토큰 |
| `control` | 컨트롤의 기준 높이 `--ids-control-base-height`와 모서리 `--ids-control-radius` |
| `elevation` | 떠 있는 표면의 그림자 `--ids-shadow-*` |
| `motion` | 전환 시간 `--ids-motion-fast`·`--ids-motion-normal`·`--ids-motion-slow`와 곡선 `--ids-motion-easing*` |
| `layer` | 쌓임 순서 `--ids-z-*` |
| `control.sizes` | `sm`·`md`·`lg` 각각의 높이 `height`와 좌우 여백 `paddingInline` |
| `<토큰>.type` | `color`, `dimension`, `number`, `fontFamily`, `duration`, `easing`, `shadow` 중 하나 |
| `<토큰>.light`, `<토큰>.dark` | 그 테마의 `value`, `css`, `references` |

비공개 `--_ids-*` 변수는 포함하지 않습니다.

### 이름, 단위와 계산식

- 토큰은 CSS 변수 이름 그대로 찾습니다. `tokens.color['--ids-primary']`와 `var(--ids-primary)`가 같은 토큰입니다.
- 불투명한 색은 `#RRGGBB`, 투명도가 있는 색은 `rgba(r, g, b, a)`입니다. `color-mix()` 결과는 채널을 8비트로 반올림합니다.
- `dimension`은 px 숫자입니다. rem은 브라우저 기본 글자 크기 16px로 계산하므로 사용자가 브라우저의 기본 글자 크기를 바꾸면 화면의 값과 달라질 수 있습니다.
- `number`는 행간 비율, 굵기와 z-index처럼 단위가 없는 값이며 소수점 여섯째 자리까지 기록합니다. `fontFamily`는 캔버스의 `font`에 그대로 쓸 수 있는 CSS 글꼴 목록입니다.
- `duration`은 ms 숫자입니다. `easing`은 `ease-in-out` 같은 키워드나 `cubic-bezier(a, b, c, d)` 문자열입니다.
- `shadow`는 그림자 층의 배열이며 층마다 `inset`, `offsetX`, `offsetY`, `blur`, `spread`(px 숫자)와 `color`를 담습니다. 그림자가 없으면 빈 배열입니다.
- 작은 컨트롤의 높이는 `tokens.control.sizes.sm.height[theme].value`로 읽습니다. 좌우 여백도 `paddingInline`에서 같은 방식으로 읽습니다.
- `value`는 별칭(`var()`)과 `calc()`, `min()`, `max()`, `clamp()`, sRGB의 `color-mix()`, `rgb()`를 계산한 결과입니다. `css`는 원본 식, `references`는 계산에 쓰인 토큰을 참조 순서대로 모두 담습니다.
- 계산할 수 없는 식은 값을 추측하지 않고 `value`를 `null`로, 이유를 `reason`에 남깁니다. 이때는 `css`를 화면의 계산값과 함께 사용합니다.

### 기본값과 앱의 재정의

`value`는 `styles.css`만 불러온 앱의 기본값입니다. `references`가 빈 토큰은 CSS에 값이 직접 선언된 입력이고, 나머지는 그 입력에서 계산한 값입니다. 앱이 토큰 자체나 `references`에 있는 토큰을 재정의하면 화면의 값이 JSON과 달라집니다. 예를 들어 [브랜드 색](#브랜드-색)을 바꾸면 `--ids-primary`의 값이, `--ids-space-unit`을 바꾸면 모든 `--ids-space-*` 값이, `--ids-control-base-height`를 바꾸면 `control.sizes`의 크기별 `height`가 바뀝니다. 그리는 코드에도 같은 재정의를 적용하거나, DOM이 있는 화면이라면 `getComputedStyle`로 계산값을 읽습니다.

Figma 변수와의 동기화는 실제로 사용할 Figma 라이브러리와 관리 주체를 확인한 뒤 결정합니다. 그 전까지 `tokens.json`은 Figma 변수나 다른 토큰 도구의 형식으로 변환하지 않습니다.
