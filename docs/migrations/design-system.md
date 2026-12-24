# 디자인 시스템 API 전환

CSS 변수에 `--ids-` 접두사를 붙이고 아이콘을 SVG 컴포넌트로 통일했습니다. 이전 이름의 별칭은 없습니다. 저장소의 변환 도구는 정적으로 확정할 수 있는 코드만 바꾸고, 나머지는 파일·줄·이유를 보여줍니다.

## 적용 대상

`@idenflu/idf-ui-react`의 접두사 도입 전 공개 변수와 루트 아이콘 API를 쓰는 앱에 적용합니다. 이전 mono 패키지는 [이름 전환 기록](css-variables.md)을 먼저 확인합니다. [전체 변수와 아이콘 대응표](../../packages/react/scripts/migration-map.json)의 `auto`는 자동, `confirm`은 소유자 확인 후 적용, `manual`은 수동 검토입니다. 바뀐 상태나 슬롯은 [공개 상태 속성](../reference/public-states.md)과 컴포넌트별 문서에서 적용 요소를 확인합니다.

## 준비

- Node.js 22.12 이상
- 이 저장소의 체크아웃과 `npm --prefix packages/react ci`로 설치한 의존성. JS·TS 파일은 TypeScript 5의 Compiler API로 읽습니다.
- 소비 앱은 변환 전에 커밋하거나 사본을 만들어 둡니다. 도구는 Git을 사용하지 않으므로 커밋하지 않은 변경이 있어도 실행할 수 있습니다.

변환 도구와 TypeScript는 소비 앱의 실행 번들에 들어가지 않습니다.

## 실행

명령은 이 저장소의 루트에서 실행합니다. `<소비앱>`에는 앱의 소스 폴더나 파일을 지정합니다.

```sh
# 1. 미리보기: 파일을 바꾸지 않고 차이와 수동 확인 항목을 보여줍니다.
node packages/react/scripts/migrate.mjs <소비앱>/src --plan /tmp/idf-plan.json

# 2. 적용: 미리보기 뒤에 파일이 바뀌었으면 아무것도 쓰지 않습니다.
node packages/react/scripts/migrate.mjs <소비앱>/src --plan /tmp/idf-plan.json --write

# 3. 다시 실행해 변경 대상이 0인지 확인합니다.
node packages/react/scripts/migrate.mjs <소비앱>/src
```

| 옵션 | 설명 |
| --- | --- |
| `--write` | 변경을 적용합니다. 없으면 미리보기입니다. |
| `--confirm <이름,...>` | 디자인 시스템 소유로 확인한 변수를 변환합니다. `all`은 전부이며 여러 번 쓸 수 있습니다. |
| `--plan <파일>` | 미리보기에서는 파일별 해시를 저장합니다. `--write`에서는 저장한 계획과 비교합니다. 두 실행의 대상과 `--confirm`이 같아야 합니다. |
| `--backup-dir <폴더>` | 원본 사본을 둘 위치입니다. 기본값은 시스템 임시 폴더입니다. |
| `--map <파일>` | 기본 대응표(`packages/react/scripts/migration-map.json`) 대신 사용합니다. |

| 종료 코드 | 뜻 |
| --- | --- |
| 0 | 완료했습니다. 수동 확인 항목이 남아 있어도 0입니다. |
| 1 | 구문 오류, 읽기·쓰기 실패, 계획 불일치처럼 실행에 실패했습니다. |
| 2 | 옵션이나 대상 지정이 잘못됐습니다. |

`--plan` 없이 `--write`를 실행하면 그 시점의 파일로 계획을 다시 만듭니다. 미리보기와 같은 결과인지 확인하려면 `--plan`을 사용합니다.

## 처리하는 입력

- `.css`, `.js`, `.jsx`, `.ts`, `.tsx`, `.mjs`, `.cjs`, `.mts`, `.cts` (UTF-8)
- `node_modules`, `dist`, `build`, `out`, `coverage`, `.next`, `vendor` 같은 의존성·산출물 폴더, `*.min.*`, 심볼릭 링크는 바꾸지 않습니다.
- `.scss`, `.sass`, `.less`, `.vue`, `.svelte`, `.astro`, `.html`, `.mdx`는 바꾸지 않습니다. 패키지 이름이나 `var(--`가 있으면 건너뜀으로 알립니다.
- 이전 패키지 이름 `@idenflu/mono-react`의 import는 변환하지 않습니다. 먼저 `@idenflu/idf-ui-react`로 옮깁니다.

