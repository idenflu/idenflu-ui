# 여러 앱에서 브랜드 설정 공유하기

영업 앱과 운영 앱이 같은 CSS 파일을 읽게 합니다. 브랜드를 바꿀 때는 앱이나 업무 영역의 `data-brand`만 바꿉니다. [색상 예제](https://idenflu.github.io/idenflu-ui/#/foundations/colors)에서 두 앱을 나란히 놓고 밝은 화면과 어두운 화면을 비교할 수 있습니다.

| 방법 | 적합한 경우 | 배포 전 확인 |
| --- | --- | --- |
| [공개 변수로 CSS 작성](consumer-guide.md#브랜드-색) | 작은 변경을 직접 관리하거나 화면 조정에서 복사한 값이 이미 있을 때 | 모드별 선택·포커스·호버·누름 색과 대비를 직접 확인합니다. |
| [테마 편집기에서 내보내기](https://idenflu.github.io/idenflu-ui/#/theme-editor) | 브랜드 색·차트 팔레트·모서리·화면 밀도를 화면에서 확인하며 정할 때 | 라이트·다크의 상태별 대비와 미리보기를 확인합니다. 내보낸 CSS를 그대로 쓰거나 설정 JSON의 `brand`를 `createThemeCss`에 전달합니다. |
| 설정 파일에서 CSS 생성 | 여러 앱이 브랜드별 기본색과 크기를 공유할 때 | 빌드에서 키·값·참조를 검사하고 파생 색과 대비 안내를 받습니다. |

세 방법 모두 `styles.css`와 기존 `data-theme`를 사용합니다. 별도 Provider나 개인 설정 저장소가 필요하지 않습니다. 생성기를 쓰지 않는 앱은 기존 CSS만 불러오면 됩니다.

## 테마 편집기에서 정하고 비교하기

[테마 편집기](https://idenflu.github.io/idenflu-ui/#/theme-editor)에서 색을 정하는 순서는 다음과 같습니다.

1. **테마 열기**의 프리셋에서 화면에 맞는 시작점을 고르거나 브랜드 색을 직접 입력합니다. 프리셋을 열면 편집하던 값이 바뀌며, **이전 편집으로 되돌리기**로 되살릴 수 있습니다. 이 버튼은 다른 값을 고치기 전까지 표시합니다.
2. **컴포넌트 상태** 요약에 미달이 있으면 **상태별 결과 보기**를 누릅니다. 미달한 상태마다 글자와 배경의 실제 색, 그 색을 정한 토큰, 대비와 기준을 확인할 수 있습니다.
3. **권장 대비로 조정**이나 제안된 색의 **적용** 버튼을 누르면 브랜드 색을 컴포넌트 상태별 대비 기준에 맞게 조정합니다. 차트 색은 따로 정합니다.
4. **비교할 테마**에서 저장한 테마나 프리셋을 고릅니다. 같은 예제 화면을 나란히 보고, 설정과 대비 미달 수, 내보낸 CSS에서 달라지는 색 변수를 표로 확인합니다.
5. 계속 쓸 설정은 **테마 저장**에서 이름을 붙이고, 앱에는 **내보내기**의 CSS나 설정 JSON을 사용합니다.

### 상태별 대비에서 확인하는 것

브랜드 색을 쓰는 Button, Tabs, Segmented, Select 옵션, DatePicker 날짜, DataGrid 행, Link, Badge와 선택 컨트롤의 기본·호버·누름·포커스·선택 상태를 계산합니다. 글자는 4.5 대 1, 포커스와 선택을 알리는 경계는 3 대 1이 기준입니다. 계산한 색과 화면에 칠하는 8비트 색 중 낮은 대비로 판정합니다.

- 패키지 기본 파랑 `#1062d3`도 라이트에서 선택한 Select 옵션을 호버하면 4.06 대 1로 기준보다 낮습니다. 편집기는 이 결과를 그대로 보여주며 기본값을 바꾸지 않습니다.
- 비활성 상태, 성공·경고·오류 색, 고대비 모드는 확인하지 않습니다. 앱에서 바꾼 배경이나 추가한 CSS도 결과에 포함되지 않으므로 실제 화면에서 확인합니다.
- `createThemeCss`의 `warnings`는 배포 빌드에서 쓰는 검사이고, 상태별 대비는 편집기에서만 계산합니다. 빌드의 `warnings`가 비어 있어도 편집기에는 미달이 있을 수 있습니다.

### 차트 팔레트 정하기

라이트와 다크에서 네 가지 계열 색을 따로 정합니다. 선과 막대가 카드와 캔버스에 각각 3:1 이상으로 대비되는지, 두 계열이 같은 색을 쓰는지 확인합니다. 이 검사는 편집기에서만 실행합니다. 비슷한 두 색이 실제로 구분되는지는 마커와 선 모양을 함께 보고 판단하세요.

설정 JSON의 `brand.light`와 `brand.dark`에는 기본값에서 바꾼 색만 들어갑니다. 예를 들어 라이트의 첫째 색만 바꿀 때는 다음처럼 지정합니다.

```js
const { css } = createThemeCss({
  name: 'ocean',
  light: { '--ids-chart-series-1': '#205ba8' },
});
```

다크에서는 첫째 색도 패키지 기본값을 따릅니다. `--ids-chart-series-1`부터 `--ids-chart-series-4`까지 지원하는 패키지로 설정 JSON을 빌드하거나, 편집기에서 내보낸 CSS를 직접 사용하세요. 차트의 `colors`나 계열의 `color`를 지정하면 [해당 색이 우선합니다](../reference/charts.md#색-목록).

### 저장 범위와 실패할 때

- 편집 중인 값은 탭을 닫을 때까지 유지합니다. 이름을 붙여 저장한 테마는 같은 브라우저에만 남고 다른 기기나 사람과 공유되지 않습니다. 공유하려면 설정 JSON을 내려받아 저장소에 둡니다.
- 저장 이름은 40자까지 쓸 수 있고 파일 이름으로 쓰는 `data-brand`와 별개입니다. 최대 50개를 저장합니다.
- 같은 이름이 있으면 저장된 값과 지금 값을 함께 보여주고, **덮어쓰기**를 눌러야 바꿉니다. 그 사이 다른 탭에서 같은 이름을 바꿨다면 다시 묻습니다.
- 저장 공간이 부족하거나 브라우저가 저장소를 막으면 이유를 표시하고 기존 테마를 그대로 둡니다. 이때도 편집과 내보내기는 사용할 수 있습니다.
- 저장된 내용이 손상되면 지우지 않고 알립니다. **원본 내려받기**로 보관한 뒤 읽을 수 없는 항목만 지우거나 목록을 비웁니다. 일부만 손상됐다면 나머지 테마는 계속 쓸 수 있습니다.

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
- 색은 `tokens.json`의 `color` 키와 `BrandTheme`의 공개 컴포넌트 색을 씁니다. 버튼의 `--ids-primary-control-hover`, 입력창의 `--ids-border-field`, 차트의 `--ids-chart-series-1` 등을 직접 지정할 수 있습니다. 값은 `#RGB`, `#RRGGBB` 또는 다른 색을 참조하는 `var(--ids-primary)` 형식입니다. 참조 대상은 해당 모드에서 불투명한 색으로 계산할 수 있어야 합니다.
- `--ids-primary`에서 선택 행, 포커스, 버튼 배경과 글자색을 계산합니다. 기본 다크 강조색을 그대로 내보내면 버튼도 기본 조합인 진한 파랑과 흰 글자를 유지합니다. 버튼에만 다른 색을 쓰려면 `--ids-primary-control`을 지정합니다. 직접 지정한 상태 색이 파생값보다 우선합니다.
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
- DataGrid 머리글 높이는 `--ids-control-base-height`를 따릅니다. 기본 `density`는 기준 높이 + 12px, `compact`는 + 4px이므로 36px에서는 이전과 같은 48px와 40px입니다. 밀도 없이 이 변수만 바꾼 앱도 머리글이 같은 만큼 바뀝니다.
- 안쪽 영역의 밀도가 바깥 영역보다 우선합니다. 앱 클래스의 공개 변수는 밀도 CSS 다음에 불러오면 우선합니다. 밀도 영역 안에서는 `:root`의 `--ids-space-unit` 대신 영역의 값을 씁니다.
- 밀도와 조합할 브랜드에서는 `--ids-control-base-height`를 빼세요. 브랜드에 높이가 있으면 같은 영역이나 안쪽 테마 영역에서 그 값이 남을 수 있습니다. 이 값을 이미 쓰는 앱은 밀도를 지정하지 않으면 동작이 달라지지 않습니다.
- Portal로 `document.body`에 직접 렌더링하는 앱 요소는 영역의 속성을 따르지 않으므로 같은 속성을 지정합니다.

### 적용 기준과 측정값

| 화면 | 권장 밀도 | 확인할 것 |
| --- | --- | --- |
| 많은 행을 훑는 조회·관리 목록 | `compact` | 행 선택, 셀 편집, 키보드 초점 표시가 구분되는지 |
| 대부분의 업무 화면 | 미지정 또는 `default` | 기존 배치 그대로입니다. |
| 입력이 많고 터치하거나 천천히 확인하는 등록 화면 | `comfortable` | 긴 라벨과 오류가 줄을 바꿔도 버튼과 필드를 가리지 않는지 |

앱이 직접 배치하는 필드 사이, 버튼 사이의 간격은 px 대신 `--ids-space-02`, `--ids-space-03`처럼 간격 변수를 써야 영역의 밀도를 따릅니다. 아래는 720px 영역과 16px 루트 글자에서 잰 값입니다. 화살표는 DataGrid 머리글의 이전 값과 현재 값이며 나머지는 바뀌지 않았습니다.

| 항목 | `compact` | `default` · 미지정 | `comfortable` |
| --- | --- | --- | --- |
| md 버튼·입력 높이 | 32px | 36px | 40px |
| `size="sm"` / `"lg"` 높이 | 28 / 36px | 32 / 40px | 36 / 44px |
| 라벨·도움말·오류 사이 | 3px | 4px | 5px |
| `--ids-space-03`으로 둔 필드 사이 | 9px | 12px | 15px |
| 카드 안쪽 여백, 버튼 영역 위 간격 | 18px | 24px | 30px |
| 카드 버튼 사이 | 6px | 8px | 10px |
| FilterBar 줄 간격 / 높이 | 9 / 88px | 12 / 96px | 15 / 104px |
| Table 머리글 / 행 | 35 / 35px | 39 / 39px | 43 / 43px |
| DataGrid 머리글 / 행 | 48 → 44 / 35px | 48 / 39px | 48 → 52 / 43px |
| DataGrid `density="compact"` 머리글 / 행 | 40 → 36 / 29px | 40 / 31px | 40 → 44 / 33px |
| DataGrid 도구 모음 높이(여백·간격) | 52px (12px) | 64px (16px) | 76px (20px) |
| DataGrid 페이지 영역 높이 | 50px | 60px | 70px |

화면에 나란히 놓은 예제는 문서 사이트의 [Sizes · 화면 밀도 비교](https://idenflu.github.io/idenflu-ui/#/foundations/sizes?section=sizes-density-compare)에 있습니다.
