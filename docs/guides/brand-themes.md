# 여러 앱에서 브랜드 설정 공유하기

영업 앱과 운영 앱이 같은 CSS 파일을 읽게 합니다. 브랜드를 바꿀 때는 앱이나 업무 영역의 `data-brand`만 바꿉니다. [색상 예제](https://idenflu.github.io/idenflu-ui/#/foundations/colors)에서 두 앱을 나란히 놓고 밝은 화면과 어두운 화면을 비교할 수 있습니다.

| 방법 | 적합한 경우 | 배포 전 확인 |
| --- | --- | --- |
| [공개 변수로 CSS 작성](consumer-guide.md#브랜드-색) | 작은 변경을 직접 관리하거나 화면 조정에서 복사한 값이 이미 있을 때 | 모드별 선택·포커스·호버·누름 색과 대비를 직접 확인합니다. |
| [테마 편집기에서 내보내기](https://idenflu.github.io/idenflu-ui/#/theme-editor) | 브랜드 색·모서리·화면 밀도를 화면에서 확인하며 정할 때 | 라이트·다크 대비 경고와 미리보기를 확인합니다. 내보낸 CSS를 그대로 쓰거나 설정 JSON의 `brand`를 `createThemeCss`에 전달합니다. |
| 설정 파일에서 CSS 생성 | 여러 앱이 브랜드별 기본색과 크기를 공유할 때 | 빌드에서 키·값·참조를 검사하고 파생 색과 대비 안내를 받습니다. |

세 방법 모두 `styles.css`와 기존 `data-theme`를 사용합니다. 별도 Provider나 개인 설정 저장소가 필요하지 않습니다. 생성기를 쓰지 않는 앱은 기존 CSS만 불러오면 됩니다.

## 한 파일에서 두 앱에 배포하기

공유 모듈에 [예제의 brands.json](../../site/pages/foundations/colors/brands.json)과 아래 `build-brands.mjs`를 둡니다. 각 앱이 쓰는 버전의 `@idenflu/idf-ui-react`를 설치한 상태에서 `node build-brands.mjs`를 실행합니다.

```js
import { readFile, writeFile, rename } from 'node:fs/promises';
import { createThemeCss } from '@idenflu/idf-ui-react/theme';

const brands = JSON.parse(await readFile(new URL('./brands.json', import.meta.url), 'utf8'));
const results = brands.map(brand => createThemeCss(brand));
for (const result of results) {
  for (const warning of result.warnings) console.warn(warning);
}

const next = new URL('./brands.next.css', import.meta.url);
await writeFile(next, results.map(result => result.css).join('\n'));
await rename(next, new URL('./brands.css', import.meta.url));
```

TypeScript로 관리할 때는 설정 배열에 `satisfies BrandTheme[]`를 붙여 오타를 작성 중에도 찾을 수 있습니다.

```ts
import type { BrandTheme } from '@idenflu/idf-ui-react/theme';

export const brands = [
  {
    name: 'ocean',
    global: { '--ids-font-size-base': '14px', '--ids-line-height-base': '22px', '--ids-space-unit': '4px' },
    common: { '--ids-control-base-height': '36px', '--ids-control-radius': '4px' },
    light: { '--ids-primary': '#005ca8', '--ids-primary-control-hover': '#00467f' },
    dark: { '--ids-primary': '#8bd2ff', '--ids-focus': 'var(--ids-primary)' },
  },
  {
    name: 'forest',
    common: { '--ids-control-base-height': '40px', '--ids-control-radius': '8px' },
    light: { '--ids-primary': '#176545' },
    dark: { '--ids-primary': '#88e6bd' },
  },
] satisfies BrandTheme[];
```

영업 앱과 운영 앱은 아래 두 파일을 같은 순서로 불러옵니다. 두 앱의 최상위 요소에 `data-brand="ocean"`을 지정하면 공통 설정을 바꿔 다시 배포할 때 Button, 입력창과 DataGrid 선택 행이 함께 바뀝니다.

```ts
import '@idenflu/idf-ui-react/styles.css';
import '../shared/brands.css';
```

한 화면에서 브랜드를 비교할 때는 영역별로 지정합니다. 아래에서 `data-theme="dark"`를 지우면 운영 앱도 페이지 테마를 따릅니다.

```tsx
<div style={{ display: 'flex', gap: 24 }}>
  <section data-brand="ocean"><SalesApp /></section>
  <section data-brand="forest" data-theme="dark"><OperationsApp /></section>
</div>
```

## 적용 순서와 초기화

| 순서 | 범위 | 값을 지우면 |
| --- | --- | --- |
| 1 | 패키지 기본값과 가장 가까운 `data-theme` | 테마 속성을 지우면 상위 테마, 최상위에서는 라이트를 씁니다. |
| 2 | `global`의 글자 크기·행간·간격 단위 | 설정 키를 지우고 빌드하면 기본값을 씁니다. `:root`에 적용되므로 공유 파일에서 한 번만 지정합니다. |
| 3 | `data-brand`가 지정된 앱 또는 업무 영역의 `common` | 브랜드 속성을 지우면 상위 영역을 따릅니다. |
| 4 | 같은 브랜드의 `light` 또는 `dark` | 현재 모드에 없는 값은 공통 설정과 해당 모드의 기본값을 씁니다. 라이트 전용 값은 다크에 적용되지 않습니다. |
| 5 | 앱의 영역 클래스나 개별 컴포넌트에 지정한 공개 변수 | 클래스 또는 인라인 선언을 지우면 가장 가까운 상위 값과 컴포넌트 기본값이 적용됩니다. |

예를 들어 `.sales { --ids-control-radius: 6px; }`와 `.save { --ids-button-bg: #06416f; }`를 지정하고 영업 영역과 저장 버튼의 `className`에 각각 연결합니다. `save`를 지우면 버튼이 현재 브랜드 색을 따릅니다. `sales`를 지우면 모서리가 브랜드 설정으로 돌아갑니다. 인라인 값은 `element.style.removeProperty('--ids-button-bg')`로 지웁니다.

## 입력과 배포 전 검사

- `name`은 영문자로 시작하며 영문자, 숫자, 하이픈을 씁니다. 같은 화면의 브랜드마다 고유한 이름을 지정합니다.
- `global`에는 `--ids-font-size-base`, `--ids-line-height-base`, `--ids-space-unit`을, `common`·`light`·`dark`에는 `--ids-control-radius`와 `--ids-control-base-height`를 지정합니다. 양수 `px`와 `rem`을 지원하고 모서리는 `0`도 허용합니다.
- 색은 `tokens.json`의 `color` 키와 `BrandTheme`의 공개 상태 색을 씁니다. 버튼의 `--ids-primary-control-hover`, 입력창의 `--ids-border-field`, 알림의 `--ids-toast-on-danger` 등을 직접 지정할 수 있습니다. 값은 `#RGB`, `#RRGGBB` 또는 다른 색을 참조하는 `var(--ids-primary)` 형식입니다. 참조 대상은 해당 모드에서 불투명한 색으로 계산할 수 있어야 합니다.
- `--ids-primary`에서 선택 행, 포커스, 버튼 배경과 글자색을 계산합니다. 버튼에만 다른 색을 쓰려면 `--ids-primary-control`을 지정합니다. 직접 지정한 상태 색이 파생값보다 우선합니다.
- 내부 변수, 알 수 없는 키, 잘못된 단위, 참조 누락·순환은 `TypeError`를 발생시킵니다. 예를 들어 `ocean.dark.--ids-primry`는 `ocean`의 다크 설정에서 `--ids-primary`의 철자를 확인하라는 뜻입니다. 위 빌드는 모든 브랜드를 검사한 뒤에만 기존 CSS를 교체합니다. 오류가 나면 마지막 성공 파일을 유지하고 해당 키를 고치거나 직전 설정을 복원한 뒤 다시 빌드합니다.
- `warnings`는 일반 글자 4.5 대 1, 포커스와 입력 경계 3 대 1에 미달하는 조합을 알려 줍니다. 지정한 색은 유지됩니다. [상태별 대비 검사](https://idenflu.github.io/idenflu-ui/#/foundations/states)와 실제 앱에서 라이트·다크의 기본, 호버, 누름, 선택, 키보드 포커스를 확인합니다. 최종 배경과 앱의 추가 CSS에 따라 결과가 달라질 수 있습니다.

## 화면 밀도와 따로 조합하기

브랜드는 색과 상태 대비를 정하고, 화면 밀도는 컨트롤 높이와 간격을 정합니다. `createDensityCss()`의 결과를 `styles.css`와 브랜드 CSS 다음에 불러온 뒤 앱이나 업무 영역에 `data-screen-density`를 지정합니다. 값을 저장하는 방법은 앱에서 정합니다.

```tsx
import '@idenflu/idf-ui-react/styles.css';
import { createDensityCss, createThemeCss } from '@idenflu/idf-ui-react/theme';

const brand = createThemeCss({ name: 'plum', light: { '--ids-primary': '#6b2f8f' }, dark: { '--ids-primary': '#d9b3f2' } });
const css = brand.css + '\n' + createDensityCss();

export function Area({ children }: { children: React.ReactNode }) {
  return <><style>{css}</style><section data-brand="plum" data-screen-density="compact">{children}</section></>;
}
```

| `data-screen-density` | `--ids-control-base-height` | `--ids-space-unit` |
| --- | --- | --- |
| `compact` (조밀) | 32px | 0.1875rem |
| `default` (기본) | 36px | 0.25rem |
| `comfortable` (여유) | 40px | 0.3125rem |

- 속성을 지정하지 않으면 본문 14px, 컨트롤 36px과 기존 브랜드 CSS가 그대로 적용됩니다. 밀도는 글자 크기, 색, 모서리를 바꾸지 않습니다.
- 컴포넌트의 `size`는 밀도의 높이를 기준으로 sm은 4px 낮추고 lg는 4px 높입니다. DataGrid의 `density`는 표의 행 크기를 따로 정합니다.
- 안쪽 영역의 밀도가 바깥 영역보다 우선합니다. 앱 클래스의 공개 변수는 밀도 CSS 다음에 불러오면 우선합니다. 밀도 영역 안에서는 `:root`의 `--ids-space-unit` 대신 영역의 값을 씁니다.
- 밀도와 조합할 브랜드에서는 `--ids-control-base-height`를 빼세요. 브랜드에 높이가 있으면 같은 영역이나 안쪽 테마 영역에서 그 값이 남을 수 있습니다. 이 값을 이미 쓰는 앱은 밀도를 지정하지 않으면 동작이 달라지지 않습니다.
- Portal로 `document.body`에 직접 렌더링하는 앱 요소는 영역의 속성을 따르지 않으므로 같은 속성을 지정합니다.
