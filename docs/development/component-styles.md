# React 컴포넌트 클래스와 CSS

`packages/react/src/components/`에서 새 컴포넌트를 만들거나 기존 컴포넌트의 클래스, CSS 변수, 선택자, 상태 표현을 바꿀 때 따릅니다. Button은 색상과 외형 조합, TextField는 내부 슬롯과 상태 선택자, Alert는 두 패턴을 함께 쓰는 예시입니다.

## 기준 적용

- **현행 기준** · [공개 범위](#공개-범위)부터 [변경 확인](#변경-확인)까지는 새로 쓰거나 고치는 모든 코드에 지금 적용합니다.
- **아직 전환하지 않은 코드** · 기준과 다른 코드는 위반이며 선례로 삼지 않습니다. 스타일 검사의 예외 목록에 파일, 이유, 해결할 이슈를 적고, 해결하면 같은 변경에서 항목을 지웁니다. 새 위반은 예외로 등록해 통과시키지 않습니다.
- **전환 완료 기준** · [문서 끝의 목표](#전환-완료-기준)는 [#238](https://github.com/idenflu/idenflu-ui/issues/238)의 전환을 마쳤는지 판정합니다. 지금 모두 통과한다는 뜻이 아닙니다.

## 공개 범위

앱이 의존할 수 있는 것은 아래 항목뿐입니다. `.ids*` 클래스는 Table을 포함해 모두 내부용이며, 사용자 문서와 예제에서 선택자로 안내하지 않습니다.

| 공개 | 내부 |
| --- | --- |
| 컴포넌트 속성, `className`, `classNames` | `.ids*` 클래스 |
| 문서에 적은 `aria-*`와 `data-*` | 측정·가상 스크롤·애니메이션용 속성과 DOM 순서 |
| `--ids-*` 변수 | `--_ids-*` 변수 |

앱은 자기 클래스에 상태를 붙여 씁니다. 예: `.my-button[aria-pressed="true"]`

## 이름

| 대상 | 형식 | 예 |
| --- | --- | --- |
| 구조·외형 클래스 | `ids<Component>-<part>` | `.idsButton-root`, `.idsButton-outline`, `.idsSpinner-wheel`, `.idsSpinner-dots` |
| 동작 효과를 고르는 클래스 | `ids<Component>-motion-<name>` | `.idsSpinner-motion-bounce`, `.idsSkeleton-motion-pulse` |
| 컴포넌트 전용 키프레임 | `ids-motion-<component>-<name>` | `ids-motion-spinner-turn` |
| 공통 키프레임 | `ids-motion-<name>` | `ids-motion-fade-in` |
| 공통 토큰 | `--ids-<이름>` | `--ids-primary` |
| 공통 모션 토큰(시간·이징) | `--ids-motion-<이름>` | `--ids-motion-fast`, `--ids-motion-easing` |
| 컴포넌트 공개 변수 | `--ids-<component>-<속성>` | `--ids-button-bg` |
| 컴포넌트 내부 변수 | `--_ids-<component>-<속성>` | `--_ids-button-bg` |
| 공통 내부 변수 | `--_ids-<이름>` | `--_ids-control-step`, `--_ids-control-height` |

- 클래스의 `<Component>`는 PascalCase, `<part>`는 camelCase입니다(`idsButton-loadingLabel`). 변수와 키프레임의 `<component>`는 kebab-case입니다. 컴포넌트 CSS 파일 이름도 kebab-case입니다.
- 구조나 모양을 구분하는 클래스는 움직이는 요소여도 `motion-`을 붙이지 않습니다. 효과를 고르는 클래스에만 붙입니다. `animation: none`과 React의 `animation` 속성 및 허용값은 이 이름 규칙의 대상이 아닙니다.
- `ids-motion-fade-in`은 공통 키프레임의 이름 형식을 보여 주는 예입니다.

## 클래스 조합

- 속성에 따라 클래스가 달라지는 루트는 `cva`로 조합합니다. Button은 `color`와 `variant`를, Alert는 `severity`와 `variant`를 별도 축으로 정의합니다. 기본 Alert에는 `idsAlert-root idsAlert-info`가 붙고, `outline`을 선택하면 `idsAlert-outline`이 추가됩니다.
- 고정 슬롯에는 해당 슬롯 클래스를 직접 지정합니다. 호출부의 `className`을 받는 슬롯에는 값이 있을 때 템플릿 리터럴로 기본 클래스 뒤에 덧붙입니다. 별도의 클래스 조합 헬퍼는 두지 않습니다. 루트에 `cva`를 쓴다면 `className`을 그 호출에 전달하고, `AlertTitle`처럼 슬롯 자체가 컴포넌트인 경우도 `cva("idsAlert-title")({ className })`로 조합합니다. TextField처럼 루트와 실제 입력이 나뉘는 필드도 `className`은 루트에 전달하고, 실제 입력에는 `classNames.input`을 붙입니다.
- 내부 요소에 앱 클래스를 받을 때는 `classNames` 객체를 사용하고 지원 키를 타입(`FieldClassNames`, `SelectClassNames`, `SelectionClassNames`, `SliderClassNames`)으로 정의합니다. 바깥 요소는 `className`이 맡으므로 `root` 키를 두지 않습니다. 라벨이 선택인 `Slider`는 라벨이 없으면 `input`이 바깥 요소입니다.
- 키 이름은 그 요소를 그리는 속성(`label`, `helperText`, `error`, `description`)이나 역할(`input`, `trigger`, `popup`)을 따르고 같은 역할에는 기존 키를 다시 씁니다. 같은 요소에는 기본 클래스, `className`, `classNames` 항목 순서로 붙입니다.
- 키를 공개할 때는 적용 요소의 역할, 하나인지 반복되는지, 그 요소에서 읽을 수 있는 상태 속성과 값을 문서에 적습니다. 크기 측정, 가상 스크롤, 애니메이션에 쓰는 요소는 공개하지 않습니다.

[Button 구현](../../packages/react/src/components/button/Button.tsx) · [TextField 구현](../../packages/react/src/components/text-field/TextField.tsx) · [Alert 구현](../../packages/react/src/components/alert/Alert.tsx) · [Dialog 슬롯 구현](../../packages/react/src/components/dialog/Dialog.tsx)

## 상태

- 열림, 로딩, 선택, 상호작용 여부 같은 상태는 클래스가 아니라 `aria-*`와 `data-*`로 나타냅니다. 같은 상태는 모든 컴포넌트에서 이름과 값이 같아야 합니다.
- 참·거짓을 나타내는 `data-*`는 참이면 `"true"`, 거짓이면 속성을 넣지 않습니다. CSS는 `[data-selected="true"]`처럼 값을 함께 고릅니다. 앱이 `false`를 직접 넘겨 `"false"`가 출력되어도 상태로 보이면 안 됩니다.
- `aria-*`는 역할과 접근성 의미를 따릅니다. 선택을 해제한 토글은 `aria-pressed="false"`를 유지하며 `data-*`의 생략 규칙을 적용하지 않습니다.
- `aria-pressed="true"`는 누르는 동안의 모양이 아니라 유지되는 선택 상태로 그립니다.
- 앱이 의존해도 되는 상태 속성은 컴포넌트, 대상 요소의 역할, 이름, 가능한 값, 빠지는 조건을 문서에 적습니다.

## 선택자 강도

| 종류 | 강도 | 예 |
| --- | --- | --- |
| 기본, 외형, 크기 | 클래스 하나 (0,1,0) | `.idsButton-outline` |
| 호버, 누름 | 클래스 하나 (0,1,0) | `.idsButton-root:where(:hover:not(:disabled))` |
| 비활성, 오류, 읽기 전용, 선택, 열림 | 클래스 하나와 상태 하나 (0,2,0) | `.idsButton-root[aria-pressed="true"]` |
| 여러 상태가 겹친 경우 | 되도록 (0,2,0) | 나머지 조건은 `:where()` 안에 둠 |
| 키보드 포커스 | 따로 보호 | 앱의 그림자에 지워지지 않는 표시 |

강도가 같은 규칙은 순서로 결정되므로 **기본 → 외형·크기 → 호버·누름 → 상태 → 포커스** 순서로 씁니다. 부모 조건이 필요하면 `:where()`에 넣습니다.

```css
/* 통과: 앱의 클래스 하나가 호버까지 바꿀 수 있습니다. */
.idsButton-root:where(:hover:not(:disabled)) { background: var(--ids-button-bg-hover, var(--_ids-button-bg-hover)); }
:where(.idsAlert-root) > .idsAlert-title { margin: 0; }

/* 위반: 앱의 클래스 하나보다 강합니다. */
.idsButton-root:hover:not(:disabled) { background: var(--ids-button-bg-hover, var(--_ids-button-bg-hover)); }
.idsAlert-root > .idsAlert-title { margin: 0; }
```

- 선택과 오류처럼 앱 스타일에 지워지면 안 되는 상태는 클래스 하나만으로 쓰지 않고 상태 속성을 붙입니다. 배경, 글자색, 테두리 색과 그림자를 앱이 모두 바꿔도 상태가 구별되게 그립니다.
- 키보드 포커스를 `box-shadow`에만 맡기지 않습니다. 앱 그림자가 있는 상태에서도 포커스와 선택을 함께 구별할 수 있어야 합니다. 채움형 TextField의 포커스 배경은 포커스를 알리는 표시이므로 앱의 기본 배경보다 우선할 수 있습니다.
- Link, DropdownMenuLink, 기본 ButtonLink는 전역 `a:hover`·`a:visited` 규칙에서 글자색과 밑줄을 보호합니다. 이 두 상태에서만 해당 속성에 (0,2,0)을 허용합니다. Link는 `--ids-link-color`·`--ids-link-color-hover`로 바꿀 수 있고, 직접 지정하려면 패키지 뒤에 `.brand:hover, .brand:visited`를 씁니다. ButtonLink나 라우터 요소에 앱 클래스를 주면 Button과 같이 클래스 하나로 바꿀 수 있도록 보호를 생략합니다.
- `!important`는 선택자 강도를 맞추는 용도로 쓰지 않습니다.
- 패키지에는 `@layer`를 넣지 않습니다. 앱 스타일이 항상 우선해야 하는 앱은 직접 레이어로 감싸며, 방법은 소비자 문서에만 설명합니다.

## CSS 적용

- 컴포넌트 CSS에 루트 레이아웃, 외형, 슬롯과 상태 규칙을 둡니다. 색상·외형 클래스는 내부 변수(`--_ids-alert-bg`, `--_ids-button-border`)를 설정하고, 그리는 요소가 이 값을 배경이나 테두리에 적용합니다. 테두리는 디자인과 레이아웃에 맞춥니다. Button `outline`은 inset 그림자를, Alert `outline`과 TextField 입력은 실제 테두리를 사용합니다.
- `variant`, `color`, `size`, `animation`처럼 속성 값에 따라 루트에 붙는 클래스의 선택자는 루트 블록 밖에 독립된 최상위 규칙으로 선언합니다. 해당 클래스의 가상 요소와 미디어 쿼리는 그 규칙 안에 중첩할 수 있습니다.
- 상태와 요소 관계는 CSS 중첩을 사용하되 결과 선택자가 [선택자 강도](#선택자-강도)를 넘지 않게 합니다. TextField는 그룹 안의 `.idsField-input`으로 입력기 상태를 구분하고, Alert는 제목 바로 뒤에 설명이 있을 때만 간격을 둡니다.
- 문구를 그리는 새 요소는 [글자 스타일](../../packages/react/src/components/typography/typography.css)의 ‘Line breaks’ 목록에 추가합니다. 한글을 띄어쓰기에서 줄바꿈하고 긴 낱말은 영역 안에서 끊는 규칙이며, 컴포넌트 CSS에 `word-break`와 `overflow-wrap`을 따로 쓰지 않습니다. 앱 화면을 통째로 넣는 영역은 추가하지 않습니다.
- 새 컴포넌트 CSS는 [스타일 빌드 입력](../../packages/react/scripts/styles.mjs)의 `componentStyles`에 등록합니다. 소비 앱은 `@idenflu/idf-ui-react/styles.css` 하나로 불러옵니다. 네이티브 `button`과 `input`을 그리는 루트는 클래스 규칙에서 글꼴을 지정해, 앱의 요소 초기화 CSS와 순서에 관계없이 패키지 글꼴을 유지합니다.
- 공통 스타일과 제거한 단독 CSS는 [공통 스타일 입력](../../packages/react/src/styles/)과 [제거한 스타일](deprecated-styles.md)에서 확인합니다.

[Button CSS](../../packages/react/src/components/button/button.css) · [TextField의 공유 필드 CSS](../../packages/react/src/components/field/field.css) · [Alert CSS](../../packages/react/src/components/alert/alert.css)

## 변수와 토큰

### 단계와 공개 여부

| 단계 | 역할 | 예 |
| --- | --- | --- |
| 기본값 | 팔레트와 단위 같은 원래 값 | `--ids-color-blue-500` |
| 의미 | 테마에 따라 달라지는 사용 목적 | `--ids-primary`, `--ids-text-accent`, `--ids-surface-selected` |
| 컴포넌트 | 필요한 부분만 좁게 바꾸는 선택적 재정의 | `--ids-button-bg` |
| 내부 | 상태·색상별 계산값과 코드가 넣는 값 | `--_ids-button-bg` |

- 앱이 바꿀 이유가 있는 값만 공개합니다. 같은 값을 단계마다 복제하지 않습니다.
- 숫자와 색을 직접 쓰지 않고 토큰을 읽습니다. 쌓임 순서·전환·그림자는 `--ids-z-*`·`--ids-motion-*`·`--ids-shadow-*` 단계를 읽습니다.
- 컴포넌트 공개 변수는 선언하지 않고, 그리는 요소에서 기본값과 함께 읽습니다. 선언하면 앱이 상위 영역이나 `className`에 지정한 값이 가려집니다.

```css
/* 통과: 내부 변수를 계산하고 공개 변수는 읽기만 합니다. */
.idsButton-root { background: var(--ids-button-bg, var(--_ids-button-bg)); }

/* 위반: 앱이 상위 영역에 지정한 값이 가려집니다. */
.idsButton-root { --ids-button-bg: var(--ids-primary); background: var(--ids-button-bg); }
```

- Select의 모서리·포커스·배경처럼 앱 클래스를 내부 요소에 받는 값은 바깥 요소가 아니라 그 요소(트리거, 팝업)에서 읽습니다.
- 새 공개 변수는 [스타일 검사](../../packages/react/scripts/check-styles.mjs)의 `undeclaredTokens`에 이유와 함께 등록하고 소비자 문서에 역할, 기본값, 바꿀 수 있는 범위를 설명합니다. 선언 없이 코드가 넣는 내부 변수도 같은 곳에 등록합니다.
- `tokens.json`에는 내부 변수와 내부 선택자를 넣지 않습니다. 크기별 값은 `control.sizes.<size>`로 묶고, CSS와 JSON은 같은 정의에서 생성합니다.

### 바꿀 수 있는 범위

| 값 | 앱이 바꾸는 위치 |
| --- | --- |
| 간격 단위, 글자 기준 | 앱 전체(`:root`) |
| 색, 모서리, 포커스, 컨트롤 기준 높이(`--ids-control-base-height`) | 앱 전체와 일부 영역 |

패키지는 간격, 글자 기준, `--ids-control-radius`, `--ids-control-base-height`를 `:root`에만 선언합니다. 영역 안에서 다시 선언하면 앱이 정한 값이 가려집니다. 컨트롤의 좌우 여백은 `--ids-space-*` 간격 토큰을 읽습니다. 목록과 상태별 범위는 [테마와 스타일 조정](../guides/consumer-guide.md#테마와-스타일-조정)을 따릅니다.

## 테마와 크기

- 테마는 `data-theme`로 지정하고 가장 가까운 테마를 따릅니다. 색 선언은 라이트 영역에서도 다시 적용되어야 하며, 컴포넌트의 다크 선택자가 바깥의 다크 영역 때문에 적용되면 안 됩니다. 간격과 글자 기준은 테마 영역에 다시 선언하지 않습니다.
- `data-size`는 Button과 입력칸 같은 컨트롤의 크기에만 씁니다. Avatar, Dialog, Drawer, EmptyState, Heading, Spinner, Table의 크기는 클래스로 나타냅니다. 같은 크기를 클래스와 속성으로 중복해 나타내지 않습니다.
- `idsControl`과 `data-size`는 Button·TextField처럼 공통 컨트롤 크기를 쓰는 요소에 적용합니다. 실제 컨트롤만 크기 단계를 `--_ids-control-step`(`sm` -1, `md` 0, `lg` 1)으로 전달하고 Badge와 Chip은 이 값을 읽습니다. 조상의 `data-size`는 읽지 않습니다.
- 컨트롤의 높이, 여백, 아이콘, 크기 단계는 최종으로 정해진 크기 하나에서 계산합니다. Badge와 Chip에 직접 지정한 `size`는 항상 우선합니다. `size`가 있는 ButtonGroup은 그 값이 소속 Button의 최종 크기입니다.
- Dialog와 Drawer는 바깥에서 온 크기 단계를 초기화합니다. 컨트롤에서 여는 팝업에는 의도한 크기를 직접 전달합니다.

## 컴포넌트 경계와 허용 예외

CSS와 TSX는 다른 컴포넌트의 내부 클래스와 변수를 참조하지 않습니다. 규칙은 그 요소를 그리는 컴포넌트에 두고, 코드는 `ref`, Context, 패키지 안에서만 쓰는 명시적인 속성으로 요소를 연결합니다. 의존 방향은 **복합 컴포넌트 → 기본 컴포넌트 → 공용 기반**이며 런타임 순환을 만들지 않습니다. 순환을 숨기려고 공용 폴더로 옮기지 않습니다.

허용하는 예외는 아래뿐입니다. 예외를 늘릴 때는 이 표에 이유를 함께 적습니다.

| 예외 | 범위 | 이유 |
| --- | --- | --- |
| `idsControl` | 이름, 경계 | 여러 컴포넌트의 루트에 함께 붙는 공통 컨트롤 기반이라 특정 컴포넌트의 `<part>`가 없습니다. |
| Field, Icon의 공용 클래스 | 경계 | 여러 컴포넌트가 함께 쓰는 필드 구조와 아이콘 기반입니다. 이름은 일반 형식을 따릅니다. |
| [`typography.css`](../../packages/react/src/components/typography/typography.css) | 경계 | 역할별 글자 크기와 줄바꿈을 한곳에서 맞춥니다. |
| 공통 내부 변수 `--_ids-<이름>` | 경계 | 컨트롤 크기처럼 여러 컴포넌트가 함께 써야 하는 값입니다. |

### CSS 규칙 없이 구분에 쓰는 내부 클래스

- `idsLineChart-root`는 여러 차트가 함께 있는 대시보드에서 꺾은선 차트의 범위와 ref 전달 대상을 검사합니다.
- `idsSelect-clear`는 다중 선택의 전체 해제와 검색어 초기화를 구별합니다. `idsSelect-valuesPopup`은 읽기 전용 값 목록과 선택 팝업에 같은 앱 클래스가 전달되는지 각각 확인합니다.
- CodeBlock은 강조기에서 받은 토큰 종류로 `idsCodeBlock-` 뒤에 붙는 이름을 만듭니다.

## 아이콘

패키지의 아이콘은 SVG 컴포넌트로 그립니다. CSS 마스크나 아이콘 이름 클래스를 쓰지 않습니다. 컴포넌트 안에서는 정해진 SVG 컴포넌트를 직접 가져옵니다. 이름을 실행 중에 고르는 `Icon`은 `@idenflu/idf-ui-react/icons/dynamic`, 이름 목록과 타입은 `/icons/names`에서 제공하며 기본 진입점과 `/icons`에서 다시 내보내지 않습니다. 이름 목록만 가져온 앱에 도형이나 렌더러가 포함되면 안 됩니다.

## 호환성

1.0 전에는 이전 이름의 별칭, 전환 기간, 단계별 출시를 두지 않습니다. 호환성이 깨지는 변경은 한 릴리스에 모읍니다.

- 공개한 속성·타입·기본 동작, `classNames`가 붙는 요소의 역할, 상태 속성의 이름·값·노출 조건, 공개 변수의 적용 범위, 토큰 JSON 경로가 바뀌면 검토 대상입니다. 내부 클래스 이름이나 DOM 순서만 바뀌고 앱의 사용법이 같으면 공개 변경이 아닙니다.
- 변경마다 이전 사용법, 새 사용법, 소비 앱이 고칠 항목, 자동 변환 여부를 연결합니다. 타입이 같아도 상태 표시·키보드 조작·포커스 복귀가 달라지면 실제 영향을 확인합니다.
- 커밋은 [커밋 규칙](commit-messages.md)에 따라 `!`와 `BREAKING CHANGE:` 꼬리말로 앱이 할 일을 남깁니다.

## 변경 확인

패키지를 빌드한 뒤 공개 `styles.css`만 불러온 화면에서 확인합니다. 명령은 [검사 안내](testing.md)를 따릅니다. 변경 범위에 해당하는 항목을 고르고, 실행하지 않은 항목은 통과로 적지 않습니다.

| 해 볼 것 | 통과 |
| --- | --- |
| 앱 클래스 하나로 배경을 지정하고 마우스를 올리고 누름 | 앱의 배경이 유지됨 |
| 앱 클래스로 배경·글자·테두리 색과 `box-shadow: none`을 지정 | 비활성·오류·읽기 전용·선택·현재 상태가 캡처에서 기본과 구별됨 |
| 앱 클래스에 상태를 붙여 색을 지정 | 해당 상태의 색이 바뀜 |
| 앱 그림자를 준 선택 항목에 Tab으로 이동 | 포커스와 선택이 함께 보임 |
| 앱에 같은 뜻처럼 보이는 일반 이름의 변수와 키프레임을 선언 | 패키지 화면과 동작이 그대로임 |
| 한 컴포넌트에 공개 변수를 지정했다가 제거 | 가장 가까운 테마의 값으로 돌아감 |
| 라이트 → 다크 → 라이트, 반대 순서로 영역을 겹침 | 가장 가까운 테마의 색, `:root`의 간격과 글자 기준 |
| 크기가 다른 영역, ButtonGroup, Dialog 안에 Badge·Chip을 배치 | 소속 컨트롤의 크기를 따르고, 컨트롤 밖에서는 기본 크기 |
| `TableRow`처럼 상태를 받는 요소에 `false`를 전달 | 선택이나 활성으로 보이지 않음 |
| 동작 줄이기를 켜고 효과를 확인 | 상태가 전달되고 효과는 기존 동작 줄이기 설정을 따름 |
| 앱 스타일 없이 변경 전후를 비교 | 의도한 수정 외에 같음 |

토큰으로 바꾸는 방식은 `--ids-button-bg`와 `--ids-button-bg-hover`를 함께 지정합니다. 앱이 `background`를 직접 지정하면 그 선언이 호버에서도 우선하므로, 호버 색은 `:hover` 규칙으로 지정합니다.

바깥 화면에 영향을 주는 변경은 좁은 화면, 키보드 포커스, 강제 색상 모드와 문서 예제까지 확인합니다. 클래스나 변수 이름을 바꿀 때는 TSX와 CSS, 문서 사이트, 테스트, 스크립트의 참조와 코드가 인라인으로 넣는 값을 함께 검색합니다.

## 전환 완료 기준

[#238](https://github.com/idenflu/idenflu-ui/issues/238)의 전환을 마쳤는지 판정하는 목표입니다. ‘전환 전’은 커밋 `0ddae6c`의 Chromium 측정값이며 현재 값이 아닙니다.

| 확인할 것 | 전환 전 | 목표 |
| --- | --- | --- |
| 앱이 색과 그림자를 바꿔도 화면에서 구별되는 상태 | 28/36 | 36/36 |
| 앱 클래스 하나로 기본·호버·누름을 바꿀 수 있는 경우 | 32/39 | 38/39 |
| 앱 클래스에 상태를 붙여 그 상태를 바꿀 수 있는 경우 | 26/36 | 36/36 |
| 앱이 흔한 이름의 변수를 쓸 때 바뀌는 요소 | 44/356 | 0/356 |
| 다크 영역 안의 라이트 영역에서 색이 틀린 요소 | 228/356 | 0/356 |
| 전송되는 `styles.css`(최소화 후 gzip) | 38.0KB | 27.3KB |

### CSS 전송량 검증

[소비 앱 번들 검사](../../packages/react/tests/bundle-size.mjs)와 같은 조건으로
esbuild에서 ES2022 대상으로 최소화한 다음 gzip으로 압축합니다. 글꼴은 별도로 잽니다.

| 측정 대상 | CSS 크기 |
| --- | ---: |
| 이슈 측정 기준 `0ddae6c` | 38,928 B |
| 같은 소스에서 마스크 CSS만 SVG 공통 규칙으로 교체한 실험 | 28,117 B |
| 개편 시작점 `e41ce2b` | 40,544 B |
| 같은 시작점에서 마스크 CSS만 SVG 공통 규칙으로 교체한 실험 | 29,753 B |
| 토큰·상태·중첩 테마 등 전체 변경을 포함한 후보 | 31,527 B |

두 실험은 아이콘 스타일의 기여분을 추정하기 위한 값입니다. 전체 후보는 개편 시작점보다
9,017 B 줄었습니다. 최초 목표 27.3 KiB에는 아직 도달하지 못했습니다.
앱이 가져오는 아이콘 코드의 크기는 `icon-names`, `icon-dynamic`, `icon-picker` 등으로 따로 확인합니다.

### 고정 표본

측정 조건은 아래와 같습니다. 새 외형이나 컴포넌트의 표본은 별도로 더하고 고정 표본의 결과와 나눠 봅니다.

- **356개** · [공통 확인 화면](../../tests/fixtures/package-style-cases.cjs)이 그리는 전체 요소입니다.
- **39가지** · 컴포넌트와 외형의 앱 클래스에 배경, 글자색, 여백, 모서리, 글자 크기와 굵기, 최소 높이를 지정합니다. 기본·호버·누름·포커스에서 모두 적용되면 통과입니다. 예외 하나는 채움형 TextField의 포커스 배경입니다.
- **36가지** · 컴포넌트와 외형 14가지의 비활성·오류·읽기 전용·선택·현재 상태입니다. 앱 클래스에 배경·글자·테두리 색과 `box-shadow: none`을 지정하고 기본 상태와 캡처를 비교합니다.

아래 항목도 모두 만족해야 합니다.

- [ ] 위 표의 목표를 만족하고 같은 조건의 검사가 저장소에 남습니다.
- [ ] 앱이 색과 그림자를 바꿔도 키보드 포커스와 선택을 동시에 구별할 수 있습니다.
- [ ] ButtonGroup과 자식 Button의 크기가 달라도 버튼·아이콘·Badge·Chip이 같은 크기 단계를 따릅니다.
- [ ] 라이트와 다크를 두 방향으로 겹쳐도 가장 가까운 테마의 색을 쓰고, 앱 전체에 정한 간격과 글자 기준은 유지됩니다.
- [ ] 모션 클래스·키프레임과 공통 모션 토큰의 이름과 참조가 일치하는지 검사합니다. React `animation` 속성, 기본 효과, 모션 감소 설정의 동작은 유지됩니다.
- [ ] 앱 스타일이 없을 때 의도한 수정 외에는 화면이 달라지지 않습니다.
- [ ] Chromium 외에 Firefox와 WebKit에서도 핵심 항목을 확인합니다.
- [ ] 공개 토큰의 기본값·의미·컴포넌트별 재정의가 두 브랜드 영역에서 독립적으로 동작하고, 아이콘 이름만 가져온 앱에 도형이나 렌더러가 포함되지 않습니다.
- [ ] 소비 앱 변환 도구의 미리보기와 적용 결과가 일치하고, 자동 변환과 수동 검토를 마친 소비 앱 예제가 릴리스 후보로 타입 검사와 빌드를 통과합니다.
- [ ] 깨지는 변경이 한 릴리스에 모이고 변경 이력에서 앱이 할 일을 확인할 수 있습니다.
- [ ] 이전 공개 사용법마다 새 사용법과 자동 변환 또는 수동 조치가 연결되어 있습니다. 호환성 보고서가 감지하지 못한 상태 속성·기본 동작 변경도 대표 예제와 검토 결과로 확인합니다.