## CSS 변수

대응표는 이름마다 처리 방식을 정합니다.

| 구분 | 처리 | 예 |
| --- | --- | --- |
| 자동 | 바로 변환합니다. | `--button-bg` → `--ids-button-bg` |
| 확인 | `--confirm`으로 지정한 이름만 변환합니다. | `--primary` → `--ids-primary` |
| 수동 | 바꾸지 않고 알립니다. | `--control-height`, `--alert-bg` |

`--primary`, `--border`, `--space-02` 같은 이름은 앱이나 다른 라이브러리도 사용합니다. 디자인 시스템의 값이라고 확인한 파일만 대상으로 지정해 실행합니다.

```sh
node packages/react/scripts/migrate.mjs <소비앱>/src/styles/brand.css --confirm --primary,--text --write
```

`--confirm all`은 대상 안의 확인 구분을 모두 바꿉니다. 다른 라이브러리의 같은 이름이 없는 대상에만 사용합니다. 일부만 바꾸면 선언과 참조가 어긋날 수 있으므로, 같은 변수를 선언하고 읽는 파일은 한 번에 지정합니다.

바꾸는 위치는 다음과 같습니다.

- CSS의 사용자 정의 속성 선언, `var()`, `@property`, `@supports`·`style()` 조건
- JSX의 `style` 객체, 그 객체로 쓰는 같은 파일의 상수, `CSSProperties`로 선언한 객체의 키와 값
- `element.style.setProperty`, `getPropertyValue`, `removeProperty`와 `getComputedStyle(...).getPropertyValue`의 이름

주석과 CSS 문자열은 그대로 둡니다. 그 밖의 JS 문자열(CSS-in-JS 템플릿 포함)에 있는 이름은 바꾸지 않고 알립니다.

## 아이콘

`@idenflu/idf-ui-react`에서 가져온 식별자만 처리합니다. 다른 패키지나 로컬의 `Icon`은 그대로입니다.

| 이전 사용 | 변환 결과 |
| --- | --- |
| `<Icon name="plus" />` | `@idenflu/idf-ui-react/icons`의 `<PlusIcon />` |
| `<Icon name="bell" variant="fill" />` | `<BellFillIcon />` |
| `<Icon name={menu.icon} />`, `variant={state}` | `/icons/dynamic`의 `Icon` |
| `iconNames`, `fillIconNames`, `IconName`, `FillIconName` | `/icons/names`에서 가져오기 |
| `IconProps`, `IconVariant` | `/icons/dynamic`에서 타입으로 가져오기 |
| `export { Icon, iconNames } from '...'` | 새 경로에서 재수출 |

```tsx
// 이전
import { Button, Icon, iconNames, type IconName } from '@idenflu/idf-ui-react';

<Icon name="plus" />
<Icon name={name} />

// 이후
import { Button } from '@idenflu/idf-ui-react';
import { iconNames, type IconName } from '@idenflu/idf-ui-react/icons/names';
import { Icon } from '@idenflu/idf-ui-react/icons/dynamic';
import { PlusIcon } from '@idenflu/idf-ui-react/icons';

<PlusIcon />
<Icon name={name} />
```

추가하는 컴포넌트 이름이 파일에 이미 있으면 `PlusIcon as IdsPlusIcon`처럼 별칭으로 가져오고 경고합니다. 다음 JSX는 컴포넌트로 바꾸지 않고 `/icons/dynamic`의 `Icon`을 유지합니다.

- 속성 펼침(`{...props}`)이 있는 경우
- `ref`나 `on*` 이벤트가 있는 경우
- 대응표에 없는 이름인 경우

정적인 이름에 Fill 도형이 없으면 이전 표시와 같은 Outline 컴포넌트를 사용하고 경고합니다.

## 남은 항목 처리

