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

## 테마와 스타일 조정

앱 CSS는 패키지 스타일 다음에 불러옵니다. 패키지 규칙과 우선순위가 같으면 뒤에 불러온 앱 규칙이 적용되므로 `!important`나 `.ids*` 내부 클래스 선택자가 필요하지 않습니다.

```tsx
import '@idenflu/idf-ui-react/styles.css';
import './overrides.css'; // 앱 CSS는 항상 마지막
```

다크 테마의 적용 범위, `color-scheme`, 첫 화면부터 저장한 테마를 표시하는 초기화 스크립트는 [문서 사이트의 테마 설정](https://idenflu.github.io/idenflu-ui/#/installation?section=installation-theme-title)을 따릅니다. 테마마다 다른 변수 값은 `[data-theme="dark"]`에 지정합니다.

### 다크 영역의 변수

다크 색상 변수와 이를 참조하는 `--text-accent`·`--border-accent`·`--border-danger`·`--control-*` 색 변수는 다크 영역마다 다시 선언합니다. `:root[data-theme="dark"]`에 지정한 값은 `<html>` 전체가 다크일 때만 적용되므로 일부 영역의 다크에도 적용하려면 `[data-theme="dark"]`에 지정합니다. `:root`에만 지정한 색 변수는 다크 영역 안에서 패키지의 다크 값으로 바뀝니다.

### 적용 범위

공개 CSS 변수는 CSS 상속을 따릅니다. 패키지는 아래 표의 공개 변수를 컴포넌트 요소에 선언하지 않고 기본값과 함께 읽기만 합니다. 따라서 가장 가까운 요소에 지정한 값이 적용되고, 지정한 범위 밖의 컴포넌트는 영향을 받지 않습니다.

| 범위 | 지정 위치 | 예 |
| --- | --- | --- |
| 앱 전체 | `:root`, `[data-theme="dark"]` | 모서리·포커스 색 통일 |
| 특정 영역 | 상위 요소의 클래스 | 필터 영역의 컨트롤 높이 축소 |
| 개별 컴포넌트 | `className` | 강조 버튼 하나의 배경 |
| 내부 요소 | `classNames`의 각 키 | Select 트리거만 다른 모서리 |

```css
/* overrides.css: styles.css 다음에 불러옵니다. */
:root {
  --control-radius: 4px;
  --focus: #6d28d9;
}

[data-theme="dark"] {
  --focus: #c4b5fd;
}

/* 영역: 이 요소 안의 컨트롤만 바뀝니다. */
.compactFilter {
  --control-base-height: 32px;
}

/* 개별 Button: <Button className="brandButton"> */
.brandButton {
  --button-bg: #6d28d9;
  --button-bg-hover: #5b21b6;
  --button-bg-pressed: #4c1d95;
  --button-text: #ffffff;
}

/* 필드: <TextField className="noteField"> */
.noteField {
  --field-bg: #f5f3ff;
  --field-border: #8b5cf6;
  --field-border-hover: #6d28d9;
}

/* 내부 요소: <Select classNames={{ trigger: 'teamTrigger' }}> */
.teamTrigger {
  --control-radius: 12px;
}
```

### 공통 변수

| 변수 | 기본값 | 적용 대상 |
| --- | --- | --- |
| `--control-radius` | `0` | Card, Button·IconButton·ButtonGroup, TextField·TextArea·NumberField, Select 계열과 팝업, 날짜·시간 선택, Pagination, FileUpload 드롭 영역, Splitter 손잡이, Table 외곽, Tooltip과 차트 툴팁, Alert·Toast, CodeBlock·Slides, Stepper 번호와 SegmentedProgress 각 구간의 모서리. 차트의 막대는 [`--chart-bar-radius`](#차트-색상과-모양)로 따로 바꿉니다. |
| `--focus` | 라이트 `#1062D3`, 다크 `#7FABEE` | 버튼·입력·선택 컨트롤과 Tree·Table·List의 키보드 포커스 링. 오류 상태의 입력은 `--border-danger` 링을 유지합니다. |
| `--control-base-height` | `36px` | `md` 높이. `sm`은 4px 낮고 `lg`는 4px 높습니다. 컴포넌트 루트나 상위 영역에 지정합니다. |
| `--font-size-base` · `--line-height-base` · `--space-unit` · `--font-family-body` | `0.875rem`(14px) · `1.375rem`(22px) · `0.25rem` · Pretendard Variable | 글자 크기·행간·간격 단위·글꼴. 본문·캡션·컨트롤·제목의 글자 크기와 행간이 앞의 두 값에서 계산되므로 `:root`에 길이 단위로 지정합니다. 일부 영역만 바꿀 때는 `--font-size-body`·`--line-height-body` 같은 역할 변수를 그 영역에 지정합니다. |

`Card`의 `shape` 속성과 `.idsCard-rounded` 클래스는 제거했습니다. 기존 코드에서 `shape`를 지우면 기본 카드와 `<Card variant="fill">` 모두 `--control-radius`를 따릅니다. 특정 카드의 모서리를 고정하려면 기존 `rounded`에는 `style={{ borderRadius: 8 }}`, `square`에는 `style={{ borderRadius: 0 }}`을 사용합니다.

포커스 링은 `:focus-visible`일 때 표시합니다. Button은 채움색과 링이 같아도 구분되도록 링 안쪽에 `--canvas` 색 선을 그립니다. 강제 색상 모드에서는 Button·TextField·Select 계열 모두 `--focus` 대신 시스템 `Highlight` 색의 2px 외곽선을 표시합니다.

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

`Heading`의 `sm`, `md`, `lg`는 각각 `title`, `heading`, `page-title` 역할을 사용합니다. `Text`는 `body`, `Caption`은 `caption`을 사용합니다. 기본 설정에서 `--font-size-page-title`과 `--line-height-page-title`은 각각 24px과 32px입니다. 두 값은 기준 글자 크기와 행간에 각각 10px을 더해 계산합니다.

앱 전체의 기준값은 `:root`에서 조정합니다. 특정 영역만 바꾸려면 해당 영역에 역할별 변수 쌍을 지정합니다. 같은 역할을 공유하는 컴포넌트도 함께 바뀝니다. [본문 크기를 쓰는 요소](#본문-크기를-쓰는-요소)를 확인하세요.

```css
.order-summary {
  --font-size-page-title: 1.375rem;
  --line-height-page-title: 1.875rem;
}
```

### 본문 크기를 쓰는 요소

다음 요소는 앱의 글자 크기를 물려받지 않고 `Table`, `Alert`, `Text`와 같은 `--font-size-body`(14px)와 `--line-height-body`(22px)를 사용합니다. 본문을 16px로 표시하는 앱에서도 같은 크기로 보이므로 목록이나 메뉴를 앱 본문에 맞추려면 변수를 바꿉니다.

| 컴포넌트 | 본문 크기를 쓰는 부분 |
| --- | --- |
| `List`, `SelectableList` | 항목 |
| `Accordion` | 제목과 내용 |
| `Card` | `CardDescription` |
| `Stepper` | 단계 이름 |
| `DataState` | 조회한 항목 |
| `DropdownMenu` | 메뉴 항목 |
| `Select`, `SearchSelect`, `MultiSelect` | 옵션 이름과 `renderOption`으로 그린 내용 |

```css
/* 앱 전체: 캡션과 제목도 같은 비율로 바뀝니다. */
:root {
  --font-size-base: 1rem;
  --line-height-base: 1.5rem;
}

/* 한 영역의 목록과 메뉴만 바꿉니다. */
.wide-list {
  --font-size-body: 1rem;
  --line-height-body: 1.5rem;
}
```

`List`, `SelectableList`, `Accordion`은 `className`에 `font-size`와 `line-height`를 지정해도 됩니다. 항목이 그 값을 물려받습니다.

`DialogContent`, `DrawerContent`, `Popover`의 내용은 앱의 글자 크기를 그대로 물려받습니다. 앱이 문단, 폼, 표를 자유롭게 넣는 영역이라 패키지가 크기를 정하면 같은 문단이 페이지와 창 안에서 다르게 보이기 때문입니다. 창 안의 글자도 패키지 본문에 맞추려면 `<Text as="p">`를 쓰거나 내용에 아래 규칙을 지정합니다.

```css
/* <DialogContent className="dialog-body"> */
.dialog-body {
  font-size: var(--font-size-body);
  line-height: var(--line-height-body);
}
```

### 브랜드 색

Primary 버튼·링크, 포커스 링, 선택한 행·옵션의 배경은 브랜드 단계 `--color-brand-100`~`--color-brand-900`에서 계산합니다. 기본값은 같은 번호의 Blue 단계입니다. `:root`에서 이 단계를 바꾸면 라이트·다크의 `--primary` 계열, `--focus`, `--surface-selected`가 함께 바뀌고, 다크 영역에도 적용됩니다. Info 상태 색은 Blue 단계를 유지합니다.

```css
/* overrides.css */
:root {
  --color-brand-100: #f3edff;
  --color-brand-200: #d9c8fb;
  --color-brand-300: #b79cf2;
  --color-brand-400: #9370e4;
  --color-brand-500: #6d28d9;
  --color-brand-600: #5b21b6;
  --color-brand-700: #4c1d95;
  --color-brand-800: #3b1773;
  --color-brand-900: #261050;
}
```

라이트는 500을, 다크는 300을 채움색으로 쓰고 다크의 옅은 배경은 700~900에서 가져오므로 아홉 단계를 모두 지정합니다. 라이트 500과 다크 300은 그 위의 `--text-on-color`와 4.5:1 이상 대비되는 색을 고릅니다. 이전처럼 `--color-blue-*`를 바꾸면 Info 색까지 함께 바뀝니다.

`Avatar`의 `primary` 배경도 브랜드 단계의 `--primary-lightest`를 사용합니다. `--info-lightest`를 바꿔 배경을 조정했다면 `--primary-lightest`를 바꾸거나 `className`에 `background`를 지정합니다.

### 진행 상태와 브랜드 강조

진행 중·검토 중·안내 같은 상태와 진행 표시는 Info 상태 색을, 브랜드 강조는 Primary를 사용합니다. 브랜드 단계를 바꾸면 `color="primary"`를 지정한 Chip·Badge와 진행 표시만 바뀌고, Info와 진행 표시의 기본 색은 Blue 단계를 유지합니다. 기본 브랜드는 Blue이므로 기본 테마의 화면 색은 그대로입니다.

| 대상 | 적용 기준 |
| --- | --- |
| 진행 상태 문구 | `<Chip color="info">`를 사용합니다. 기본 배경은 `--info-lightest`, 글자는 `--info`입니다. |
| 브랜드 강조 | `color="primary"`를 지정하면 Chip과 알림 Badge에 브랜드 색이 적용됩니다. |
| `Progress`·`CircleProgress`·`SegmentedProgress` | 기본 색은 `info`이며, 브랜드 색이 필요할 때 `primary`를 지정합니다. |
| 진행 표시의 남은 구간 | 라이트 Neutral 200(`#CFCFCF`), 다크 Neutral 700(`#4F4F4F`) |

분할형에는 남은 칸의 수가 보이도록 각 빈 칸 안쪽에 1px 경계선을 추가했습니다. 남은 구간은 채운 구간과 3:1 이상 구분되도록 바꿨습니다. 기본 Info 채움과의 대비는 라이트 2.82:1에서 3.63:1, 다크 2.27:1에서 3.50:1로 올라갑니다. 채운 구간은 화면 배경과 라이트 5.66:1, 다크 7.19:1을 유지합니다. 슬라이더의 `--control-border`는 바뀌지 않습니다. 고대비 모드에서는 채운 구간을 시스템 `Highlight`로 칠하고, 남은 구간은 `Canvas` 배경에 `CanvasText` 테두리를 그립니다. 원형은 남은 구간을 `CanvasText` 선으로 표시합니다.

```tsx
// 진행 상태와 진행률
<Chip color="info"><Icon name="circle-dot" />진행 중</Chip>
<Progress value={60} max={100} aria-label="파일 업로드" />

// 브랜드 강조로 유지할 때만 primary를 지정합니다.
<Chip color="primary">NEW</Chip>
<Progress value={60} max={100} color="primary" aria-label="온보딩 진행률" />
<SegmentedProgress value={3} total={5} color="primary" label="온보딩 단계" />
```

`--badge-bg`·`--badge-text`·`--badge-fill-bg`는 `info`와 `primary`에도 그대로 적용됩니다. 진행 표시의 채움색과 남은 구간 색은 공개 변수가 아니므로 `color`로 지정합니다.

### 상태 Chip과 알림 Badge

진행 상태나 분류는 [Chip](https://idenflu.github.io/idenflu-ui/#/components/chips)으로 표시합니다. 아이콘·버튼·아바타에 알림을 붙일 때는 [Badge](https://idenflu.github.io/idenflu-ui/#/components/badge)로 대상을 감쌉니다.

```tsx
<Chip color="success"><Icon name="check-circle" />완료</Chip>
<Badge count={unread} max={99}>
  <IconButton label={`읽지 않은 알림 ${unread}개`}><Icon name="bell" /></IconButton>
</Badge>
<Badge dot={hasUnread}>
  <Avatar role="img" aria-label={hasUnread ? "김민수, 새 메시지 있음" : "김민수"}>김</Avatar>
</Badge>
```

- 표시만 하는 Chip은 `span`이고 Tab 순서에서 빠집니다. 버튼으로 사용하려면 `onClick`, `aria-pressed` 또는 `type`을 지정합니다. 삭제형은 삭제 버튼만 포커스를 받습니다.
- Badge의 표시는 스크린 리더가 읽지 않습니다. 알림 정보를 대상의 접근 가능한 이름에 포함하세요. 알림이 없어지면 감싼 요소는 유지하고 `count`나 `dot`과 대상의 이름을 함께 바꿉니다.
- `count`가 0 이하면 표시만 사라집니다. `max`를 넘으면 최대값 뒤에 +가 붙습니다. 개수와 `dot`을 함께 지정하면 개수가 양수일 때만 점이 보입니다.

기존 화면을 업데이트할 때는 [알림 배지 전환](https://idenflu.github.io/idenflu-ui/#/migration?section=badge-compat-title)과 [상태 문구 전환](https://idenflu.github.io/idenflu-ui/#/migration?section=chip-migration-title)을 참고하세요.

### 레이어·모션·그림자 변수

쌓임 순서는 `--z-*`, 전환 시간과 곡선은 `--motion-*`, 떠 있는 표면의 그림자는 `--shadow-*`로 조정합니다. 기본값과 적용 대상은 [레이어·모션·그림자](../reference/react-components.md#레이어모션그림자)에 있습니다. 그림자는 테마마다 값이 다르므로 다크 값은 `[data-theme="dark"]`에 따로 지정합니다.

모달 Dialog·Drawer와 Popover·DropdownMenu·Select·Tooltip·날짜·시간 팝업은 브라우저가 지원하면 최상위 레이어에 표시되어 앱의 z-index와 관계없이 위에 놓입니다. `ToastProvider`의 알림도 이 패키지의 모달이 열려 있는 동안 그 위에 표시됩니다. z-index 변수는 Toast, 모달이 아닌 Dialog·Drawer와 Popover API를 지원하지 않는 브라우저의 팝업 순서에 적용됩니다. 앱의 고정 헤더에는 `--z-sticky`를 사용하면 패키지 팝업과 Toast 아래에 놓입니다.

```css
/* overrides.css */
:root {
  --z-toast: 2100; /* 앱 헤더(z-index 2000)보다 위 */
  --motion-fast: 80ms;
}

[data-theme="dark"] {
  --shadow-popup: 0 6px 20px rgb(0 0 0 / 48%);
}

.appHeader {
  position: sticky;
  top: 0;
  z-index: var(--z-sticky);
}
```

### Dialog·Drawer 모션

Dialog와 Drawer는 창과 모달 배경에 여닫는 모션을 함께 적용합니다. 열 때는 `--motion-normal`, 닫을 때는 `--motion-fast`를 사용합니다. 모션 없이 바로 여닫으려면 `motion={false}`를 지정합니다. 사용자가 동작 줄이기를 켰다면 지정하지 않아도 바로 여닫습니다.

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

| 변수 | 기본값 | 적용 대상 |
| --- | --- | --- |
| `--spinner-color` | primary는 `--border-accent`, neutral은 `--border-dark`, inverse는 `--text-on-color`, inherit은 `currentColor` | 링의 호, 도트와 막대 |
| `--spinner-track` | `--border-subtle`. inverse와 inherit은 표시 색의 불투명도를 각각 30%, 25%로 낮춥니다. | ring과 dual의 배경 원 |
| `--spinner-duration` | `1000ms` | 한 주기 시간. 양수인 `speed`를 지정하면 해당 값이 우선합니다. |

### Table과 DataGrid의 세로선

기본값에서 표의 위아래 경계와 행 구분선은 유지되고 좌우 외곽선은 사라집니다.
이전처럼 양옆을 닫으려면 `Table` 또는 `DataGrid`에 `showSideBorders`를 지정합니다.
`TableContainer`로 감쌀 때도 속성은 `Table`에 지정합니다.

본문에서 이웃한 열 사이에만 선을 넣으려면 `showColumnDividers`를 사용합니다.
두 속성의 기본값은 모두 `false`이며 각각 켜거나 함께 켤 수 있습니다.
고정 열 경계와 열 너비 조절선은 이 설정과 관계없이 표시됩니다.

### Button 변수

주요 동작 옆에서 옅은 배경으로 버튼 영역을 드러내려면 `variant="soft"`를 지정합니다.
Secondary는 기본형의 배경이 이미 옅어 soft도 기본형과 모양이 같습니다.
선택된 행처럼 `--surface-selected`를 칠한 영역에서는 soft의 배경이 묻히므로 `variant="outline"`을 사용합니다.
아이콘만 표시할 때는 `<IconButton label="삭제" tooltip>`처럼 쓰면 이름을 툴팁으로도 표시합니다.
기존에 `tooltip`에 불리언을 넘기던 앱은 이제 값이 참일 때 이름이 표시됩니다.
툴팁을 숨기려면 생략하거나 `false`를 지정합니다.

`ButtonLink`에는 `href` 또는 라우터 링크 요소를 받는 `render` 중 하나가 필요합니다.
주소가 준비된 뒤에 링크를 렌더링하고, 화면 이동 없이 작업을 실행할 때는 `Button`을 사용합니다.

| 변수 | 기본값 | 적용 상태 |
| --- | --- | --- |
| `--button-bg` | `color`별 채움색: `--primary` · `--secondary` · `--danger` | `variant="default"`의 기본 배경 |
| `--button-bg-hover` · `--button-bg-pressed` | `color`별 호버·눌림 채움색 | default의 호버·눌림 배경. 다크 테마 primary는 채움색을 밝게 섞은 값을 사용합니다. |
| `--button-text` | default는 `--text-on-color`(secondary는 `--text`), soft는 글자 대비를 높인 계열색(secondary는 `--text`), outline·ghost는 `color`의 글자색 | 모든 variant의 레이블. 채움 버튼 안의 inverse `Spinner`도 레이블 색을 따릅니다. |
| `--button-text-pressed` | `--button-text`, 없으면 `color`의 눌림 글자색 | 눌린 레이블 |
| `--button-border` | primary `--border-accent`, secondary 입력창 기본 테두리와 같은 색(라이트 `#939393`, 다크 `#797979`), danger `--border-danger` | outline 테두리 |
| `--button-tint-hover` · `--button-tint-pressed` | `color`별 옅은 배경 | soft와 outline의 호버·눌림 배경. soft는 호버 배경에 `--surface-raised`를 섞어 기본 배경을 만들며, secondary는 `--button-tint-hover`를 지정하지 않으면 `--secondary`를 씁니다. ghost는 72% 농도로 표시합니다. |

`--button-bg`만 바꾸면 호버·눌림은 `color`의 기본값을 유지하므로 세 값을 함께 지정합니다. 상위 영역에 지정하면 영역 안의 모든 `color`와 `IconButton`에 적용되므로, 특정 버튼만 바꿀 때는 `className`에 지정합니다.

비활성 상태에서는 모든 외형의 글자색이 `--text-disabled`입니다. 배경은 default가 `--surface-disabled`, soft가 이보다 옅은 색이며 outline·ghost는 투명합니다. outline의 테두리는 `--border-disabled`입니다. `ButtonGroup` 안에서는 그룹이 배경과 경계를 함께 정하고 개별 버튼의 글자색을 유지합니다.

`<Button color="secondary" variant="outline">`의 기본 테두리는 같은 배경에 놓인 입력창과 같습니다. 라이트의 흰 화면은 Neutral 450(`#939393`), 채움 카드와 DataGrid 필터 행은 Neutral 500(`#888888`), 다크는 Neutral 550(`#797979`)입니다. 이전 기본값은 `--control-border`(라이트 `#B7B7B7`, 다크 `#6B6B6B`)였습니다. `--button-border`와 `--field-border`는 서로 영향을 주지 않으므로, 한쪽만 바꾸면 다른 쪽은 기본값을 유지합니다. 이전 테두리가 필요하거나 `--control-border`로 버튼 테두리를 바꾸던 앱은 해당 버튼에 다음과 같이 지정합니다.

```css
/* <Button color="secondary" variant="outline" className="quietButton"> */
.quietButton {
  --button-border: var(--control-border);
}
```

### 필드 변수

TextField·TextArea·NumberField, Select·SearchSelect·MultiSelect, 날짜·시간 선택의 입력 영역이 같은 변수를 읽습니다.

| 변수 | 기본값 | 적용 상태 |
| --- | --- | --- |
| `--field-bg` | `--surface-raised` | 기본형의 입력 영역 배경. `variant="fill"`은 포커스할 때 이 배경을 사용합니다. Select 옵션 목록 팝업 전체의 배경은 `--surface-raised`를 유지하고, 팝업 안 검색창의 입력 영역에만 적용합니다. |
| `--field-fill-bg` | `--surface` | `variant="fill"`의 기본·호버 배경 |
| `--field-border` | 라이트 Neutral 450(`#939393`), DataGrid 필터 행 Neutral 500(`#888888`), 다크 Neutral 550(`#797979`) | 기본형의 기본 테두리. 필드 바깥 배경과 3:1 이상 대비됩니다. fill은 기본 테두리가 투명합니다. |
| `--field-border-hover` | 라이트 Neutral 600(`#6B6B6B`), 다크 Neutral 400(`#9F9F9F`) | 호버 테두리(기본형·fill) |
| `--field-text` | `--text` | 입력값과 Select 선택값의 글자색 |
| `--field-label-width` | `120px` | `labelPosition="left"`의 라벨 열 너비 |

필드 테두리의 기본값은 secondary 외곽선 버튼과 같고, 슬라이더가 쓰는 `--control-border`, 진행 표시의 남은 구간 색과 별개입니다. 라이트의 채움 카드와 DataGrid 필터 행은 회색 배경에 맞춰 필드 테두리 색을 자동으로 조정합니다. 앱이 직접 만든 `--surface` 영역에 필드를 두면 그 영역에 `--field-border: var(--color-neutral-500)`을 지정합니다. 같은 영역의 secondary 외곽선 버튼도 맞추려면 `--button-border`에 같은 값을 지정합니다. 라이트 `#F5F5F5`에서 3.25:1, 다크 화면·카드에서 4.1:1 이상입니다. 이전 버전에서 `--control-border`로 입력 테두리를 바꿨다면 같은 값을 `--field-border`로 옮깁니다.

포커스하면 테두리 대신 `--focus` 링을 표시합니다. 오류는 `--border-danger`, 비활성은 `--surface-disabled`·`--border-disabled`·`--text-disabled`, 읽기 전용 값은 `--text-readonly`를 유지해 상태를 구분합니다. 앞뒤 내용이나 지우기·비밀번호 버튼이 있는 TextField는 입력을 감싼 그룹이 테두리와 배경을 그립니다. 필드 변수는 `className`이나 상위 영역에 지정합니다. 모든 필드의 `className`은 라벨·입력·문구를 감싼 바깥 요소에 붙습니다.

### Badge·Chip·Dialog 변수

Button·필드와 같이 패키지는 아래 변수를 선언하지 않고 기본값과 함께 읽기만 합니다. 요소의 `className`에 지정하면 그 컴포넌트에, 상위 요소에 지정하면 영역 안의 모든 `color`에 적용됩니다.

| 변수 | 기본값 | 적용 상태 |
| --- | --- | --- |
| `--badge-bg` · `--badge-text` | `color`별 옅은 배경과 글자색. `info`는 `--info-lightest`·`--info`, `primary`는 `--primary-lightest`·`--text-accent` | `variant="default"` 배지 |
| `--badge-fill-bg` | `color`별 채움색. `info`는 `--info`, `primary`는 `--primary` | `variant="fill"`, `dot`과 대상 위의 `count`. 글자는 `--text-on-color`입니다. |
| `--chip-background` · `--chip-text` | `color`와 `variant`별 배경·글자색. `soft`는 연한 배경, `outline`은 투명, `fill`은 채움색과 `--text-on-color` | 읽기 전용 칩과 선택하지 않은 칩 |
| `--chip-border` · `--chip-border-hover` | `color`별 테두리·호버 테두리. `soft`와 `fill`의 테두리는 투명 | 읽기 전용 칩과 선택하지 않은 칩의 1px 테두리. 호버 테두리는 버튼 칩에만 적용 |
| `--chip-pressed-background` | `color`별 채움색. neutral은 `--primary-lightest` | 선택한 칩(`aria-pressed="true"`)의 배경과 테두리 |
| `--chip-padding-inline` · `--chip-font-size` | `--space-02` · 본문보다 1px 작은 글자 | 크기별 좌우 여백과 글자 크기의 기준 |
| `--dialog-size` | 없음(내용 너비) | `size`를 지정하지 않은 Dialog의 너비. `size`에 숫자를 지정하면 이 변수를 Dialog에 씁니다. `sm`·`md`·`lg`는 이 변수보다 우선합니다. |
| `--dialog-shadow` | `--shadow-dialog` | Dialog 그림자 |

비활성 칩은 변수와 관계없이 `--surface-disabled`·`--border-disabled`·`--text-disabled`로 표시하고, 선택한 neutral 칩은 `--primary` 테두리와 글자를 유지합니다. 숫자 `size`로 연 Dialog의 너비는 그 안에서 연 다른 Dialog에 전해지지 않습니다.

```css
/* 상태 칩 영역: 이 안의 칩 배경이 바뀝니다. */
.statusSummary {
  --chip-background: var(--surface-raised);
}

/* 필터 칩 영역 */
.filterChips {
  --chip-border: var(--border-strong);
  --chip-border-hover: var(--text-secondary);
}

/* 설정 화면의 크기 없는 Dialog 너비 */
.settingsPage {
  --dialog-size: 560px;
}
```

`modal={false}`로 연 Dialog도 모달처럼 화면 가운데에 표시합니다. 다른 위치에 두려면 `top`이나 `bottom`을 지정합니다. 이때 세로 가운데 정렬은 적용하지 않습니다. 예를 들어 오른쪽 아래에는 다음과 같이 둡니다.

```css
.help-dialog {
  inset: auto 24px 24px auto;
  margin: 0;
}
```

### 차트 색상과 모양

`LineChart`와 `Sparkline`은 기본적으로 점을 직선으로 잇습니다. 추세는 `curve="smooth"`, 다음 기록까지 값이 유지되는 재고는 `curve="step"`으로 표현할 수 있습니다. [선을 잇는 방식](../reference/charts.md#선을-잇는-방식)에 따라 모양이 바뀌어도 결측 구간은 끊기고, 마커와 툴팁에는 관측값이 표시됩니다.

`BarChart`, `LineChart`, `Sparkline`, `ProportionBar`는 개발 중이며 기본값이 바뀔 수 있습니다. 패키지는 아래 변수를 선언하지 않고 기본값과 함께 읽기만 합니다. 차트의 `className`이나 `style`에 지정하면 그 차트에, 상위 영역에 지정하면 영역 안의 모든 차트에 적용됩니다. 계열에 직접 지정한 `color`, 차트의 `colors`, 가장 가까운 영역의 변수, 기본값 순으로 적용합니다.

| 변수 | 기본값 | 적용 대상 |
| --- | --- | --- |
| `--chart-bar-emphasis` | `--primary` | `BarChart`에서 강조하는 첫째 계열의 막대 |
| `--chart-bar-muted` | 라이트 `#8495AD`, 다크 `#667791`. `bordered`이면 `--secondary` | `BarChart`에서 비교하는 계열(`tone="muted"`)의 막대 |
| `--chart-bar-border` | `--text-muted` | `BarChart`에 `bordered`를 지정했을 때의 1px 테두리 |
| `--chart-bar-radius` | `0` | 막대의 값 쪽 모서리와 `ProportionBar` 구간의 모서리. `--control-radius`를 바꿔도 그대로입니다. |
| `--chart-series-1` | `--primary` | `LineChart`·`ProportionBar`의 첫째 계열과 `Sparkline` |
| `--chart-series-2` | 초록. 라이트 `#109D7B`, 다크 `#12B382` | 둘째 계열. `BarChart`에서는 강조하는 둘째 계열이며 셋째와 넷째도 같습니다. |
| `--chart-series-3` | 주황. 라이트 `#D8621A`, 다크 `#E07A2C` | 셋째 계열 |
| `--chart-series-4` | 보라. 라이트 `#A67AD6`, 다크 `#AE5ECF` | 넷째 계열 |
| `--chart-line-width` | `2px` | `LineChart`·`Sparkline`의 선. 강조한 계열은 1px 굵게, 나머지는 75% 굵기로 그립니다. |
| `--chart-area` | 라이트 `--primary-lightest`, 다크 `--primary` 20% | `LineChart`·`Sparkline`의 `area` 채움 |
| `--chart-grid` | `--border-subtle` | 보조 눈금. `transparent`로 숨길 수 있습니다. |
| `--chart-baseline` | `--border-strong` | 0 기준선 |
| `--chart-reference` | `--text-secondary` | `referenceLine`의 선과 이름 |
| `--chart-selection` | `--surface-selected` | `BarChart`에서 고른 항목의 배경 |
| `--chart-surface` | `--surface-raised` | 숫자와 마커의 가장자리, 집계 중인 막대의 빗금 사이. 차트를 카드가 아닌 배경에 놓을 때 그 배경색을 지정합니다. |

막대와 선은 놓이는 배경과 3:1 이상으로 대비되는 색을 라이트와 다크에 각각 지정합니다. 강제 색상에서는 변수와 관계없이 시스템 색으로 표시합니다. 둘째부터 넷째 계열과 비교 막대는 `--primary`나 중립색을 바꿔도 그대로입니다. `--primary`를 초록, 주황이나 보라로 바꾼 앱은 비슷한 색의 계열 변수도 함께 바꿉니다.

```css
/* 운영 현황 영역 안의 모든 차트에 적용합니다. */
.operations {
  --chart-bar-emphasis: #0d8a80;
  --chart-bar-radius: 4px;
}

/* 카드가 아닌 화면 배경에 놓은 차트 */
.pageChart {
  --chart-surface: var(--canvas);
}
```

차트 툴팁의 모서리는 `--control-radius`를 따르지만 막대는 따르지 않습니다. 카드나 버튼에 맞춘 8–12px을 막대에 쓰면 얇은 막대의 끝이 반원이 되어 값의 위치를 읽기 어렵습니다. 막대를 둥글게 하려면 `--chart-bar-radius`에 2–4px을 지정합니다. 앱의 공통 모서리가 4px 이하이면 두 값을 연결해 함께 바꿀 수 있습니다.

```css
:root {
  --control-radius: 4px;
  --chart-bar-radius: var(--control-radius);
}
```

`:root`에서 연결한 값은 일부 영역에서만 바꾼 `--control-radius`를 따라가지 않습니다. 그 영역에는 `--chart-bar-radius`도 함께 지정합니다.

서버에서 받은 색이나 사용자가 고른 색은 `BarChart`, `LineChart`, `ProportionBar`의 `colors`에 목록으로 넘깁니다. 배열 하나는 두 테마에 같이 쓰고, `{ light, dark }`는 테마마다 나눠 씁니다. 목록이 짧거나 비어 있으면 나머지 계열은 변수나 기본값을 쓰고, 다섯째 색부터는 쓰지 않습니다. `BarChart`의 비교 계열(`tone="muted"`)은 목록에서 자리를 차지하지 않습니다.

```tsx
<LineChart
  colors={{ light: ["#03998c", "#862d58"], dark: ["#3cc4c9", "#d73f6b"] }}
  series={channels}
  {...rest}
/>
```

차트 밖의 표나 목록에 놓은 `ChartMarker`에는 `colors`가 전달되지 않습니다. 배열 하나를 쓴다면 같은 색을 `color`로 넘깁니다. 테마마다 색이 다르면 앱에서 CSS 변수를 만들어 양쪽에 같은 `var()`를 넘깁니다.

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
| `Checkbox`, `Radio`, `Switch` | `label` · `input` · `description` | 컨트롤과 글자를 감싼 `label` · 실제 `input` · 설명 |
| `CheckboxGroup`, `RadioGroup` | `label` · `helperText` · `error` | 묶음 제목인 `legend` · 항목 아래의 도움말 · 오류 문구. `className`은 `fieldset`에 붙습니다. |
| `Slider` | `label` · `input` | 라벨 · 실제 range `input`. `label`이 없으면 `className`도 `input`에 붙습니다. |
| `BarChart`, `LineChart` | `legend` · `plot` · `tooltip` | 계열 이름 · 포커스를 받는 그림 영역 · 가리키거나 고른 항목의 값 |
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

`classNames.trigger`나 `classNames.popup`에 지정한 CSS 변수는 그 요소와 하위 요소에 상속되고, 같은 Select의 다른 부분에는 적용되지 않습니다. `trigger`에 지정한 `--control-radius`·`--focus`·`--field-*`는 입력 상자와 그 안에서 같은 변수를 읽는 검색 입력에 적용됩니다. `popup`에 지정하면 `--control-radius`는 팝업 모서리와 팝업 안 검색창에, `--field-*`·`--focus`는 팝업 안 검색창에 적용되고, `--focus`는 선택 값 목록의 포커스 표시에도 적용됩니다. `popup`의 `--field-bg`는 팝업 전체 배경을 바꾸지 않습니다. 팝업 배경은 `--surface-raised`를 유지합니다. 크기 변수 `--control-base-height`는 컴포넌트 루트에서 계산하므로 `className`이나 상위 영역에 지정합니다. `--_`로 시작하는 변수와 `.ids*` 클래스의 내부 구조는 구현용이며 공개 계약이 아닙니다.

### 화면 조정 CSS 복사

문서 상단 **화면 조정 → CSS 복사**는 위 표와 같은 변수로 현재 설정을 내보냅니다. 모서리는 `--control-radius`, Primary를 바꾼 테마의 포커스는 `--focus`, 채움 버튼은 `--button-bg`·`--button-bg-hover`·`--button-bg-pressed`·`--button-text`를 사용합니다. Primary나 Info를 바꾸면 그 색의 Badge 배경과 글자를 `--badge-bg`·`--badge-text`·`--text-on-color`로 함께 보정합니다. 복사한 CSS를 패키지 스타일 뒤에 적용합니다.

Canvas를 바꿔 입력 테두리나 호버 테두리와 배경의 대비가 3:1(반올림 전)보다 낮아지면 Neutral 단계에서 보정합니다. 기본 테두리는 배경에서 멀어지는 쪽으로 처음 3:1에 닿는 단계로 옮기고, 호버 테두리는 거기서 같은 쪽으로 세 단계 떨어진 단계를 씁니다. 예를 들어 라이트 Canvas `#F5F5F5`에서는 Neutral 450(2.82:1)을 Neutral 500(3.25:1)으로, 호버를 Neutral 650으로 바꿉니다. 기본 Canvas와 두 테두리 모두 3:1을 넘는 Canvas는 패키지 값을 그대로 씁니다. 이 보정은 테마별로 적용하고, 패키지 내부 단계 `--_field-border`·`--_field-border-hover`로 내보내므로 앱의 `--field-border`·`--field-border-hover`, DataGrid 필터 행과 셀 편집기의 테두리가 우선합니다. 내부 단계는 공개 계약이 아니므로 패키지를 올린 뒤에는 CSS를 다시 복사합니다.

```css
:root {
  --font-size-base: 16px;
  --line-height-base: 24px;
  --space-unit: 5px;
  --control-base-height: 42px;
  --control-radius: 4px;
}
```

이전 변수 이름에서 옮기는 방법은 [CSS 변수 전환](../migrations/css-variables.md)을 확인합니다. 문서의 화면 조정 UI와 개인 저장값은 재사용 React 컴포넌트 패키지에 포함되지 않습니다. 실제 데이터 조회·서버 저장·파일 전송·예약 동작은 앱에서 연결합니다.

### Grid 분기점

각 Grid 컨테이너는 안쪽 여백과 테두리를 제외한 콘텐츠 너비로 열 수와 자식의 칸 수를 함께 정합니다. xs는 0으로 고정합니다. 앱 전체에는 `:root`, 일부 영역에는 상위 요소의 클래스에 다음 변수를 지정합니다.

| 공개 변수 | 기본값 | 루트 글꼴 16px 기준 |
| --- | --- | --- |
| `--grid-breakpoint-sm` | 26rem | 416px |
| `--grid-breakpoint-md` | 40rem | 640px |
| `--grid-breakpoint-lg` | 60rem | 960px |
| `--grid-breakpoint-xl` | 80rem | 1280px |

```css
:root {
  --grid-breakpoint-lg: 64rem;
}

.compactGrid {
  --grid-breakpoint-sm: 320px;
}
```

양의 px 또는 rem 값을 지정합니다. 지원하지 않는 값은 해당 구간의 기본값으로 대체합니다. 계산한 너비가 sm부터 xl까지 엄격히 증가하지 않으면 네 구간 모두 기본값을 적용합니다. rem을 사용하면 루트 글꼴 크기를 따라 기준이 바뀝니다.

[Customization 예제](https://idenflu.github.io/idenflu-ui/#/customization?section=customization-grid-title)와 [기존 Grid 전환 안내](../migrations/grid.md)를 참고하세요.

## 캔버스와 차트에서 토큰 읽기

캔버스나 차트 라이브러리처럼 CSS 변수를 바로 읽기 어려운 코드는 `@idenflu/idf-ui-react/tokens.json`에서 `styles.css`와 같은 색상, 간격, 글자, 컨트롤 크기, 그림자, 모션과 레이어 기본값을 읽습니다. 앱의 라이트·다크 테마에 맞춰 캔버스 범례를 그리는 전체 예제는 [문서 사이트의 캔버스와 차트의 토큰](https://idenflu.github.io/idenflu-ui/#/installation?section=installation-tokens-title)에 있습니다.

```ts
import tokens from '@idenflu/idf-ui-react/tokens.json' with { type: 'json' };

const theme = canvas.closest('[data-theme="dark"]') ? 'dark' : 'light';
context.fillStyle = tokens.color['--text'][theme].value; // 테마별 본문 색
const gap = tokens.space['--space-02'][theme].value; // px 숫자
```

Node의 ESM에서는 `with { type: 'json' }`가 필요하고 CommonJS는 `require('@idenflu/idf-ui-react/tokens.json')`로 읽습니다. 번들러는 import 속성 없이도 읽을 수 있습니다. TypeScript에서는 `resolveJsonModule`을 켜면 토큰 이름과 값의 형식이 추론됩니다. JSON은 이 파일을 불러온 코드의 번들에만 포함되며, 패키지 진입점과 `styles.css`는 JSON을 참조하지 않습니다.

### 파일 구조

| 필드 | 내용 |
| --- | --- |
| `schemaVersion` | 형식 버전. 현재 `1`입니다. 필드를 추가하면 유지하고, 필드 이름이나 값 형식을 바꾸거나 제거하면 올립니다. |
| `themes` | 테마 이름과 적용 위치. `light`는 `:root`, `dark`는 `[data-theme="dark"]`입니다. |
| `units` | `dimension` 값의 단위 `px`, `duration` 값의 단위 `ms`와 rem을 계산한 루트 글자 크기 `16` |
| `color` | `colors.css`의 원시 팔레트(`--color-*`)와 의미 색, 이를 그대로 가리키는 `--control-*` 색 |
| `space` | `--space-unit`과 `--space-01`~`--space-20` |
| `typography` | 글꼴, 굵기, 글자 크기와 행간 토큰 |
| `control` | 컨트롤의 기준 높이 `--control-base-height`와 모서리 `--control-radius` |
| `elevation` | 떠 있는 표면의 그림자 `--shadow-*` |
| `motion` | 전환 시간 `--motion-fast`·`--motion-normal`·`--motion-slow`와 곡선 `--motion-easing*` |
| `layer` | 쌓임 순서 `--z-*` |
| `scoped` | 루트가 아닌 컴포넌트 선택자에서 계산되는 값. 크기별 `--control-height`, `--control-padding-inline` |
| `<토큰>.type` | `color`, `dimension`, `number`, `fontFamily`, `duration`, `easing`, `shadow` 중 하나 |
| `<토큰>.light`, `<토큰>.dark` | 그 테마의 `value`, `css`, `references` |
| `scoped.<토큰>.variants` | 선택자마다 `selector`, 컴포넌트 클래스 `component`, `data-*` 상태 `state`와 테마별 `light`, `dark` |

비공개 `--_*` 변수는 포함하지 않습니다.

### 이름, 단위와 계산식

- 토큰은 CSS 변수 이름 그대로 찾습니다. `tokens.color['--primary']`와 `var(--primary)`가 같은 토큰입니다.
- 불투명한 색은 `#RRGGBB`, 투명도가 있는 색은 `rgba(r, g, b, a)`입니다. `color-mix()` 결과는 채널을 8비트로 반올림합니다.
- `dimension`은 px 숫자입니다. rem은 브라우저 기본 글자 크기 16px로 계산하므로 사용자가 브라우저의 기본 글자 크기를 바꾸면 화면의 값과 달라질 수 있습니다.
- `number`는 행간 비율, 굵기와 z-index처럼 단위가 없는 값이며 소수점 여섯째 자리까지 기록합니다. `fontFamily`는 캔버스의 `font`에 그대로 쓸 수 있는 CSS 글꼴 목록입니다.
- `duration`은 ms 숫자입니다. `easing`은 `ease-in-out` 같은 키워드나 `cubic-bezier(a, b, c, d)` 문자열입니다.
- `shadow`는 그림자 층의 배열이며 층마다 `inset`, `offsetX`, `offsetY`, `blur`, `spread`(px 숫자)와 `color`를 담습니다. 그림자가 없으면 빈 배열입니다.
- `scoped` 값은 그 선택자가 붙은 요소에서만 계산됩니다. 예를 들어 `--control-height`는 `.idsControl[data-size="sm"]`처럼 크기를 지정한 컨트롤에 있고 루트에는 없습니다.
- `value`는 별칭(`var()`)과 `calc()`, `min()`, `max()`, `clamp()`, sRGB의 `color-mix()`, `rgb()`를 계산한 결과입니다. `css`는 원본 식, `references`는 계산에 쓰인 토큰을 참조 순서대로 모두 담습니다.
- 계산할 수 없는 식은 값을 추측하지 않고 `value`를 `null`로, 이유를 `reason`에 남깁니다. 이때는 `css`를 화면의 계산값과 함께 사용합니다.

### 기본값과 앱의 재정의

`value`는 `styles.css`만 불러온 앱의 기본값입니다. `references`가 빈 토큰은 CSS에 값이 직접 선언된 입력이고, 나머지는 그 입력에서 계산한 값입니다. 앱이 토큰 자체나 `references`에 있는 토큰을 재정의하면 화면의 값이 JSON과 달라집니다. 예를 들어 [브랜드 색](#브랜드-색)을 바꾸면 `--primary`의 값이, `--space-unit`을 바꾸면 모든 `--space-*` 값이, `--control-base-height`를 바꾸면 `scoped`의 크기별 `--control-height`가 바뀝니다. 그리는 코드에도 같은 재정의를 적용하거나, DOM이 있는 화면이라면 `getComputedStyle`로 계산값을 읽습니다.

Figma 변수와의 동기화는 실제로 사용할 Figma 라이브러리와 관리 주체를 확인한 뒤 결정합니다. 그 전까지 `tokens.json`은 Figma 변수나 다른 토큰 도구의 형식으로 변환하지 않습니다.
