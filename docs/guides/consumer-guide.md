# React 프로젝트에 적용하기

컴포넌트는 `@idenflu/idf-ui-react` 패키지로 제공합니다. 앱 진입점에서 `@idenflu/idf-ui-react/styles.css`를 불러옵니다. [패키지 설치](../../packages/react/README.md) · [`@idenflu/mono-react`에서 전환](../../packages/react/README.md#idenflumono-react에서-전환) · [컴포넌트 API](../reference/react-components.md)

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

## CodeBlock 구문 강조

`highlight`의 기본값은 `"default"`입니다. idenflu ui 문서처럼 차분한 색상은 `"subtle"`, 키워드와 함수 이름을 선명하게 강조할 때는 `"vivid"`를 사용합니다. `highlight={false}`로 끄거나 지원하지 않는 언어를 지정하면 단색으로 표시합니다. 복사 버튼은 화면에 표시된 코드를 서식 없이 복사합니다.

```tsx
import { CodeBlock, CodeBlockHighlightContext } from '@idenflu/idf-ui-react';

export function Examples() {
  return (
    <CodeBlockHighlightContext.Provider value="subtle">
      <CodeBlock language="ts" code="const size: number = 16;" copy />
      <CodeBlock language="json" code='{"size":16}' format="pretty" highlight="vivid" />
    </CodeBlockHighlightContext.Provider>
  );
}
```

여러 예제에 같은 스타일을 지정하려면 위처럼 `CodeBlockHighlightContext.Provider`로 묶습니다. 각 블록에 지정한 `highlight`가 우선합니다.

`language`는 대소문자를 구분하지 않습니다. TSX, JSX, TypeScript(ts), JavaScript(js), HTML, CSS, SCSS, JSON, XML, YAML(yml), Markdown(md), SQL, GraphQL(gql), Shell(bash, sh), Dockerfile, Python(py), Java, C, C++(cpp), C#(cs), Go, Rust, PHP, Ruby, Swift, Kotlin, Dart를 지원합니다.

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

## 테마와 스타일 조정

앱 CSS는 패키지 스타일 다음에 불러옵니다. 패키지 규칙과 우선순위가 같으면 뒤에 불러온 앱 규칙이 적용되므로 `!important`나 `.ids*` 내부 클래스 선택자가 필요하지 않습니다. `normalize.css`를 사용한다면 `styles.css`보다 먼저 불러옵니다.

```tsx
import '@idenflu/idf-ui-react/styles.css';
import './overrides.css'; // 앱 CSS는 항상 마지막
```

다크 테마는 문서 루트나 다크로 표시할 영역에 `data-theme="dark"`를 지정합니다. 앱이 테마 선택과 저장을 관리하며 CSS는 함께 배포하는 폰트·아이콘을 상대 경로로 참조합니다. 테마마다 다른 값은 `[data-theme="dark"]`에 지정합니다.

### 다크 테마 적용

`styles.css`는 `data-theme="dark"`가 있는 요소와 그 하위 요소에 다크 색상을 사용합니다. `<html>`에 지정하면 화면 전체, 패널이나 미리보기 영역에 지정하면 그 영역만 다크가 됩니다. 속성이 없거나 다른 값이면 라이트 색상을 사용합니다. 다크 영역 안에 `data-theme="light"`로 라이트 영역을 다시 두는 중첩은 지원하지 않습니다.

운영체제 설정(`prefers-color-scheme`)은 CSS가 직접 따르지 않습니다. 아래 스크립트처럼 앱이 기본값과 저장한 선택을 정해 속성에 반영하므로 테마를 바꾸는 경로가 하나로 유지되고, 스크립트와 앱 코드도 현재 테마를 같은 속성에서 읽습니다.

패키지 CSS는 `color-scheme`을 지정하지 않습니다. 패키지 목록·팝업의 스크롤바와 앱의 기본 폼 컨트롤 같은 브라우저 UI가 테마와 맞도록 앱 CSS에서 같은 조건으로 지정합니다. `[data-theme="dark"]`로 지정하면 일부 영역에만 다크를 적용해도 그 영역의 브라우저 UI가 함께 바뀝니다.

```css
/* app.css: styles.css 다음에 불러옵니다. */
:root {
  color-scheme: light;
}

[data-theme="dark"] {
  color-scheme: dark;
}
```

첫 화면부터 저장한 테마를 표시하려면 `index.html`의 `<head>`에서 스타일보다 먼저 속성을 지정합니다. React가 렌더링한 뒤 지정하면 라이트 화면이 잠깐 보입니다. 스크립트에서 `colorScheme`도 함께 지정하면 CSS를 불러오기 전의 빈 화면도 테마 배경을 따릅니다.

```html
<script>
  (() => {
    let theme = null;
    try { theme = localStorage.getItem('theme'); } catch {}
    if (theme !== 'light' && theme !== 'dark') {
      theme = matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
    }
    document.documentElement.dataset.theme = theme;
    document.documentElement.style.colorScheme = theme;
  })();
</script>
```

테마를 바꿀 때도 같은 두 값을 갱신하고 선택을 저장합니다. 저장한 선택이 없는 동안 운영체제 설정이 바뀌는 것도 따르려면 `matchMedia`의 변경을 구독합니다.

```ts
export function applyTheme(theme: 'light' | 'dark') {
  const root = document.documentElement;
  root.dataset.theme = theme;
  root.style.colorScheme = theme;
  try { localStorage.setItem('theme', theme); } catch {}
}

const system = matchMedia('(prefers-color-scheme: dark)');
system.addEventListener('change', event => {
  let saved = null;
  try { saved = localStorage.getItem('theme'); } catch {}
  if (saved === 'light' || saved === 'dark') return;
  const theme = event.matches ? 'dark' : 'light';
  document.documentElement.dataset.theme = theme;
  document.documentElement.style.colorScheme = theme;
});
```

#### 다크 영역의 변수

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
| `--control-radius` | `0` | Button·IconButton·ButtonGroup, TextField·TextArea·NumberField, Select 계열과 팝업, 날짜·시간 선택, Pagination의 모서리 |
| `--focus` | 라이트 `#1062D3`, 다크 `#7FABEE` | 위 컨트롤과 Tree·Table·List의 키보드 포커스 링. 오류 상태의 입력은 `--border-danger` 링을 유지합니다. |
| `--control-base-height` | `36px` | `md` 높이. `sm`은 4px 낮고 `lg`는 4px 높습니다. 컴포넌트 루트나 상위 영역에 지정합니다. |
| `--font-size-base` · `--line-height-base` · `--space-unit` · `--font-family-body` | `0.875rem`(14px) · `1.375rem`(22px) · `0.25rem` · Pretendard Variable | 글자 크기·행간·간격 단위·글꼴. 본문·캡션·컨트롤·제목의 글자 크기와 행간이 앞의 두 값에서 계산되므로 `:root`에 길이 단위로 지정합니다. 일부 영역만 바꿀 때는 `--font-size-body`·`--line-height-body` 같은 역할 변수를 그 영역에 지정합니다. |

포커스 링은 `:focus-visible`일 때 표시합니다. Button은 채움색과 링이 같아도 구분되도록 링 안쪽에 `--canvas` 색 선을 그립니다. 강제 색상 모드에서는 Button·TextField·Select 계열 모두 `--focus` 대신 시스템 `Highlight` 색의 2px 외곽선을 표시합니다.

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

### 레이어·모션·그림자 변수

쌓임 순서는 `--z-*`, 전환 시간과 곡선은 `--motion-*`, 떠 있는 표면의 그림자는 `--shadow-*`로 조정합니다. 기본값과 적용 대상은 [레이어·모션·그림자](../reference/react-components.md#레이어모션그림자)에 있습니다. 그림자는 테마마다 값이 다르므로 다크 값은 `[data-theme="dark"]`에 따로 지정합니다.

모달 Dialog·Drawer와 Popover·DropdownMenu·Select·Tooltip·날짜·시간 팝업은 브라우저가 지원하면 최상위 레이어에 표시되어 앱의 z-index와 관계없이 위에 놓입니다. z-index 변수는 Toast, 모달이 아닌 Dialog·Drawer와 Popover API를 지원하지 않는 브라우저의 팝업 순서에 적용됩니다. 앱의 고정 헤더에는 `--z-sticky`를 사용하면 패키지 팝업과 Toast 아래에 놓입니다.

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

### Button 변수

| 변수 | 기본값 | 적용 상태 |
| --- | --- | --- |
| `--button-bg` | `color`별 채움색: `--primary` · `--secondary` · `--danger` | `variant="default"`의 기본 배경 |
| `--button-bg-hover` · `--button-bg-pressed` | `color`별 호버·눌림 채움색 | default의 호버·눌림 배경. 다크 테마 primary는 채움색을 밝게 섞은 값을 사용합니다. |
| `--button-text` | default는 `--text-on-color`(secondary는 `--text`), outline·ghost는 `color`의 글자색 | 모든 variant의 레이블. 채움 버튼 안의 inverse `Spinner`도 레이블 색을 따릅니다. |
| `--button-text-pressed` | `--button-text`, 없으면 `color`의 눌림 글자색 | 눌린 레이블 |
| `--button-border` | `--border-accent` · `--control-border` · `--border-danger` | outline 테두리 |
| `--button-tint-hover` · `--button-tint-pressed` | `color`별 옅은 배경 | outline의 호버·눌림 배경. ghost는 72% 농도로 표시합니다. |

`--button-bg`만 바꾸면 호버·눌림은 `color`의 기본값을 유지하므로 세 값을 함께 지정합니다. 상위 영역에 지정하면 영역 안의 모든 `color`와 `IconButton`에 적용되므로, 특정 버튼만 바꿀 때는 `className`에 지정합니다. 비활성 버튼은 변수와 관계없이 모든 variant의 레이블을 `--text-disabled`로 표시합니다. 배경은 default만 `--surface-disabled`이고 outline·ghost는 투명하며, 테두리는 outline만 `--border-disabled`로 표시합니다. `ButtonGroup` 안의 버튼은 그룹 배경을 사용하며 `--button-text`만 따릅니다.

### 필드 변수

TextField·TextArea·NumberField, Select·SearchSelect·MultiSelect, 날짜·시간 선택의 입력 영역이 같은 변수를 읽습니다.

| 변수 | 기본값 | 적용 상태 |
| --- | --- | --- |
| `--field-bg` | `--surface-raised` | 기본형의 입력 영역 배경. `variant="fill"`은 포커스할 때 이 배경을 사용합니다. Select 옵션 목록 팝업 전체의 배경은 `--surface-raised`를 유지하고, 팝업 안 검색창의 입력 영역에만 적용합니다. |
| `--field-fill-bg` | `--surface` | `variant="fill"`의 기본·호버 배경 |
| `--field-border` | `--control-border` | 기본형의 기본 테두리. fill은 기본 테두리가 투명합니다. |
| `--field-border-hover` | `--control-border-hover` | 호버 테두리(기본형·fill) |
| `--field-text` | `--text` | 입력값과 Select 선택값의 글자색 |
| `--field-label-width` | `120px` | `labelPosition="left"`의 라벨 열 너비 |

포커스하면 테두리 대신 `--focus` 링을 표시합니다. 오류는 `--border-danger`, 비활성은 `--surface-disabled`·`--border-disabled`·`--text-disabled`, 읽기 전용 값은 `--text-readonly`를 유지해 상태를 구분합니다. 앞뒤 내용이나 지우기·비밀번호 버튼이 있는 TextField는 입력을 감싼 그룹이 테두리와 배경을 그립니다. 필드 변수는 `className`이나 상위 영역에 지정합니다. 모든 필드의 `className`은 라벨·입력·문구를 감싼 바깥 요소에 붙습니다.

### Badge·Chip·Dialog 변수

Button·필드와 같이 패키지는 아래 변수를 선언하지 않고 기본값과 함께 읽기만 합니다. 요소의 `className`에 지정하면 그 컴포넌트에, 상위 요소에 지정하면 영역 안의 모든 `color`에 적용됩니다.

| 변수 | 기본값 | 적용 상태 |
| --- | --- | --- |
| `--badge-bg` · `--badge-text` | `color`별 옅은 배경과 글자색 | `variant="default"` 배지 |
| `--badge-fill-bg` | `color`별 채움색 | `variant="fill"`과 `dot`. 글자는 `--text-on-color`입니다. |
| `--chip-background` · `--chip-text` | `color`별 배경·글자색 | 선택하지 않은 칩 |
| `--chip-border` · `--chip-border-hover` | `color`별 테두리·호버 테두리 | 선택하지 않은 칩의 1px 테두리 |
| `--chip-pressed-background` | `color`별 채움색. neutral은 `--primary-lightest` | 선택한 칩(`aria-pressed="true"`)의 배경과 테두리 |
| `--chip-padding-inline` · `--chip-font-size` | `--space-02` · 본문보다 1px 작은 글자 | 크기별 좌우 여백과 글자 크기의 기준 |
| `--dialog-size` | 없음(내용 너비) | `size`를 지정하지 않은 Dialog의 너비. `size`에 숫자를 지정하면 이 변수를 Dialog에 씁니다. `sm`·`md`·`lg`는 이 변수보다 우선합니다. |
| `--dialog-shadow` | `--shadow-dialog` | Dialog 그림자 |

비활성 칩은 변수와 관계없이 `--surface-disabled`·`--border-disabled`·`--text-disabled`로 표시하고, 선택한 neutral 칩은 `--primary` 테두리와 글자를 유지합니다. 숫자 `size`로 연 Dialog의 너비는 그 안에서 연 다른 Dialog에 전해지지 않습니다.

```css
/* 상태 배지 영역: 이 안의 default 배지만 바뀝니다. */
.statusSummary {
  --badge-bg: var(--surface-raised);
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

### `classNames`

`classNames`는 기본 클래스 뒤에 앱 클래스를 추가합니다. 바깥 요소는 모든 필드에서 `className`으로 지정하므로 `root` 키는 없습니다. 모든 필드가 같은 키 이름을 사용하며, 지원하지 않는 키는 TypeScript에서 오류로 표시합니다. 외형과 동작은 `variant`, `color`, `size` 같은 속성으로 지정합니다.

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
| `Slider` | `label` · `input` | 라벨 · 실제 range `input`. `label`이 없으면 `className`도 `input`에 붙습니다. |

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

문서 상단 **화면 조정 → CSS 복사**는 위 표와 같은 변수로 현재 설정을 내보냅니다. 모서리는 `--control-radius`, Primary를 바꾼 테마의 포커스는 `--focus`, 채움 버튼은 `--button-bg`·`--button-bg-hover`·`--button-bg-pressed`·`--button-text`를 사용합니다. 복사한 CSS를 패키지 스타일 뒤에 적용합니다.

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

## 스타일 적용 범위

패키지는 CSS 진입점 두 개를 제공합니다.

- `styles.css`는 컴포넌트 스타일, 공통 색상·간격·레이어 변수, 폰트를 제공합니다.
- `normalize.css`는 브라우저 기본 스타일의 차이를 줄이는 선택 사항입니다. 사용하려면 `styles.css`보다 먼저 불러옵니다.

`base.css`, `tokens.css`, `fields.css`, `theme.css`, `reset.css`는 0.18.0에서 제거했습니다. 이 경로를 불러오던 앱은 import를 지우고, `reset.css`가 정하던 문서 글꼴·여백·링크 기본값이 필요하면 앱 CSS에 둡니다. 대체 방법은 [제거한 스타일](../development/deprecated-styles.md)을 확인합니다.

문서 사이트는 전역 초기화와 문서 전용 레이아웃을 별도로 합칩니다. 패키지 소비 앱에는 문서 사이트 CSS를 가져오지 않습니다.