| 안내 | 할 일 |
| --- | --- |
| `--primary` 등 확인 필요 | 소유를 확인해 `--confirm`으로 지정하거나 그대로 둡니다. |
| 대응하는 공개 변수가 없음 | 문서의 공개 `--ids-*` 변수나 `classNames`로 바꿉니다. 컨트롤 높이는 `--ids-control-base-height`를 사용합니다. |
| `ref`·이벤트·펼친 속성 | 대상이 `span`에서 `svg`로 바뀝니다. `useRef<HTMLSpanElement>`는 `useRef<SVGSVGElement>`로 바꾸고, 펼치는 객체의 타입을 `IconProps`나 `SVGProps<SVGSVGElement>`에 맞춥니다. |
| `.ids*` 선택자·클래스 문자열 | `className`, `classNames`와 문서의 상태 속성으로 바꿉니다. HTML 표의 `.idsTable-*`는 `Table`을 사용합니다. |
| `.icon-*` | 해당 SVG 컴포넌트를 렌더링하고 자기 클래스를 붙입니다. |
| `tokens.json`의 `schemaVersion`과 `scoped` | 버전 2에서는 `control.sizes` 아래의 크기별 값을 읽습니다. 예를 들어 `control.sizes.sm.height.light.value`와 `control.sizes.sm.paddingInline.light.value`를 사용합니다. |
| `--control-height`, `--control-padding-inline` | 기본 높이는 `--ids-control-base-height`, 개별 크기는 컴포넌트의 `size`로 지정합니다. 별도 여백은 앱 클래스의 `padding-inline`으로 지정합니다. |
| `--date-popup-available-height` | 날짜 필드의 `classNames.popup`에 앱 클래스를 지정하고 해당 클래스에 `max-height`를 설정합니다. |
| `--field-fill-disabled-background` | 해당 필드 범위에 `--ids-surface-disabled`를 지정합니다. 같은 영역의 다른 비활성 컨트롤에도 적용됩니다. |
| `--toast-focus` | 기존 선언을 제거합니다. 직접 제공한 작업 버튼에 별도 표시가 필요하면 앱 클래스와 `:focus-visible`을 사용합니다. 채움형 알림에서도 포커스가 구별되는지 확인합니다. |
| 일반 영역의 `data-size` | Badge·Chip의 `size`를 지정합니다. |
| 실행 중에 만드는 변수 이름 | `` `var(--space-${step})` ``처럼 조합하는 코드에 직접 접두사를 붙입니다. |
| namespace import, `require`, 동적 `import()` | 필요한 항목을 새 경로에서 직접 가져옵니다. |

## 도구가 찾지 못하는 변경

다음은 소스만으로 판단하기 어려우므로 [호환성 보고](../development/release-compatibility.md), 변경 이력과 함께 직접 대조합니다.

- 상태 속성의 이름·값 변화에 의존하는 선택자와 테스트
- 패키지의 키프레임 이름이나 내부 DOM 구조에 의존하는 코드
- Button·Chip의 선택자 강도 변화처럼 앱 클래스가 덮는 범위의 차이
- 문자열을 조합해 만든 클래스·변수 이름, 경로를 조합해 읽는 `tokens.json`

## 실패와 복구

도구는 모든 대상을 먼저 읽고 변환 결과를 다시 파싱합니다. 한 파일이라도 실패하면 아무 파일도 쓰지 않습니다.

쓰기 전에 원본 사본과 `manifest.json`을 만들고 위치를 출력합니다. 쓰는 중에 실패하면 도구가 바꾼 파일만 되돌립니다. 그 사이에 사용자가 고친 파일은 덮지 않고 `복구하지 않음`과 사본 경로를 출력하므로 두 파일을 비교해 직접 합칩니다. 프로세스가 강제로 종료되면 자동 복구하지 않으며, 출력한 사본 위치에서 복구합니다. 확인을 마치면 사본 폴더를 삭제합니다.

## 적용 뒤 확인

1. 새 버전의 패키지를 설치합니다.
2. 앱의 타입 검사와 빌드를 실행합니다.
3. 라이트·다크 화면에서 호버, 키보드 포커스, 선택 상태와 아이콘의 크기·위치·색을 변환 전과 비교합니다.
4. 남은 수동 항목을 처리한 뒤 도구를 다시 실행합니다.
