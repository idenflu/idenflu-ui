# React 컴포넌트 참조

설치와 스타일 설정은 [React 패키지 README](../../packages/react/README.md), 앱 적용과 HTML 마이그레이션은 [프로젝트 적용 가이드](../guides/consumer-guide.md)를 확인합니다.

## 목차

- [컴포넌트 범주](#컴포넌트-범주)
- [기본 색상과 경계](#기본-색상과-경계)
- [레이어·모션·그림자](#레이어모션그림자)
- [Badge](#badge)
- [필수 입력 표시](#필수-입력-표시)
- [필드 공통 속성](#필드-공통-속성)
- [ref](#ref)
- [검색 입력 지우기](#검색-입력-지우기)
- [숨김 라벨](#숨김-라벨)
- [Button 비활성 상태](#button-비활성-상태)
- [IconButton](#iconbutton)
- [팝업 위치](#팝업-위치)
- [열림 상태](#열림-상태)
- [DropdownMenu 구분선과 위험 항목](#dropdownmenu-구분선과-위험-항목)
- [TimePicker](#timepicker)
- [Tabs](#tabs)
- [DataGrid](#datagrid)
- [NumberField·DatePicker·DateRangePicker](#numberfielddatepickerdaterangepicker)
- [DateTimePicker·DateTimeRangePicker](#datetimepickerdatetimerangepicker)
- [중첩 팝업](#중첩-팝업)
- [Skeleton](#skeleton)
- [Select·SearchSelect·MultiSelect](#selectsearchselectmultiselect)
- [Tree](#tree)
- [Slides](#slides)
- [DataState](#datastate)
- [FileUpload](#fileupload)
- [Dialog·Drawer](#dialogdrawer)
- [Alert](#alert)
- [Toast](#toast)
- [Chip](#chip)
- [Divider](#divider)
- [Card](#card)
- [Grid·GridItem](#gridgriditem)
- [Table](#table)

## 기본 색상과 경계

텍스트·배경·일반 보더는 라이트·다크 모두 중립 회색을 사용합니다. 블루는 주요 동작·링크·선택·포커스·Info에 사용합니다.

### styles.css 기본값

`@idenflu/idf-ui-react/styles.css`만 불러온 앱에서 루트 요소가 계산하는 값입니다. Dark는 루트에 `data-theme="dark"`를 지정한 값이며, 같은 속성을 지정한 하위 영역도 이 값을 사용합니다. 공개 스타일의 색상 입력에서 생성하므로 색상을 바꾼 뒤 `npm run docs:tokens`로 갱신하며, `npm run check`가 최신 여부를 확인합니다.

<!-- generated:style-colors:start -->
| 토큰 | Light | Dark | 용도 |
| --- | --- | --- | --- |
| `--canvas` | `#FFFFFF` | `#1D1D1D` | 페이지 배경 |
| `--surface-raised` | `#FFFFFF` | `#292929` | 카드·패널·입력 배경 |
| `--surface` | `#F5F5F5` | `#292929` | 보조 영역 |
| `--surface-hover` | `#E8E8E8` | `#353535` | 중립 영역 호버 |
| `--surface-pressed` | `#DCDCDC` | `#424242` | 중립 영역 눌림 |
| `--surface-selected` | `#E5EFFF` | `#041F49` | 선택 항목 배경 |
| `--surface-disabled` | `#E8E8E8` | `#353535` | 비활성 컨트롤 배경 |
| `--surface-inverse` | `#4F4F4F` | `#B7B7B7` | 반전 영역 배경 |
| `--text` | `#1C1C1C` | `#E8E8E8` | 본문·제목 |
| `--text-secondary` | `#5D5D5D` | `#9F9F9F` | 보조 문구 |
| `--text-muted` | `#6B6B6B` | `#939393` | 부가 문구 |
| `--text-readonly` | `#5D5D5D` | `#ABABAB` | 읽기 전용 값 |
| `--text-disabled` | `#888888` | `#888888` | 비활성 문구 |
| `--text-danger` | `#C1332F` | `#E69389` | 오류·위험 문구 |
| `--text-on-color` | `#FFFFFF` | `#1D1D1D` | 채움색·반전 영역 위의 문구 |
| `--border` | `#CFCFCF` | `#4F4F4F` | 카드·패널의 구조 경계 |
| `--border-subtle` | `#DCDCDC` | `#353535` | 약한 경계 |
| `--border-disabled` | `#E8E8E8` | `#353535` | 비활성 컨트롤 경계 |
| `--control-border` | `#B7B7B7` | `#6B6B6B` | 입력창 경계 |
| `--control-border-hover` | `#939393` | `#939393` | 입력 경계 호버 |
| `--primary` | `#1062D3` | `#7FABEE` | 링크·선택·주요 버튼 배경 |
| `--focus` | `#1062D3` | `#7FABEE` | 키보드 포커스 |
<!-- generated:style-colors:end -->

`--border`는 카드·패널의 구조 경계, `--border-subtle`은 약한 경계입니다. 입력창은 더 선명한 `--control-border`를 사용하며 구조선과 독립적으로 조정합니다. 입력 경계 호버는 `--control-border-hover`를 사용하고 포커스·오류 표시는 유지합니다. 주요 버튼은 `--primary`로 채웁니다. 반전 영역은 `--surface-inverse` 배경에 `--text-on-color` 글자를 함께 사용합니다. 라이트에서는 캔버스와 카드가 흰색을 공유하고, 다크에서는 배경 명도 차이로 영역을 구분합니다.

키보드 포커스는 `--focus`로 표시합니다. `styles.css`는 라이트에서 Blue 500(`#1062D3`)을, 다크에서는 어두운 입력 배경과 3:1 이상 대비되도록 Blue 300(`#7FABEE`)을 사용합니다. 채움색이 포커스 링과 같을 수 있는 `Button`, 선택된 `Chip`, 달력의 선택일은 링 안쪽에 `--canvas` 색의 1px 선을 두어 링과 채움을 구분합니다. 오류 상태의 입력은 포커스 중에도 `--border-danger`로 표시합니다.

### 공개 색 토큰

앱이 읽거나 재정의할 수 있는 의미 색 토큰 전체입니다. 컴포넌트는 이 토큰과 원시 팔레트(`--color-*`)만 읽습니다. 이름과 분류는 `colors.css`에서 확인해 생성하므로 토큰을 추가·제거하면 `npm run docs:tokens`로 갱신해야 `npm run check`를 통과합니다.

<!-- generated:color-roles:start -->
| 분류 | 토큰 |
| --- | --- |
| 배경·표면 | `--canvas` · `--surface` · `--surface-raised` · `--surface-hover` · `--surface-pressed` · `--surface-selected` · `--surface-selected-hover` · `--surface-disabled` · `--surface-inverse` · `--overlay-backdrop` |
| 글자 | `--text` · `--text-secondary` · `--text-muted` · `--text-readonly` · `--text-disabled` · `--text-accent` · `--text-danger` · `--text-on-color` |
| 경계 | `--border` · `--border-strong` · `--border-hover` · `--border-subtle` · `--border-accent` · `--border-danger` · `--border-disabled` · `--border-dark` |
| 컨트롤 | `--control-border` · `--control-border-hover` · `--control-bg-hover` · `--control-bg-pressed` |
| 포커스 | `--focus` · `--focus-on-danger` |
| 주요 동작 | `--primary` · `--primary-hover` · `--primary-pressed` · `--primary-light` · `--primary-lighter` · `--primary-lightest` |
| 보조 동작 | `--secondary` · `--secondary-hover` · `--secondary-pressed` · `--secondary-darkest` |
| 정보 | `--info` · `--info-light` · `--info-lighter` · `--info-lightest` · `--info-dark` |
| 성공 | `--success` · `--success-light` · `--success-lighter` · `--success-lightest` · `--success-dark` |
| 경고 | `--warning` · `--warning-light` · `--warning-lighter` · `--warning-lightest` · `--warning-dark` |
| 위험 | `--danger` · `--danger-light` · `--danger-lighter` · `--danger-lightest` · `--danger-dark` · `--danger-hover` · `--danger-pressed` |
<!-- generated:color-roles:end -->

- 다크 테마의 `-light`·`-lighter`·`-lightest`도 라이트와 같이 기본색에서 캔버스 쪽으로 한 단계씩 가까워집니다. 다크 `--primary-hover`·`--primary-pressed`는 채움색을 밝게 섞어 캔버스에서 멀어지며, 루트의 `--primary`를 바꾸면 함께 바뀝니다.
- 원시 팔레트의 `--color-brand-100`~`--color-brand-900`은 같은 번호의 Blue 단계를 가리키는 브랜드 별칭입니다. `--primary` 계열, `--focus`, `--surface-selected`·`--surface-selected-hover`가 이 단계를 읽고 Info 계열은 Blue 단계를 그대로 읽습니다. 브랜드 색을 바꾸는 방법은 [브랜드 색](../guides/consumer-guide.md#브랜드-색)에 있습니다.
- 0.18.0에서 중복이거나 한 테마에만 있던 토큰을 제거했습니다. 앱 CSS는 아래처럼 바꿉니다.

| 제거한 토큰 | 대체 토큰 |
| --- | --- |
| `--disabled` | `--surface-disabled` |
| `--divider` | `--border-subtle` |
| `--selected-surface` | `--surface-selected` |
| `--canvas-inverse` · `--inverse-canvas` | `--surface-inverse` |
| `--text-inverse` | `--text-on-color` |
| `--surface-subtle` | `--surface` |
| `--border-inverse` · `--secondary-light` | 없음. 컴포넌트가 읽지 않던 값이므로 필요하면 앱 CSS에 정의합니다. |

## 레이어·모션·그림자

`styles.css`가 문서 루트에 제공하는 쌓임 순서, 전환 시간과 곡선, 그림자 단계입니다. 공개 스타일 입력에서 생성하므로 값을 바꾼 뒤 `npm run docs:tokens`로 갱신합니다. 앱은 같은 이름의 변수를 `:root`나 `[data-theme="dark"]`에 지정해 바꿉니다.

<!-- generated:style-scales:start -->
| 토큰 | Light | Dark | 용도 |
| --- | --- | --- | --- |
| `--z-focus` | `1` | `1` | 겹친 이웃 위의 포커스 표시 |
| `--z-sticky` | `100` | `100` | 앱의 고정 헤더·툴바 |
| `--z-dropdown` | `1000` | `1000` | Select·DropdownMenu·날짜 팝업 |
| `--z-popover` | `1000` | `1000` | Popover |
| `--z-dialog` | `1100` | `1100` | 모달이 아닌 Dialog·Drawer |
| `--z-toast` | `1200` | `1200` | Toast |
| `--z-tooltip` | `1300` | `1300` | Tooltip |
| `--motion-fast` | `120ms` | `120ms` | 호버·포커스·선택 상태 전환 |
| `--motion-normal` | `240ms` | `240ms` | Dialog·Drawer 등장, 진행률 변화 |
| `--motion-slow` | `320ms` | `320ms` | 넓은 영역의 이동 |
| `--motion-easing` | `ease-in-out` | `ease-in-out` | 상태 전환 곡선 |
| `--motion-easing-out` | `ease-out` | `ease-out` | 등장·값 변화 곡선 |
| `--shadow-popup` | `0 4px 16px rgb(0 0 0 / 10%)` | `0 4px 16px rgb(0 0 0 / 32%)` | Popover·DropdownMenu·날짜 팝업 |
| `--shadow-toast` | `0 4px 16px rgb(0 0 0 / 16%)` | `0 4px 16px rgb(0 0 0 / 40%)` | Toast |
| `--shadow-dialog` | `0 16px 48px rgb(20 20 20 / 12%)` | `0 16px 48px rgb(0 0 0 / 40%)` | Dialog·Drawer |
<!-- generated:style-scales:end -->

모달 `Dialog`·`Drawer`와 `Popover`·`DropdownMenu`·`Select`·`Tooltip`·날짜·시간 팝업은 브라우저가 지원하면 최상위 레이어(top layer)에 표시되어 앱의 z-index와 관계없이 위에 놓입니다. z-index 단계는 `Toast`, 모달이 아닌 `Dialog`·`Drawer`와 Popover API를 지원하지 않는 브라우저의 팝업 순서를 정합니다. 앱의 고정 헤더·툴바에 `--z-sticky`를 사용하면 패키지 팝업과 `Toast` 아래에 놓입니다. 다크 테마의 그림자는 어두운 배경에서도 떠 있는 표면을 구분하도록 더 짙습니다. 움직임 줄이기 설정에서는 `Dialog`·`Drawer` 등장과 진행률 변화 애니메이션을 표시하지 않습니다.

## 컴포넌트 범주

- 버튼: `Button`, `IconButton`
- 입력: `TextField`, `TextArea`, `NumberField`, `DatePicker`, `DateRangePicker`, `TimePicker`, `DateTimePicker`, `DateTimeRangePicker`, `Slider`, `FileUpload`
- 선택: `Select`, `SearchSelect`, `MultiSelect`, `Checkbox`, `Radio`, `Switch`, `Segmented`, `Chip`
- 탐색과 정보: `Tabs`, `Tree`, `Accordion`, `List`, `Table`, `DataGrid`, `Pagination`, `Stepper`, `Card`, `Avatar`, `Icon`, `Divider`
- 레이아웃: `Grid`, `GridItem`
- 피드백과 오버레이: `Badge`, `Alert`, `Progress`, `Spinner`, `Skeleton`, `Dialog`, `Drawer`, `Toast`, `Tooltip`, `Popover`, `DropdownMenu`, `Slides`
- 데이터 상태: `DataState`, `useDataState` (로딩·실패·빈 목록·검색 결과 없음·정상 목록)

입력과 선택 컴포넌트는 React의 `value`/`onValueChange` 또는 `defaultValue`를 사용합니다. `TextField` 등 네이티브 입력 래퍼는 일반적인 `onChange`를 사용합니다. 날짜와 숫자의 `onValueChange`는 값을 확정하거나 증감할 때 호출하며 숫자는 정밀도를 유지하는 문자열을 전달합니다. `DateRangePicker`의 값은 `[시작일, 종료일]`이며 값은 `YYYY-MM-DD` 또는 `null`입니다.

컴포넌트의 값 변경은 React 콜백으로 받고 폼 유효성 검사는 앱에서 관리합니다. 이전 HTML 런타임과 DOM 이벤트 API는 제거했으며, 전환 방법은 [프로젝트 적용 가이드](../guides/consumer-guide.md)를 참고하세요.

## Badge

`Badge`는 짧은 상태, 카테고리, 알림 개수 또는 새 알림 유무를 표시하는 `span`입니다. 텍스트 옆에는 `Badge`를 배치하고, 아이콘 위에 숫자나 점을 겹치려면 `BadgeAnchor`를 사용합니다. 버튼과 링크가 클릭을 담당하며, 선택하거나 필터링하는 분류에는 `Chip`을 사용합니다.

| 속성 | 타입 | 기본값 | 설명 |
| --- | --- | --- | --- |
| `size` | `'sm' \| 'md' \| 'lg'` | 상위 크기 또는 `md` | 상위 `data-size`를 따르며 명시하면 해당 배지의 크기를 우선합니다. |
| `color` | `'neutral' \| 'primary' \| 'success' \| 'warning' \| 'danger'` | `'neutral'` | 표시할 정보의 의미에 맞는 색상입니다. |
| `variant` | `'default' \| 'fill'` | `'default'` | 연한 배경 또는 상태색으로 채운 배경입니다. |
| `shape` | `'rounded' \| 'pill'` | `'rounded'` | `rounded`는 `--control-radius`를 따르고 `pill`은 라벨과 숫자 배지의 양끝을 둥글게 표시합니다. `dot`에는 지정하지 않습니다. |
| `dot` | `boolean` | `false` | 내용 없이 채워진 원을 표시합니다. 점의 지름은 SM·MD·LG 순서로 6·8·10px입니다. |
| `max` | `number` | — | `children`가 숫자이고 이 값보다 크면 `max+`를 표시합니다. 같은 값과 더 작은 값은 그대로 둡니다. |
| `children` | `ReactNode` | — | 짧은 문구, 숫자 또는 문구와 함께 쓰는 장식 아이콘입니다. |
| `className` | `string` | — | 배지에 추가할 CSS 클래스입니다. |

`dot`을 사용하면 `color`와 `size`로 점을 설정합니다. 문구와 숫자는 `children`으로 전달합니다. `max={99}`처럼 상한을 주면 `100`은 `99+`로 표시되고, 문구·아이콘과 `0` 숨김은 그대로 화면에서 결정합니다. `id`, `title`, `aria-*`, `data-*` 같은 표시용 속성을 전달할 수 있습니다. 크기를 생략하면 가장 가까운 상위 `data-size`를 따르고 상위 설정이 없으면 `md`가 됩니다. 크기 값은 배지에만 선언하므로 `data-size`를 지정한 다른 요소에는 배지 변수가 생기지 않습니다. `size="sm"`인 표에서 작은 배지를 표시하려면 배지에도 `size="sm"`을 지정합니다.

문서와 설치한 패키지는 같은 크기 규칙을 사용합니다. 다음 수치는 기본 설정 기준이며 사용자 글자 크기·행간 설정에 따라 글자와 높이가 커질 수 있습니다. 높이는 내용이 잘리지 않도록 필요한 여유를 유지합니다.

| 크기 | 높이 | 글자 | 행간 | 아이콘 | 좌우 여백 |
| --- | --- | --- | --- | --- | --- |
| `sm` | 20px | 12px | 16px | 12px | 6px |
| `md` | 24px | 13px | 18px | 14px | 8px |
| `lg` | 28px | 14px | 20px | 16px | 10px |

개별 배지는 `size`를 지정하면 높이, 글자, 바로 안쪽에 배치한 아이콘, 점과 여백이 함께 조정됩니다. 개별 SVG 아이콘에 `size`를 지정하면 그 크기가 적용됩니다. 테마에서 배지 전체의 글자와 행간을 조정할 때는 루트의 `--badge-base-font-size`와 `--badge-base-line-height`에 길이 단위를 사용합니다.

```tsx
import { Badge, Icon } from '@idenflu/idf-ui-react';

export function StatusBadges() {
  return <>
    <Badge size="sm" color="success">완료</Badge>
    <Badge size="md" color="success"><Icon name="check-circle" />완료</Badge>
    <Badge size="lg" color="success" variant="fill">
      <Icon name="check-circle" />완료
    </Badge>
    <div data-size="sm">
      <Badge>SM 상속</Badge>
      <Badge size="md">MD 지정</Badge>
    </div>
  </>;
}
```

### BadgeAnchor

- `children`은 위치 기준이 되는 아이콘이나 텍스트입니다.
- `badge`에 겹칠 `Badge`를 전달합니다. 생략하거나 `null`을 전달하면 기준 요소만 표시합니다.
- `offset`은 `top`, `bottom`, `left`, `right`를 px 단위로 받습니다. 각 축에서 한 방향을 지정할 수 있으며 생략한 축은 `top: 0` 또는 `right: 0`을 적용합니다. 음수는 바깥쪽으로 이동합니다. `left`와 `right`는 RTL에서도 물리적 방향을 가리킵니다.

버튼의 접근 가능한 이름에 배지의 의미를 포함하고, 이름으로 전달한 배지에는 `aria-hidden`을 지정합니다.

```tsx
import { Badge, BadgeAnchor, Icon, IconButton } from '@idenflu/idf-ui-react';

export function NotificationButton({ unread }: { unread: boolean }) {
  return (
    <IconButton label={unread ? '알림, 읽지 않은 알림 있음' : '알림'}>
      <BadgeAnchor
        badge={unread ? <Badge color="danger" size="sm" dot aria-hidden /> : null}
        offset={{ top: -2, right: -2 }}
      >
        <Icon name="bell" />
      </BadgeAnchor>
    </IconButton>
  );
}
```

## 필수 입력 표시

`TextField`, `TextArea`, `NumberField`, `Select`, `SearchSelect`, `MultiSelect`와 날짜·시간 입력은 `required`를 지정하면 라벨 옆에 `필수`를 표시합니다. `label`에는 필드 이름을 전달하세요. `hideLabel`을 사용하는 필드는 라벨과 표시를 함께 숨깁니다.

## 필드 공통 속성

라벨이 있는 입력 컴포넌트는 같은 이름의 속성을 같은 요소에 적용합니다. 대상은 `TextField`, `TextArea`, `NumberField`, `Select`, `SearchSelect`, `MultiSelect`, `DatePicker`, `DateRangePicker`, `TimePicker`, `DateTimePicker`, `DateTimeRangePicker`, `FileUpload`입니다.

| 속성 | 타입 | 기본값 | 설명 |
| --- | --- | --- | --- |
| `hideLabel` | `boolean` | `false` | 라벨을 화면에서 숨기고 접근 가능한 이름으로 유지합니다. 숨긴 라벨에는 필수 표시를 그리지 않고, `labelPosition="left"`의 라벨 열도 없앱니다. |
| `error` | `ReactNode` | — | 필드 아래의 오류 문구입니다. 컨트롤을 `aria-invalid`로 표시하고 설명으로 연결합니다. `null`·`undefined`·`false`·빈 문자열은 오류가 없는 것으로 봅니다. 네이티브 폼 검증을 사용하는 숫자·날짜·시간 입력은 `setCustomValidity`에 오류의 글자를 전달하고, 글자가 없는 노드는 `입력값을 확인해주세요.`로 대신합니다. |
| `className` | `string` | — | 라벨·컨트롤·도움말·오류를 감싼 바깥 요소에 추가합니다. 모든 필드가 같은 요소에 적용합니다. |
| `classNames` | `FieldClassNames` · `SelectClassNames` | — | 내부 요소에 기본 클래스 뒤로 클래스를 추가합니다. 지원하지 않는 키는 TypeScript에서 오류입니다. |

`classNames`의 키는 그 요소를 그리는 속성 이름(`label`, `helperText`, `error`, `description`)이나 요소의 역할(`input`, `trigger`, `popup`, `option`)을 따릅니다.

| 컴포넌트 | 키 |
| --- | --- |
| `TextField`, `TextArea`, `NumberField`, 날짜·시간 입력, `FileUpload` | `label` · `input` · `helperText` · `error`. 범위 입력은 두 `input`에 모두 적용합니다. |
| `Select`, `SearchSelect`, `MultiSelect` | `label` · `trigger` · `popup` · `option` · `helperText` · `error`. 네이티브 입력이 없으므로 보이는 입력 상자를 `trigger`로 지정합니다. |
| `Checkbox`, `Radio`, `Switch` | `label` · `input` · `description` |
| `Slider` | `label` · `input` |

`Checkbox`·`Radio`·`Switch`도 `className`을 바깥 요소에 적용하고 `hideLabel`을 지원합니다. 오류는 묶음 단위로 `fieldset`에 표시하므로 개별 `error`는 없습니다. `Slider`는 `label`을 지정하면 라벨과 입력을 감싼 필드 요소를 만들고 `className`을 그 바깥 요소에 적용합니다. `label`이 없으면 `input` 자체가 바깥 요소이므로 `className`도 `input`에 붙습니다. 라벨 유무와 관계없이 입력에는 `classNames.input`, 라벨에는 `classNames.label`을 사용합니다. `Segmented`는 라벨과 문구가 없는 단일 컨트롤이므로 `className`을 그룹 루트에 적용하며 `classNames`·`hideLabel`은 없습니다.

```tsx
<TextField label="이름" className="profile-name" classNames={{ input: 'profile-name-input' }} />
<DateRangePicker label="기간" hideLabel className="report-period" />
<Select label="팀" options={options} className="team-field" classNames={{ trigger: 'team-trigger' }} />
```

## ref

공개 컴포넌트는 `React.forwardRef`로 ref를 전달하므로 React 18과 19에서 같은 방식으로 사용합니다. 입력 컴포넌트의 ref는 포커스를 받는 실제 입력을, 그 밖의 컴포넌트는 렌더링한 바깥 요소를 가리킵니다.

| 컴포넌트 | ref가 가리키는 요소 |
| --- | --- |
| `TextField`, `NumberField`, 날짜·시간 입력, `FileUpload`, `Slider`, `Checkbox`, `Radio`, `Switch` | 실제 `input`. 범위 입력은 시작 `input`입니다. |
| `TextArea` | `textarea` |
| `Select`·`MultiSelect` / `SearchSelect` | 트리거 `button` / 검색 `input` |
| `Button`, `IconButton`, `DropdownMenuItem`, `SelectableListItem` | `button` |
| `Chip` | 본문 `button`. `closable` 칩은 제거 버튼입니다. |
| `Dialog`, `Drawer` | `dialog` |
| `Tooltip` | 트리거를 감싼 `span` |
| `Popover`, `DropdownMenu` | 트리거와 팝업을 감싼 `div` |
| `DataGrid` / `DataGridCellEditor` | 그리드 루트 `div` / 편집 `input` |
| `Pagination` · `Stepper` · `List` · `ListItem` · `Card` | `nav` · `ol` · `ul` · `li` · `article` |
| `Slides`, `DataState` | 영역을 감싼 `section`. `SlideTitle`·`SlideDescription`은 제목·문단 요소입니다. |
| `Tree` / `Spinner` | 트리 루트 `div` / `status` 역할의 `span` |
| `Alert`, `Badge`, `BadgeAnchor`, `Avatar`, `Icon`, `Skeleton`, `Tabs`, `Segmented`, `Toast`, `CodeBlock`, `CircleProgress`, `SegmentedProgress`, `SelectableList`과 각 하위 요소 | 렌더링한 바깥 요소 |

`LocaleProvider`와 `ToastProvider`는 DOM 요소를 렌더링하지 않으므로 ref를 받지 않습니다.

```tsx
const dialogRef = React.useRef<HTMLDialogElement>(null);
const tabsRef = React.useRef<HTMLDivElement>(null);

<Dialog ref={dialogRef} open={open} onOpenChange={setOpen} aria-labelledby="dialog-title">…</Dialog>
<Tabs ref={tabsRef} label="설정" items={items} />
```

## 검색 입력 지우기

`TextField type="search"`는 값이 있을 때 공통 `idsField-action` 스타일의
지우기 버튼을 표시합니다. 클릭하면 일반 `onChange`에 빈 문자열을 전달하고
입력에 포커스합니다. `readOnly`·`disabled`에서는 숨기며, `action`을 지정하면
사용자가 전달한 동작을 우선합니다.

## 숨김 라벨

모든 필드와 `Checkbox`·`Radio`·`Switch`는 `hideLabel`로 화면의 라벨과 라벨 여백을 숨깁니다. `label`은 계속 필수이며 스크린 리더에 연결됩니다. 제목이나 플레이스홀더로 입력 목적이 드러나는 검색·필터 툴바나 표의 행 선택에 사용합니다. `labelPosition="left"`와 함께 사용하면 좌측 라벨 공간도 제거합니다.

`Slider`의 `label`은 선택 사항입니다. 지정하면 같은 필드 라벨을 범위 입력에 연결하고 `hideLabel`로 숨길 수 있으며, `className`은 라벨과 입력을 감싼 바깥 요소에 적용됩니다. 입력에 클래스를 붙일 때는 `classNames.input`을 사용합니다. 생략하면 지금처럼 입력만 렌더링하므로 `aria-label`이나 `aria-labelledby`로 이름을 붙입니다.

| 속성 | 타입 | 기본값 | 설명 |
| --- | --- | --- | --- |
| `label` | `ReactNode` | 필수 | 화면에서 숨겨도 접근 가능한 이름을 제공합니다. |
| `hideLabel` | `boolean` | `false` | 라벨 표시와 라벨 여백을 제거합니다. |

```tsx
import { useState } from 'react';
import { Icon, MultiSelect, SearchSelect, Select, TextField } from '@idenflu/idf-ui-react';
import '@idenflu/idf-ui-react/styles.css';

const teams = [
  { value: 'design', label: '디자인' },
  { value: 'development', label: '개발' },
];

export function ProjectFilters() {
  const [query, setQuery] = useState('');
  const [status, setStatus] = useState('all');
  const [selectedTeams, setSelectedTeams] = useState<string[]>([]);
  const [ownerTeam, setOwnerTeam] = useState('');

  return <div style={{ display: 'grid', gap: 16 }}>
    <div role="group" aria-label="프로젝트 필터"
      style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
      <TextField label="프로젝트 검색" hideLabel type="search"
        placeholder="프로젝트 검색" value={query}
        onChange={event => setQuery(event.target.value)}
        prefix={<Icon name="search" />} prefixDecorative />
      <Select label="프로젝트 상태" hideLabel value={status}
        onValueChange={setStatus} options={[
          { value: 'all', label: '전체 상태' },
          { value: 'active', label: '진행 중' },
        ]} />
      <MultiSelect label="참여 팀" hideLabel options={teams}
        placeholder="참여 팀" value={selectedTeams}
        onValueChange={setSelectedTeams} clearable />
    </div>
    <SearchSelect label="담당 팀 검색" hideLabel options={teams}
      placeholder="담당 팀 검색" value={ownerTeam} onValueChange={setOwnerTeam} />
  </div>;
}
```

## Button 비활성 상태

기존 `disabled` 속성을 사용합니다. 비활성 상태에서는 `color`와 관계없이 `variant`의 형태만 유지하며 `Button`과 `IconButton`에 같은 규칙을 적용합니다.

| variant | 비활성 표시 |
| --- | --- |
| `default` | 비활성 채움(`--surface-disabled`)과 비활성 텍스트(`--text-disabled`) |
| `outline` | 투명 배경과 비활성 테두리(`--border-disabled`), 비활성 텍스트 |
| `ghost` | 배경·테두리 없는 비활성 텍스트 |

색상은 라이트·다크 테마와 사용자 색상 설정을 따릅니다. 전체 요소의 opacity를 낮추지 않으며 SM·MD·LG 크기를 유지합니다. 비활성 버튼은 클릭·Tab 포커스에서 제외하고 hover·눌림 색상도 바뀌지 않습니다. 강제 색상 모드에서는 브라우저의 시스템 색을 따릅니다.

비활성 색을 바꾸려면 버튼이나 상위 영역에서 `--surface-disabled`, `--text-disabled`, `--border-disabled`를 재정의합니다.

## Tooltip

클릭이나 Escape로 숨긴 뒤에도 트리거에 다시 호버하면 지정한 `enterDelay` 후 열립니다. 트리거에 키보드 포커스가 남아 있어도 재호버 동작을 사용할 수 있습니다.

`placement`로 `top`, `bottom`, `left`, `right` 중 우선 배치 방향을 지정합니다. 기본값은 `top`입니다. 위·아래에서는 트리거의 가로 중앙, 좌·우에서는 세로 중앙에 맞춥니다. 지정한 방향의 공간이 부족하면 반대 방향을 시도하고, 화면 가장자리에서는 위치를 보정합니다.

`enterDelay`와 `leaveDelay`는 포인터가 진입하거나 이탈한 뒤 표시·숨김까지 기다리는 밀리초이며 기본값은 각각 `0`입니다. 키보드 포커스 시에는 즉시 표시되고 포커스가 벗어나면 `leaveDelay`가 적용됩니다. Escape 또는 클릭으로 닫을 때는 즉시 숨겨집니다. `open`을 지정하면 호버·포커스와 관계없이 그 값대로 표시하고, 호버·포커스·Escape·클릭은 `onOpenChange`로 요청만 전달합니다.

```tsx
<Tooltip content="도움말" placement="bottom" enterDelay={500} leaveDelay={200}>
  <Button>정보</Button>
</Tooltip>
```

## IconButton

`IconButton`은 아이콘 전용 `Button`이며 기본 스타일은 `ghost`, 기본 색상은 `secondary`입니다. 필수 `label`은 접근 가능한 이름입니다. 툴팁이 필요한 버튼에 `tooltip`으로 내용을 전달합니다. `Button`의 `variant`, `color`, `size`, `disabled`, 네이티브 이벤트와 실제 버튼을 가리키는 `ref`를 지원합니다.

| 속성 | 타입 | 기본값 | 설명 |
| --- | --- | --- | --- |
| `label` | `string` | 필수 | 버튼의 접근 가능한 이름입니다. |
| `children` | `ReactNode` | 필수 | 표시할 아이콘입니다. |
| `tooltip` | `ReactNode \| false` | `undefined` | 툴팁 내용입니다. 생략하거나 `false`를 지정하면 툴팁을 렌더링하지 않습니다. |
| `tooltipPlacement` | `'top' \| 'bottom' \| 'left' \| 'right'` | `'top'` | 툴팁을 표시할 방향입니다. `Tooltip`의 `placement`와 같습니다. |
| `tooltipEnterDelay` | `number` | `0` | 포인터가 들어온 뒤 툴팁이 표시되기까지의 시간(ms)입니다. 키보드 포커스에서는 즉시 표시합니다. |
| `tooltipLeaveDelay` | `number` | `0` | 포인터가 떠난 뒤 툴팁이 숨겨지기까지의 시간(ms)입니다. |
| `variant` | `'default' \| 'outline' \| 'ghost'` | `'ghost'` | `Button`과 같은 외형입니다. |
| `color` | `'primary' \| 'secondary' \| 'danger'` | `'secondary'` | `Button`과 같은 색상입니다. |
| `size` | `'sm' \| 'md' \| 'lg'` | 기본 컨트롤 크기 | `Button`과 같은 크기입니다. |

```tsx
import { useState } from 'react';
import { Icon, IconButton } from '@idenflu/idf-ui-react';
import '@idenflu/idf-ui-react/styles.css';

export function BookmarkButton() {
  const [bookmarked, setBookmarked] = useState(false);
  return <IconButton label="북마크" variant="outline" size="md"
    tooltip="북마크 저장 상태를 전환합니다." tooltipPlacement="bottom"
    tooltipEnterDelay={500} tooltipLeaveDelay={300}
    aria-pressed={bookmarked} onClick={() => setBookmarked(value => !value)}>
    <Icon name="bookmark" />
  </IconButton>;
}
```

## 팝업 위치

떠 있는 요소의 위치는 `placement` 하나로 지정합니다. 값은 공개 타입 `Placement`의 어휘(`top`·`bottom`·`left`·`right`, 그리고 각 방향 뒤에 붙는 `-start`·`-end`)를 쓰며, 각 컴포넌트는 지원하는 값만 받습니다. `-start`와 `-end`는 글의 방향을 따라 RTL에서 반대로 배치됩니다.

| 컴포넌트 | 지원 값 | 기본값 | 공간이 부족할 때 |
| --- | --- | --- | --- |
| `Tooltip`·`IconButton`(`tooltipPlacement`) | `'top' \| 'bottom' \| 'left' \| 'right'` | `'top'` | 반대쪽이 더 넓으면 반대쪽에 표시 |
| `Popover`, `DropdownMenu` | `'bottom-start' \| 'bottom' \| 'bottom-end'` | `'bottom-start'` | 아래 공간이 부족하고 위에 공간이 있으면 위로 표시 |

`Popover`와 `DropdownMenu`는 패널을 트리거 아래의 시작점·가운데·끝점에 맞추고, 화면의 가로 경계를 벗어나면 위치를 자동 보정합니다.

```tsx
import { useState } from 'react';
import { Button, DropdownMenu, DropdownMenuItem, Popover } from '@idenflu/idf-ui-react';
import '@idenflu/idf-ui-react/styles.css';

export function ToolbarPopups() {
  const [view, setView] = useState('list');
  return <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
    <Popover trigger={<Button variant="outline">표시 설정</Button>} label="표시 설정" placement="bottom-end">
      <strong>표시 설정</strong>
      <p>목록의 추가 정보를 확인합니다.</p>
    </Popover>
    <DropdownMenu trigger={<Button variant="outline">보기 방식</Button>} label="보기 방식" placement="bottom" onSelect={setView}>
      <DropdownMenuItem value="list">목록 보기</DropdownMenuItem>
      <DropdownMenuItem value="grid">격자 보기</DropdownMenuItem>
    </DropdownMenu>
    <p role="status">선택한 보기: {view}</p>
  </div>;
}
```

`Popover`와 `DropdownMenu`의 `trigger`는 버튼 요소입니다. Popover의 아이콘 전용 트리거에는 접근 가능한 이름을 지정하세요. 커스텀 컴포넌트는 전달받은 props와 ref를 실제 버튼에 전달해야 합니다. 항목은 `DropdownMenuItem` children으로 지정하며, 아이콘은 장식용입니다.

`Popover`의 내용은 비모달 대화 상자(`role="dialog"`)이며 트리거에 `aria-haspopup="dialog"`·`aria-expanded`·`aria-controls`를 추가합니다. `label`을 생략하면 트리거의 이름을 `aria-labelledby`로 연결합니다. 포커스가 트리거와 팝오버 내용 밖으로 나가면 `DropdownMenu`처럼 닫히며, 내용이 포털로 띄운 요소로 이동한 포커스는 안쪽으로 봅니다.

`DropdownMenu`를 Enter·Space·↓로 열면 첫 번째 활성 항목에, ↑로 열면 마지막 활성 항목에 포커스합니다. 포인터로 열면 트리거에 포커스가 남습니다. 열린 메뉴에서 문자를 입력하면 그 문자로 시작하는 다음 활성 항목으로 이동하며, 0.5초 안에 이어 입력한 문자는 하나의 검색어로 봅니다. `label`을 생략하면 트리거의 이름을 메뉴 이름으로 연결합니다.

## 열림 상태

`Dialog`·`Drawer`·`Popover`·`DropdownMenu`·`Tooltip`은 열림 상태를 `open`·`defaultOpen`·`onOpenChange`로 다룹니다. `open`을 지정하면 앱이 상태를 제어하며, 컴포넌트는 Escape·바깥 클릭·트리거 조작 같은 열기·닫기 요청을 `onOpenChange`로 전달하고 표시는 `open`을 따릅니다. `open`을 생략하면 컴포넌트가 상태를 직접 관리하고 `defaultOpen`(기본값 `false`)으로 처음 상태를 정합니다. 이때도 상태가 바뀔 때마다 `onOpenChange`가 호출됩니다.

```tsx
// 앱이 제어합니다.
<Dialog open={open} onOpenChange={setOpen} aria-labelledby="settings-title">…</Dialog>
// 처음부터 열고 Escape·배경 클릭·method="dialog" 폼 제출로 스스로 닫습니다.
<Dialog defaultOpen onOpenChange={next => { if (!next) onDone(); }}>…</Dialog>
// 메뉴는 스스로 열고 닫으며, 열릴 때만 앱에 알립니다.
<DropdownMenu trigger={<Button>작업</Button>} onSelect={run} onOpenChange={next => { if (next) load(); }}>…</DropdownMenu>
```

## DropdownMenu 구분선과 위험 항목

`DropdownMenu`의 `size`는 모든 메뉴 항목의 세로 간격을 조절합니다. `sm`, `md`, `lg` 순서로 기본 최소 높이는 32px, 36px, 40px이고, 상하 패딩은 각각 4px, 8px, 12px입니다. 기본값은 `md`이며 트리거의 크기는 트리거에서 지정합니다.

`DropdownMenuDivider`를 일반 작업과 삭제 항목 사이에 배치합니다. `DropdownMenuItem`의 `color="danger"`는 텍스트와 아이콘을 강조하며, 생략 시 기본값은 `default`입니다. 방향키 탐색은 구분선을 건너뜁니다.

클릭이나 Enter·Space로 메뉴를 열면 트리거에 포커스가 유지됩니다. 트리거에서 ↓를 누르면 첫 번째 활성 항목으로, ↑를 누르면 마지막 활성 항목으로 이동합니다. 메뉴가 닫혀 있으면 방향키로 열면서 해당 항목으로 이동합니다.

이 예제는 `onSelect`가 받은 값을 메뉴 아래에 표시합니다.

```tsx
import { useState } from 'react';
import { Button, DropdownMenu, DropdownMenuDivider, DropdownMenuItem, Icon } from '@idenflu/idf-ui-react';
import '@idenflu/idf-ui-react/styles.css';

export function ProjectMenu() {
  const [selected, setSelected] = useState('');

  return (
    <>
      <DropdownMenu trigger={<Button>더보기</Button>} label="프로젝트 작업" size="sm" onSelect={setSelected}>
        <DropdownMenuItem value="수정">수정</DropdownMenuItem>
        <DropdownMenuItem value="복제">복제</DropdownMenuItem>
        <DropdownMenuDivider />
        <DropdownMenuItem value="삭제" color="danger" icon={<Icon name="trash" />}>
          삭제
        </DropdownMenuItem>
      </DropdownMenu>
      <p role="status">{selected && `선택한 작업: ${selected}`}</p>
    </>
  );
}
```

## TimePicker

`TimePicker`는 날짜나 시간대가 없는 24시간제 시간을 입력합니다. `value`·`defaultValue`·`onValueChange`는 `HH:mm` 문자열 또는 빈 값 `null`을 사용하며, `value`가 `undefined`일 때만 비제어 방식으로 동작합니다. 직접 입력한 `HHmm`은 Enter나 포커스 이동으로 확정할 때 `HH:mm`으로 정규화합니다. 형식·범위가 잘못된 입력은 오류를 표시하고 이전 확정값을 유지합니다.

| 속성 | 타입 | 기본값 | 설명 |
| --- | --- | --- | --- |
| `label` | `ReactNode` | 필수 | 입력 라벨이며 문자열이면 시간 선택 패널의 이름에도 사용합니다. |
| `value` / `defaultValue` | `string \| null` | `defaultValue: null` | 확정된 시간 또는 비제어 초기값입니다. |
| `onValueChange` | `(value: TimeValue) => void` | — | 확정값이 바뀔 때 호출합니다. 제어형에서는 부모 상태를 갱신합니다. |
| `min` / `max` | `string` | 제한 없음 | `00:00`~`23:59`의 `HH:mm` 형식이며 양 끝을 포함합니다. `min <= max`로 지정합니다. |
| `minuteStep` | `number` | `1` | 60을 나누어떨어지게 하는 1~60 사이의 정수입니다. 목록과 직접 입력 모두 적용합니다. |
| `name` | `string` | — | 폼에 확정된 `HH:mm`을 제출하며 빈 값은 빈 문자열로 제출합니다. |

패널에서 고른 시·분은 `확인`을 누르기 전까지 임시값입니다. `취소`·Escape·바깥 클릭으로 닫으면 기존 확정값을 유지합니다. `required`, `readOnly`, `disabled`, `size="sm | md | lg"`, `helperText`, `error`도 지원합니다. 필수가 아닌 입력을 비우고 확정하면 `null`을 전달합니다.

```tsx
import { useState } from 'react';
import { TimePicker, type TimeValue } from '@idenflu/idf-ui-react';
import '@idenflu/idf-ui-react/styles.css';

export function ReminderTime() {
  const [time, setTime] = useState<TimeValue>('09:00');
  return <TimePicker label="알림 시간" name="reminderTime"
    value={time} onValueChange={setTime}
    min="09:00" max="18:00" minuteStep={15} required
    helperText="09:00부터 18:00까지 15분 단위로 선택합니다." />;
}
```

## Tabs

`Tabs`는 기본 가로형이며 `orientation="vertical"`을 지정하면 왼쪽 탭 목록과 오른쪽 내용으로 배치합니다. 가로형은 ←·→, 세로형은 ↑·↓로 이동하고 Home·End로 처음과 마지막 탭을 선택합니다. 비활성 탭은 건너뛰며 탭 전환 시 입력값을 유지합니다. `value`·`onValueChange`로 선택 상태를 제어할 수 있습니다. `size="sm | md | lg"`는 탭 버튼의 높이를 정하며 기본값은 `md`입니다.

```tsx
import { Tabs } from '@idenflu/idf-ui-react';

<Tabs label="설정 분류" orientation="vertical" items={[
  { value: 'general', label: '기본 정보', content: <p>워크스페이스 기본 정보</p> },
  { value: 'notifications', label: '알림', content: <p>이메일과 활동 알림</p> },
  { value: 'security', label: '보안', disabled: true, content: <p>관리자 전용</p> },
]} />
```

## DataGrid

`Table`은 읽기 중심의 표를 구성하는 기본 요소입니다. `DataGrid<T>`는 전달한 `rows`를 검색·필터·정렬하고 선택·페이지 이동·열 조작·편집을 조합하는 목록입니다. 기본 본문은 14px이며 기존 테이블의 회색 경계, 상태 색상과 다크 모드 토큰을 사용합니다.

밀도·표시 열·CSV와 선택 관련 작업은 상단 툴바의 아이콘 버튼으로 제공합니다. 선택하면 제목 옆에 선택 건수를 표시하고, 같은 툴바에서 선택 내보내기·해제와 `selectionActions`를 사용합니다. 각 아이콘은 접근 가능한 이름과 툴팁을 제공합니다. 밀도는 `defaultDensity` 또는 `density`·`onDensityChange`로 관리하며 `showDensityToggle={false}`로 버튼을 숨깁니다. 기존처럼 `density`만 전달하면 읽기 전용 설정으로 유지합니다.


```tsx
import { useState } from 'react';
import { DataGrid, type DataGridColumn, type DataGridSort } from '@idenflu/idf-ui-react';
import '@idenflu/idf-ui-react/styles.css';

type Project = { id: string; name: string; hours: number };
const columns: DataGridColumn<Project>[] = [
  { id: 'name', header: '프로젝트', accessor: row => row.name,
    width: 260, pinned: 'start', filter: 'text', editable: true,
    validate: value => value.trim() ? undefined : '이름을 입력해주세요.' },
  { id: 'hours', header: '시간', accessor: row => row.hours,
    align: 'end', filter: 'number', editable: true, editor: 'number',
    validate: value => value.trim() && Number(value) >= 0
      ? undefined : '0 이상 입력해주세요.' },
];

export function ProjectGrid() {
  const [rows, setRows] = useState<Project[]>([
    { id: 'p1', name: '디자인 시스템', hours: 24 },
    { id: 'p2', name: '브랜드 가이드', hours: 16 },
  ]);
  const [selected, setSelected] = useState<string[]>([]);
  const [sortModel, setSortModel] = useState<DataGridSort[]>([]);
  return <DataGrid label="프로젝트 목록" rows={rows} columns={columns}
    getRowId={row => row.id} getRowLabel={row => row.name}
    selectable selectedRowIds={selected} onSelectedRowIdsChange={setSelected}
    sortModel={sortModel} onSortModelChange={setSortModel}
    defaultPageSize={5} pageSizeOptions={[5, 10, 20]}
    exportable exportFileName="projects.csv" maxHeight={400}
    onCellEdit={({ rowId, columnId, value }) => {
      setRows(current => current.map(row => row.id === rowId
        ? { ...row, [columnId]: columnId === 'hours'
          ? Number(value) : value.trim() }
        : row));
    }} />;
}
```

| 영역 | 동작과 옵션 |
| --- | --- |
| 열 정의 | `id`·`header`·`accessor`가 필수입니다. `cell`로 표시를 바꿔도 검색·정렬·CSV는 accessor의 원본 값을 사용합니다. |
| 검색 | 기본 제공. `searchable={false}`로 숨기고 `searchLabel`로 이름을 지정합니다. `query`·`defaultQuery`·`onQueryChange`로 상태를 연결합니다. 열의 `searchAccessor`로 검색할 문자열을 추가할 수 있습니다. |
| 필터 | 열에 `filter="text | number | select | multi-select"`를 지정합니다. 텍스트 포함·숫자 최솟값/최댓값·선택값 일치를 지원합니다. select·multi-select의 `filterOptions`는 `{value,label}[]`입니다. multi-select는 같은 열의 선택값을 OR로, 전체 검색과 다른 열의 필터는 AND로 적용합니다. 복수 필터에는 팝업 검색과 첫 항목·나머지 개수 요약을 제공합니다. |
| 필터 상태 | `filters`·`defaultFilters`·`onFiltersChange`를 사용합니다. `DataGridFilters`는 열 ID를 키로 text/select의 문자열, multi-select의 `string[]` 또는 number의 `{min?:string,max?:string}`를 저장합니다. 빈 배열·키 생략은 전체 조회이며 마지막 항목 해제 시 빈 배열을 전달합니다. |
| 컬럼 필터 토글 | `showColumnFilterToggle`은 기본 `false`이며 이때 필터 가능한 열의 필터 행과 조건을 항상 적용합니다. `true`이면 상단 `columnFilters` 토글을 표시하고 닫은 상태로 시작합니다. 켜면 필터 행과 조건을 적용하며, 끄면 숨기고 `onFiltersChange({})`로 초기화를 요청합니다. 비제어 필터는 비우고 제어 필터는 부모 상태에서 갱신합니다. |
| 정렬 | 클릭은 단일 정렬, Shift+클릭은 기존 조건을 유지하는 다중 정렬입니다. 오름차순 → 내림차순 → 해제 순서이며 빈 값은 각 조건에서 마지막입니다. 열의 `sortable={false}`로 해제합니다. 화살표 옆 숫자는 정렬 우선순위입니다. |
| 정렬 상태 | `sortModel`·`defaultSortModel`·`onSortModelChange`는 우선순위 순서의 `{columnId,direction:'asc'|'desc'}[]`를 사용합니다. 모든 조건이 같은 행은 원래 순서를 유지합니다. 기존 `sort`·`defaultSort`·`onSortChange`는 첫 정렬 조건과 호환되며, 제어형 다중 정렬은 `sortModel`로 연결하세요. 두 제어형 값을 함께 주면 `sortModel`이 우선합니다. |
| 행 선택 | `selectable`로 켭니다. 행의 일반 영역 클릭으로 선택/해제하고 체크박스로 키보드 조작할 수 있습니다. `selectOnRowClick={false}`는 체크박스로만 선택합니다. 버튼·링크·입력·텍스트 드래그는 행 선택을 변경하지 않습니다. 사용자 정의 영역은 `data-grid-ignore-row-click`로 제외할 수 있습니다. `getRowId`는 중복되지 않는 안정적인 ID를 반환해야 합니다. `getRowLabel`은 체크박스 이름에 사용합니다. `isRowSelectable`로 행별 선택을 제한합니다. |
| 선택 상태 | `selectedRowIds`·`defaultSelectedRowIds`·`onSelectedRowIdsChange`를 사용합니다. 검색·정렬·페이지 이동 후에도 선택을 유지합니다. 전체 선택은 **현재 페이지의 선택 가능한 행**에만 적용합니다. |
| 선택 작업 | 선택 가능한 행을 선택하면 상단 `selection` 묶음에 내장 선택 해제가 표시됩니다. `exportable`이면 선택 행 CSV도 함께 표시합니다. `selectionActions`는 호출 측에서 직접 구현한 선택 작업의 UI를 추가하는 확장 슬롯입니다. 선택 삭제 등 업무 동작과 선택 상태는 호출 측에서 구현합니다. |
| 상시 도구 | `toolbarActions`는 호출 측에서 직접 구현한 상시 작업의 UI를 추가하는 확장 슬롯입니다. `Button`·`IconButton` 등을 전달하면 선택 여부와 무관하게 표시합니다. 기본 위치는 내장 도구 뒤이며 `toolbarOrder`의 `actions`로 묶음을 이동합니다. 새로고침·추가 등 업무 동작과 `disabled`·오류 처리는 호출 측에서 구현합니다. |
| 상단 도구·컬럼 필터 크기 | `toolbarSize`는 `'sm' \| 'md' \| 'lg'`이며 기본값은 `'sm'`입니다. 상단 도구와 컬럼 필터(text·number·select·multi-select)의 공통 크기이며, 기본 토큰 높이는 sm 32px·md 36px·lg 40px입니다. 화면 조정의 컨트롤 높이에 따라 변하며 검색·내장 도구·크기를 생략한 자식 도구에 적용합니다. 자식에 명시한 `size`가 우선합니다. 모바일은 내장 선택 도구 공간을 미리 확보하며, 사용자 정의 selectionActions는 실제 내용에 따라 줄바꿈됩니다. 본문 행 밀도·푸터는 유지하고 표시 열 팝업 안의 도구는 md를 사용합니다. |
| 상단 도구 순서 | `toolbarOrder?: readonly DataGridToolbarItem[]`로 배치와 Tab 순서를 함께 바꿉니다. 키와 기본 순서는 `search` → `selection` → `columnFilters` → `density` → `columns` → `export` → `resetFilters` → `actions`입니다. 지정한 키를 먼저 배치하고 누락한 키는 기본 순서로 뒤에 붙이며 중복·알 수 없는 키는 무시합니다. `toolbarOrder={['actions', 'export']}`처럼 일부만 지정할 수 있고 표시 조건은 각 속성을 따릅니다. `selection`·`actions`는 묶음 전체를 이동하며 추가 버튼 각각은 전달한 JSX 순서를 따릅니다. |
| 필터 초기화 도구 | 적용 중인 열별 필터 값이 있으면 상단 `resetFilters` 위치에 필터 초기화를 표시합니다. 클릭하면 필터를 비우고 `onFiltersChange({})`를 호출합니다. |
| 페이지 | `page`·`defaultPage`·`onPageChange`, `pageSize`·`defaultPageSize`·`onPageSizeChange`, `pageSizeOptions`를 지원합니다. 검색·필터·정렬·페이지 크기 변경 시 첫 페이지로 이동합니다. 외부 데이터가 줄면 표시 페이지를 유효 범위로 제한합니다. |
| 열 조작 | 표시 열을 숨길 수 있으며 최소 1개는 유지합니다. `showColumnVisibility={false}`로 UI를 숨기고 `defaultHiddenColumnIds`로 초기 표시를 지정합니다. |
| 열 너비 | `width`는 기본 160px이며 `180`, `"180px"`, `"25%"`를 지원합니다. 백분율은 선택 체크박스 열(52px)을 제외한 표 영역 너비를 기준으로 계산합니다. `minWidth`·`maxWidth`는 px 단위이며 기본 96·600입니다. |
| 유연한 너비 | 양수인 `flex`로 고정·백분율 열을 배치한 뒤 남은 공간을 비율대로 나눕니다. `flex: 2`는 `flex: 1`의 두 배를 배정받으며 최소·최대 너비를 우선합니다. 같은 열에 `width`가 있으면 `flex`가 우선합니다. |
| 너비 조절 | 드래그 또는 열 경계에서 ←/→ 10px, Shift와 함께 1px, Home/End 최소/최대로 조절합니다. 조절한 열과 앞쪽 열은 px 너비로 유지하고, 뒤쪽의 가변 열이 남은 공간을 나눕니다. 경계를 더블클릭하거나 Enter를 눌러 원래 `width`·`flex` 설정을 복구합니다. `resizable={false}`로 조절을 끕니다. |
| 열 고정 | `pinned="start"`로 왼쪽 식별 열을 고정합니다. 선택 열도 함께 고정되며 작은 화면에서는 본문을 가리지 않도록 고정을 해제합니다. `maxHeight`를 지정하면 그리드 내부 세로 스크롤과 고정 헤더를 사용할 수 있습니다. |
| 외부 스크롤 초기화 | `scrollResetKey?: string \| number` 값을 바꾸면 가로·세로 스크롤을 처음으로 돌립니다. 외부 검색 조건 초기화와 연결할 수 있으며 밀도·열 너비 등 그리드 상태는 유지합니다. |
| 편집 | 열의 `editable`은 boolean 또는 행별 판별 함수입니다. `editor="text | number"`, `validate(value,row)`로 검증합니다. `onCellEdit({row,rowId,columnId,value})`에서 부모 `rows`를 갱신해야 합니다. 전달하는 값은 문자열입니다. |
| 확정·취소 | 셀의 편집 버튼으로 진입하고 Enter/저장으로 확정, Escape/취소로 원본을 유지합니다. 오류는 셀 안에 표시하며 종료 후 편집 버튼으로 포커스를 복원합니다. blur로 저장하지 않습니다. |
| 상태 | `loading`·`error`·`onRetry`·`emptyMessage`를 지정합니다. 로딩·오류에서는 이전 행을 정상 데이터처럼 노출하지 않습니다. 데이터 없음과 검색 결과 없음을 구분합니다. |
| 내보내기 | `exportable`로 다운로드를 켜고 `exportFormats`로 형식을 지정합니다. 기본은 `['csv']`이며 `['csv', 'xlsx']`이면 CSV·Excel 버튼을 함께 표시합니다. `exportFileName`은 형식별 확장자로 제안 파일명을 만듭니다. 표시 중인 열만 출력합니다. 전체 다운로드는 검색·필터·정렬된 **모든 페이지**, 선택 다운로드는 원본 rows 중 **선택한 행**이 대상입니다. |
| 저장 위치 | 내보내기를 누르면 지원 브라우저에서 파일명과 저장 위치를 지정하는 시스템 저장 창을 엽니다. 취소하면 저장하지 않습니다. 미지원 브라우저에서는 파일명을 확인한 뒤 브라우저 다운로드 설정에 따라 저장합니다. |
| CSV 형식 | 한글 BOM, 쉼표·따옴표·개행 이스케이프와 문자열 수식 보호를 적용합니다. `createDataGridCsv`·`downloadDataGridCsv`로 동일한 규칙을 직접 사용할 수 있습니다. `downloadDataGridCsv`는 사용자 클릭에서 호출하고 반환하는 Promise의 저장 오류를 처리하세요. |
| Excel 형식 | `createDataGridXlsx`는 실제 XLSX 바이트를 만들고 `downloadDataGridXlsx`는 저장 창 또는 다운로드로 저장합니다. 숫자는 숫자 셀, 문자열은 텍스트 셀로 내보내며 수식으로 실행하지 않습니다. `sheetName`으로 시트명을 지정합니다. |
| 밀도 | `default`는 Table의 `md`, `compact`는 `sm` 행 간격을 사용합니다. |
| 가상 스크롤 | `virtualized` 또는 `virtualized={{estimateRowHeight:56,overscan:6}}`으로 켭니다. 화면 근처 행과 편집·포커스 유지에 필요한 행만 렌더링합니다. `estimateRowHeight`는 초기 추정 높이(px)이며 실제 높이는 자동 측정합니다. 실제 콘텐츠에 가까운 값이면 위치 보정이 줄어듭니다. `overscan`은 앞뒤 버퍼를 만들 행 수이며, 화면이 버퍼 경계에 가까워지면 렌더링 범위를 갱신합니다. 스크롤 중에는 행 hover 강조를 잠시 멈춥니다. 세로 스크롤바는 헤더 아래 본문 영역에 배치하며 브라우저 기본 형태를 사용합니다. 드래그할 때 목적지 행을 먼저 렌더링한 뒤 이동합니다. 방향키·PageUp·PageDown·Home·End로도 조작할 수 있습니다. |
| 페이지와 가상화 | `pagination` 기본값은 일반 모드에서 `true`, 가상 모드에서 `false`입니다. `virtualized pagination defaultPageSize={100}`은 현재 페이지 내부를 가상화합니다. `pagination={false}`에서는 검색 결과 전체가 선택·스크롤 대상입니다. |
| 하단 슬롯 | `footer`에 ReactNode 또는 `(context: DataGridFooterContext<T>) => ReactNode`를 전달하면 기본 하단 전체(페이지 이동 포함)를 교체합니다. 생략하면 기존 하단, `null`·`false` 또는 이를 반환하는 콜백이면 하단을 숨깁니다. 하단을 바꿔도 조회·선택 상태의 스크린 리더 안내는 유지합니다. |

`DataGridFooterContext<T>`는 `totalCount`(원본 건수), `filteredCount`·`filteredRows`(검색·필터·정렬 후 모든 페이지의 결과), `selectedCount`·`selectedRows`(전체 원본 중 유효한 선택), `pageRows`(현재 페이지의 전체 행), `page`·`pageCount`·`pageSize`·`pagination`, `loading`·`hasError`를 제공합니다. 로딩·오류 중에는 `filteredCount`가 0, `filteredRows`·`pageRows`가 빈 배열입니다. 선택은 검색·페이지 밖에서도 유지하며 삭제되거나 선택 불가능해진 행은 제외합니다. `selectable={false}`에서는 선택 건수와 행을 비웁니다. 페이지네이션을 끄면 `pageRows`는 조회 결과 전체이며 가상 스크롤의 렌더링 범위로 제한되지 않습니다.

마지막 조회 일시는 앱이 조회 성공 시 저장한 값을 하단에 표시합니다. 그리드는 실제 서버 조회 시점을 알 수 없으므로 검색·선택 때 시각을 자동 갱신하지 않습니다. 문서의 사용자 지정 하단 예시에서 조회·선택 예산 합계와 건수, 다시 조회 후 갱신되는 일시(KST)를 확인할 수 있습니다.

```tsx
type Project = {
  id: string; name: string; team: string; owner: string; budget: number;
};

const columns: DataGridColumn<Project>[] = [
  { id: 'name', header: '프로젝트', accessor: row => row.name,
    flex: 2, minWidth: 180, maxWidth: 600 },
  { id: 'team', header: '팀', accessor: row => row.team,
    width: '25%', minWidth: 120, maxWidth: 280 },
  { id: 'owner', header: '담당자', accessor: row => row.owner,
    flex: 1, minWidth: 120, maxWidth: 320 },
  { id: 'budget', header: '예산', accessor: row => row.budget,
    width: 160, align: 'end' },
];
```

화면 크기나 표시 열이 바뀌면 백분율·flex 너비를 다시 계산합니다. 최소 너비의 합이 표 영역보다 크면 가로 스크롤을 제공하고, 최대 너비에 도달한 뒤 남는 공간은 여백으로 유지합니다. 서버 렌더링처럼 영역 너비를 아직 측정하지 못한 경우에는 숫자·px `width` 또는 기본 160px로 표시한 뒤 측정값을 반영합니다.

숨겨진 탭에서는 마지막으로 측정한 그리드 크기를 유지하고, 다시 표시할 때 현재 영역에 맞춰 스크롤바와 열 너비를 화면이 그려지기 전에 갱신합니다.

제어형 속성은 부모 상태가 기준입니다. 콜백을 받은 뒤 해당 상태를 갱신하세요. 서버 저장이 필요하면 `onCellEdit`에서 저장 처리와 오류 안내를 연결하고, 성공한 값으로 `rows`를 갱신합니다. 내장 서버 저장·비동기 트랜잭션·재시도 큐는 제공하지 않습니다.

열의 선택형 필터는 `Select`에 `popupStrategy="fixed"`를 지정합니다. 일반 `Select`도 기본적으로 브라우저의 최상위 레이어에서 옵션을 열어 스크롤 영역 밖에 표시합니다.

이 버전은 **전달한 rows 전체를 브라우저에서 처리하는 데이터그리드**입니다. 가상 스크롤은 세로 방향의 DOM 렌더링을 줄이며, 전체 rows의 메모리와 검색·정렬 계산을 줄이는 서버 처리 기능은 아닙니다. 서버 페이지 이동, 열 가상화, 행 그룹화·피벗, 스프레드시트식 셀 범위 선택은 포함하지 않습니다.

```tsx
// rows는 부모가 로드한 전체 데이터입니다.
<DataGrid label="프로젝트 전체 목록" rows={rows} columns={columns}
  getRowId={row => row.id}
  virtualized={{ estimateRowHeight: 68, overscan: 6 }}
  maxHeight={420} selectable exportable />
```

가상 모드에서 `maxHeight`를 생략하면 480px로 제한합니다. `none` 같은 무제한 높이 키워드나 0 이하의 숫자는 기본값으로 되돌립니다. CSS 문자열을 지정할 때도 실제로 높이를 제한하는 유효한 값을 사용해야 가상화가 적용됩니다. 기본 가상 모드는 전체 검색 결과를 스크롤하며 페이지 크기 선택 UI를 표시하지 않습니다. 전체 선택은 현재 검색 결과 전체에 적용하고 CSV·Excel은 기존처럼 필터·정렬 결과 또는 선택한 행 전체를 내보냅니다. 일반 모드의 기본 페이지 이동 동작은 유지됩니다.

줄바꿈·열 너비·밀도·편집 오류로 달라지는 실제 행 높이를 측정하고 반영합니다. 데이터 조건이나 페이지를 바꾸면 세로 위치를 복구하며 가로 스크롤 위치는 유지합니다. 편집 중이거나 포커스를 가진 행은 화면 밖에서도 유지합니다. 이를 위해 떨어진 행 사이에 별도의 빈 공간을 두므로 중간의 모든 행을 렌더링하지 않습니다.

가상화는 [TanStack Virtual](https://tanstack.com/virtual/latest/docs/framework/react/react-virtual) 런타임 의존성을 사용합니다. 실제 데이터 행의 순서와 전체 행 수는 `aria-rowindex`·`aria-rowcount`에 헤더를 포함해 전달하고, 빈 공간용 행은 접근성 트리에서 제외합니다. 부분 렌더링된 표의 보조기기 동작은 사용 환경에서도 확인하세요. 관련 기준은 [WAI 행 수·행 인덱스](https://www.w3.org/WAI/ARIA/apg/practices/grid-and-table-properties/)를 참고했습니다.

보조기기로 모든 행을 차례대로 탐색하는 것이 우선이면 `virtualized={false}`와 페이지 이동 방식을 사용하세요. 가상 모드의 행 수 정보가 DOM 밖의 모든 행을 즉시 탐색할 수 있다는 뜻은 아닙니다. [AG Grid 접근성 지침](https://www.ag-grid.com/react-data-grid/accessibility/)도 이 차이를 설명합니다.

구조는 native `table`이며 정렬 버튼·필터·체크박스·편집 컨트롤을 Tab으로 탐색합니다. 단일 진입점과 방향키 셀 이동을 전제하는 `role="grid"`를 불완전하게 붙이지 않습니다. 첫 정렬 조건은 `aria-sort`, 다중 정렬의 방향과 우선순위는 버튼 설명, 부분 선택은 네이티브 `indeterminate`, 조회 상태는 상태 메시지로 전달합니다.

기능 범위와 검증 항목은 다음 공식 문서를 비교해 선정했습니다. 구현의 우선순위와 위 API는 이 디자인 시스템에 맞춘 결정입니다.

- [MUI Data Grid 필터](https://mui.com/x/react-data-grid/filtering/): 열별 연산과 제어 상태 구분
- [AG Grid 열 크기](https://www.ag-grid.com/react-data-grid/column-sizing/): 드래그와 키보드 리사이즈
- [TanStack Table 열 고정](https://tanstack.com/table/v8/docs/guide/column-pinning): 고정 열의 너비와 순서 관리
- [MUI Data Grid 내보내기](https://mui.com/x/react-data-grid/export/): 표시 열·필터 결과·선택 행 구분과 수식 보호
- [AG Grid 편집 시작·종료](https://www.ag-grid.com/react-data-grid/cell-editing-start-stop/): 확정·취소 계약
- [WAI APG Grid](https://www.w3.org/WAI/ARIA/apg/patterns/grid/): 실제 동작과 접근성 역할 일치

## NumberField·DatePicker·DateRangePicker

`NumberField`, `DatePicker`, `DateRangePicker`에서 `value`가 `undefined`일 때만 `defaultValue`를 사용합니다. Controlled `null`은 빈 값입니다. 숫자의 `grouping`·`decimals`를 변경하면 현재 입력을 새 형식으로 표시하며, 정밀도를 줄여도 임의로 반올림하지 않고 기존 값을 보존해 검증합니다.

`NumberField`, `DatePicker`, `DateRangePicker`의 `error`로 부모 폼의 검증 메시지를 전달할 수 있습니다. 메시지는 입력의 오류 상태, 접근 가능한 설명과 네이티브 유효성 검사에 함께 반영됩니다.

입력 문서는 공통 속성·이벤트·키보드·스타일 형식을 사용합니다. NumberField의 `onValueChange`는 쉼표 없는 확정 문자열이지만 FormData는 표시 문자열입니다. DateRangePicker의 `name="trip"`은 `trip-start`·`trip-end`로 제출합니다. 제어 상태 초기화는 부모 값을 복원하고, 아직 확정하지 않은 입력까지 되돌릴 때는 예제처럼 `key`도 갱신합니다.

`NumberField`의 `alignment`는 `start`, `center`, `end`를 지원하며 기본값은 `end`입니다. 기존 `prefixIcon`은 `prefix`로 이름이 바뀌었습니다. `prefix`는 입력값 앞에 표시되는 장식 콘텐츠이며, 클릭하면 입력에 포커스합니다. `suffix`는 입력값 뒤, `unit` 앞에 표시됩니다. `suffix`와 `unit`은 입력의 접근성 설명에 연결되며, 폼에는 입력창의 숫자 표시값만 제출됩니다.

`labelPosition`의 기본값은 `top`입니다. `left`는 라벨을 입력 왼쪽에 배치하고 도움말과 오류를 입력 아래에 맞춥니다. 화면이 600px 이하이면 라벨이 입력 위로 이동합니다. 왼쪽 라벨 열의 너비는 `--field-label-width`로 조정할 수 있습니다.

```tsx
<NumberField label="예상 작업 기간" alignment="center"
  prefix={<Icon name="calendar" />} defaultValue="3" min="0" suffix="일" />
```

## DateTimePicker·DateTimeRangePicker

`DateTimePicker`와 `DateTimeRangePicker`는 하나의 패널에서 달력과 시·분을 선택하며 `showSeconds`로 초 선택을 켤 수 있습니다. 패널에서 고른 값은 `확인`을 눌렀을 때 반영되며 `취소`·Escape·바깥 클릭은 패널의 변경을 취소합니다. 직접 입력은 포커스를 옮기거나 Enter를 누르면 검증합니다. 단일·범위 입력 모두 `size="sm | md | lg"`, `required`, `readOnly`, `disabled`, `helperText`, `error`를 지원합니다.

`DateTimeRangePicker`의 패널은 시작 날짜·시간 선택 → `다음` → 종료 날짜·시간 선택 → `확인` 순서로 진행합니다. `다음`은 시작 일시를 임시로 유지하고 종료 선택 단계로 이동하며, `확인`을 누르기 전까지 범위 값은 변경되지 않습니다. `defaultValue`를 생략하면 빈 기간에서 시작할 수 있습니다.

`value`·`defaultValue`·`onValueChange`·`min`·`max`에는 시간대가 없는 로컬 일시 `YYYY-MM-DDTHH:mm`을 사용합니다. `showSeconds`를 켜면 `YYYY-MM-DDTHH:mm:ss`로 표시·반환하고, 분 단위 값은 초를 `00`으로 보완합니다. 직접 입력은 숫자 12자리, 초 선택 시 14자리도 지원합니다. UTC 변환이나 시간대 변환은 수행하지 않으므로 서버에 절대 시각을 저장할 때 시간대 처리는 애플리케이션에서 결정합니다. 범위 값은 `[시작 일시, 종료 일시]`이며 빈 값은 `null`입니다. 종료 일시가 시작보다 빠른 값은 자동으로 순서를 바꾸지 않고 오류로 안내합니다.

`showSeconds`의 기본값은 `false`입니다. `secondStep`의 기본값은 1이며 초 선택과 직접 입력에 적용합니다. `minuteStep`의 기본값은 1입니다. 두 간격에는 60을 나누어떨어지게 하는 1~60 사이의 정수를 지정하며, 목록과 직접 입력에 적용합니다. `min`·`max`는 같은 날짜 안의 시간까지 제한합니다. `name="booking"`인 범위 입력은 `booking-start`와 `booking-end` 이름으로 확정된 로컬 일시를 제출합니다.

```tsx
import { DateTimePicker, DateTimeRangePicker } from '@idenflu/idf-ui-react';

<DateTimePicker label="날짜 및 시간" name="eventAt"
  defaultValue="2026-11-12T14:30" minuteStep={15} />
<DateTimeRangePicker label="이용 기간" name="booking"
  defaultValue={['2026-11-12T09:00', '2026-11-12T17:30']}
  min="2026-11-12T09:00" max="2026-11-12T18:00" minuteStep={30} />
```

Datetime picker 문서의 **React 사용 예시**에는 실행 가능한 값 바인딩·값 변환·폼 제출과 복사 가능한 전체 코드가 있습니다. `value`/`onValueChange`로 부모 상태를 연결하고, 범위의 `[startsAt, endsAt]`을 애플리케이션의 객체 속성에 매핑합니다. 외부에서 `null` 또는 `[null, null]`을 넣으면 입력값도 비워집니다.

UTC+09:00을 기준으로 동작하는 서비스의 변환 예시는 다음과 같습니다. 브라우저의 로컬 시간대와 관계없이 같은 결과를 사용하며, 빈 값은 `null`, 초·밀리초는 분 정밀도로 처리합니다.

| 용도 | 예시 값 |
| --- | --- |
| 서버 UTC ISO | `2026-11-12T05:30:00.000Z` |
| 컴포넌트 바인딩 | `2026-11-12T14:30` |
| 화면 표시 | `2026-11-12 14:30` |
| 숫자 문자열 | `202611121430` |

```tsx
// 형식이 검증된 UTC ISO와 컴포넌트 값을 변환합니다.
function utcToPicker(iso: string | null): string | null {
  if (!iso) return null;
  return new Date(new Date(iso).getTime() + 9 * 60 * 60 * 1000)
    .toISOString().slice(0, 16);
}
function pickerToUtc(value: string | null): string | null {
  return value ? new Date(value + ':00+09:00').toISOString() : null;
}
```

이 변환 함수는 고정 UTC+09:00 예시입니다. 다른 서비스 시간대에는 해당 시간대 규칙을 적용해야 합니다. 시간대가 없는 컴포넌트 값에 단순히 `Z`를 붙이면 UTC로 해석되므로 사용하지 않습니다. `FormData`에는 확정된 로컬 일시가 들어가며, 예시에서는 `booking-start`/`booking-end`를 읽어 API의 `startsAt`/`endsAt` UTC 값으로 변환합니다. `defaultValue`를 사용하는 폼은 reset 시 초기값으로 돌아가고, 제출 결과도 함께 지웁니다.

## 중첩 팝업

중첩된 `Dialog`·`Drawer`·`Popover`·`DropdownMenu`·`Select`·날짜 팝업에서는 Escape가 가장 위의 팝업부터 한 단계씩 닫고 해당 트리거로 포커스를 돌려줍니다. 표시 중인 `Tooltip`도 같은 순서를 따라 먼저 닫히며, 그 뒤의 Escape가 툴팁을 감싼 창을 닫습니다. 내부 입력이 Escape의 기본 동작을 취소하면 팝업과 툴팁은 유지됩니다.

## Skeleton

`Skeleton`은 로딩 중에 콘텐츠 영역을 미리 표시합니다. `shape`는 `square`(기본값), `rounded`, `circle`을 지원합니다. `width`와 `height`에는 픽셀 단위 숫자나 CSS 문자열을 전달합니다. `style`에 같은 크기 속성이 있으면 `style` 값이 적용됩니다.

`animation`은 `pulse`(기본값), `wave`, `false`를 지원합니다. 움직임 줄이기 설정에서는 정적으로 표시됩니다. 로딩 안내가 필요한 경우 바깥 요소에 `role="status"`와 상태 설명을 지정합니다.

```tsx
import { Skeleton } from '@idenflu/idf-ui-react';
import '@idenflu/idf-ui-react/styles.css';

<Skeleton shape="circle" width={44} height={44} />
<Skeleton shape="rounded" width="100%" height={24} animation="wave" />
<Skeleton width="72%" height={10} animation={false} />
```

## Select·SearchSelect·MultiSelect

```tsx
import { Button, DatePicker, Select } from '@idenflu/idf-ui-react';
import { useRef, useState } from 'react';

function ProjectForm() {
  const teamRef = useRef<HTMLButtonElement>(null);
  const [team, setTeam] = useState('');
  const [error, setError] = useState<string>();
  const [date, setDate] = useState<string | null>(null);
  return <form noValidate onSubmit={event => {
    event.preventDefault();
    setError(team ? undefined : '담당 팀을 선택해주세요.');
    if (!team) teamRef.current?.focus();
  }}>
    <Select ref={teamRef} label="담당 팀" name="team" required
      value={team} onValueChange={value => {
        setTeam(value);
        setError(undefined);
      }}
      helperText="프로젝트를 담당할 팀을 선택하세요."
      error={error} options={[{ value: 'design', label: '디자인' }]} />
    <DatePicker label="시작일" name="start" value={date} onValueChange={setDate} />
    <Button type="submit">입력 확인</Button>
  </form>;
}
```

`Select`, `SearchSelect`, `MultiSelect`는 `TextField`와 같은 `helperText`·`error` 계약을 사용합니다. 도움말과 오류 ID를 실제 컨트롤의 `aria-describedby`에 연결하며, 외부에서 전달한 설명 ID도 유지합니다. `error`가 `null`·`undefined`가 아니면 오류 경계와 `aria-invalid`를 적용하고, 외부 `aria-invalid={false}`보다 우선합니다. 외부 오류가 있으면 내부 필수 선택 오류 대신 해당 메시지만 표시합니다.

표준 `ref`는 `Select`·`MultiSelect`에서 `HTMLButtonElement`, `SearchSelect`에서 `HTMLInputElement`를 가리킵니다. 태그형 `MultiSelect`는 옵션 목록을 여는 버튼을 가리키며 팝업 검색창이나 숨겨진 네이티브 select를 가리키지 않습니다. `ref.current?.focus()`로 폼의 첫 오류 항목에 포커스를 옮길 수 있습니다.

외부 `error`는 부모가 관리하므로 값 변경·폼 초기화 시 부모 오류 상태도 함께 갱신합니다. `form.reset()`은 비제어 선택값과 내부 필수 선택 오류를 초기화합니다. 외부 오류 표시는 앱의 제출 검증과 함께 사용하며, 네이티브 `required` 검증은 기존대로 유지됩니다. 위 예제는 `noValidate`로 부모 검증과 포커스 이동을 직접 처리합니다.

`Select`, `SearchSelect`, `MultiSelect`에 `prefixIcon`을 지정하면 선택값 앞에 고정 아이콘을 표시합니다. 옵션에는 `description`과 `icon`을 지정할 수 있고, `DropdownMenu` 항목에도 `icon`을 지정할 수 있습니다. 아이콘은 장식으로 처리하므로 의미는 선택 옵션의 `label` 또는 메뉴 항목의 children으로 전달합니다.

옵션 목록은 트리거보다 좁아지지 않으며, 트리거가 좁으면 옵션 라벨과 선택 체크가 들어가도록 최대 320px까지 넓어집니다. 목록이 화면의 가로 경계를 벗어나면 `popupStrategy`와 관계없이 화면 안으로 위치를 보정하고, 폭이 부족하면 어절 단위로 줄바꿈합니다.

옵션 목록은 기본적으로 최상위 레이어에서 열립니다. Popover API를 사용할 수 없는 환경에서는 화면 기준 고정 배치를 사용합니다. `popupStrategy="absolute"`를 지정하면 필드 기준으로 배치합니다.

세 컴포넌트의 옵션 목록에서는 텍스트 앞에 Checkbox를 표시합니다. `checkbox={false}`를 전달하면 선택된 옵션에만 체크 아이콘을 표시합니다.

`MultiSelect`의 `maxVisibleLabels`에 양의 정수를 지정하면 기본 표시에서 나머지 선택값을 `외 N개`로 요약합니다. 생략하면 모든 라벨을 표시하며, 접근 가능한 이름에는 항상 전체 선택값을 유지합니다. 태그형(`presentation="inline"`)에는 적용하지 않습니다. DataGrid 복수 필터는 `maxVisibleLabels={1}`을 사용해 높이를 유지합니다.

태그형은 기본적으로 가용 너비에 맞는 태그만 한 줄로 표시하고 나머지를 `+N개`로 축약합니다. 선택 수가 늘거나 화면·글자 크기가 바뀌어도 입력 높이와 너비를 유지하며 가로 스크롤바가 생기지 않습니다. `+N개`를 클릭하면 옵션 목록에서 전체 선택을 확인·해제할 수 있습니다. 숨겨진 태그도 실제 선택값과 폼 제출에는 유지됩니다.

| 속성 | 타입 | 기본값 | 설명 |
| --- | --- | --- | --- |
| `maxVisibleTags` | `number \| 'responsive'` | `'responsive'` | 태그형 표시 개수입니다. 기본은 가용 너비에 맞춰 자동 축약합니다. 0 이상 정수는 최대 표시 개수를 제한하며, 너비가 부족하면 그보다 적게 표시합니다. `0`은 개수만 표시합니다. 기본 문자열 표시에는 적용하지 않습니다. |

```tsx
<MultiSelect label="참여 팀" options={options} presentation="inline"
  value={teams} onValueChange={setTeams} searchable clearable
  maxVisibleTags="responsive" />
<MultiSelect label="최대 두 개 태그" options={options} presentation="inline"
  value={teams} onValueChange={setTeams} maxVisibleTags={2} />
```

태그형 `MultiSelect`는 입력 영역의 빈 공간·플레이스홀더·프리픽스 아이콘을 클릭해도 옵션을 엽니다. `searchable`이면 팝업 검색창에, 검색이 없으면 콤보박스 버튼에 포커스합니다. 열린 상태에서 빈 공간을 다시 눌러도 검색어와 옵션 목록을 유지합니다. 태그의 X 버튼은 해당 값만 제거합니다. 태그 라벨을 눌러도 선택값이나 목록 상태가 바뀌지 않습니다. X 버튼과 전체 지우기 버튼은 닫힌 목록을 열지 않습니다. 읽기 전용 태그는 Badge로 표시합니다. 읽기 전용에서 +N개로 줄인 개수는 `{label} 선택 항목 N개 더 보기`라는 이름의 별도 버튼입니다. 누르면 편집용 옵션 목록은 열지 않고 선택한 항목을 모두 보여 주는 읽기 전용 목록을 열며, 이 목록에서는 값을 추가하거나 삭제할 수 없습니다. Escape를 누르면 목록을 닫고 개수 버튼으로 포커스가 돌아갑니다. `disabled`에서는 개수로 줄이지 않고 선택값을 모두 줄바꿈해 표시합니다. 화살표 버튼은 열기·닫기, 키보드는 방향키·Enter·Escape를 지원하며, `disabled`에서는 빈 공간도 반응하지 않습니다.

```tsx
import { Icon, Select } from '@idenflu/idf-ui-react';

<Select label="담당 팀" prefixIcon={<Icon name="user" />} options={[
  { value: 'design', label: '디자인', description: '제품 경험을 설계합니다.' },
  { value: 'development', label: '개발', description: '제품을 구현합니다.' },
]} />
```

## Tree

`Tree`는 WAI-ARIA tree 패턴의 탐색 트리입니다. 루트는 `role="tree"`이고 `label`을 접근 가능한 이름으로 사용합니다. 하위 항목이 있는 노드는 `aria-expanded`를 가진 treeitem이며, 하위 목록(`role="group"`)을 `aria-owns`로 연결합니다. `href`가 있는 잎 노드는 treeitem 역할의 링크이고 현재 항목에 `aria-current="page"`를, 그 밖의 잎 노드는 `aria-current="true"`를 적용합니다. `disabled` 노드는 `aria-disabled`로 알리며 방향키 포커스는 받을 수 있지만 선택·열기·닫기는 하지 않습니다.

트리 전체가 하나의 Tab 정지점입니다. Tab으로 들어가면 마지막으로 포커스한 항목, 없으면 현재 항목, 없으면 첫 항목에 포커스합니다. `size="sm | md | lg"`는 항목의 높이를 정하며 기본값은 `md`입니다.

| 키 | 동작 |
| --- | --- |
| ↓ / ↑ | 화면에 보이는 다음·이전 항목으로 이동합니다. |
| → | 닫힌 그룹은 펼치고, 펼친 그룹에서는 첫 하위 항목으로 이동합니다. |
| ← | 펼친 그룹은 접고, 그 밖의 항목에서는 상위 그룹으로 이동합니다. |
| Home / End | 보이는 첫 항목 또는 마지막 항목으로 이동합니다. |
| Enter / Space | 그룹은 펼치거나 접고, 잎 항목은 선택합니다. 링크 항목은 주소로 이동합니다. |
| `*` | 같은 단계의 닫힌 그룹을 모두 펼칩니다. |
| 문자 입력 | 입력한 문자로 시작하는 다음 항목으로 이동합니다. 한글처럼 조합 중인 입력은 사용하지 않습니다. |

0.18.0에서 그룹은 `<details>`·`<summary>` 대신 `.idsTree-branch`와 `.idsTree-summary[aria-expanded]`로, 링크가 없는 잎 노드는 `<button>` 대신 `div[role="treeitem"]`로 렌더링합니다. 앱 CSS의 `.idsTree-branch[open]`은 `.idsTree-summary[aria-expanded="true"]`로, `:disabled`는 `[aria-disabled="true"]`로 바꿉니다. 테스트에서 `getByRole('group')`·`getByRole('button')`·`getByRole('link')`로 찾던 트리와 항목은 `tree`·`treeitem` 역할로 찾습니다. 이전 HTML 마크업용으로 `icon.css`에 남아 있던 `.demo-tree summary` 화살표 규칙도 제거했으므로, 그 마크업을 계속 쓰는 앱은 `.idsTree-root`를 렌더링하는 `Tree`로 바꿉니다.

## Slides

`Slides`는 `slides` 배열을 한 장씩 보여 주고 이전·다음 버튼으로 이동합니다. 현재 위치를 앱 상태와 맞출 때는 `index`와 `onIndexChange`를 함께 전달하고, 내부 상태로 둘 때는 `defaultIndex`로 처음 위치만 정합니다. `onIndexChange`는 버튼으로 이동을 요청할 때 새 인덱스를 전달하며, 범위를 벗어난 `index`는 첫·마지막 슬라이드로 맞춥니다. 0.18.0에서 `initialIndex`는 `defaultIndex`로 바뀌었습니다. 영역 이름과 버튼 문구는 `LocaleProvider`의 `slides` 문구를 따릅니다.

```tsx
const [index, setIndex] = useState(0);

<Slides label="프로젝트 준비 단계" slides={steps} index={index} onIndexChange={setIndex} />
```

## DataState

`DataState`와 `useDataState`는 `load`로 목록을 불러오고 `matches`로 검색 결과를 거릅니다. 검색어를 주소나 다른 필터와 맞출 때는 `query`와 `onQueryChange`를 함께 전달하고, 내부 상태로 둘 때는 `defaultQuery`로 처음 검색어만 정합니다. 검색 필드 입력, 지우기 버튼, 검색 초기화 동작은 모두 `onQueryChange`로 새 검색어를 알립니다. `useDataState`가 반환하는 `setQuery`도 같은 규칙을 따르며 렌더링 사이에 바뀌지 않습니다.

루트에는 `idsDataState-root` 클래스와 현재 상태의 `data-state` 속성이 붙습니다. 0.18.0에서 접두사 없는 `data-state` 클래스와 출력하지 않던 `[data-data-*]` 선택자를 제거했습니다. 문구는 `LocaleProvider`의 `dataState` 문구를 따릅니다.

```tsx
const [query, setQuery] = useState(searchParams.get('q') ?? '');

<DataState load={loadMembers} matches={matchMember} getKey={member => member.id}
           renderItem={member => member.name} query={query} onQueryChange={setQuery} />
```

## FileUpload

`FileUpload`는 파일 선택과 드롭, 선택적 `accept`·`maxSizeBytes` 검증을 처리하며 실제 업로드는 애플리케이션에서 연결합니다. `label`의 기본값은 ‘첨부 파일’이며 선택 버튼 문구는 `triggerLabel`로 지정합니다. `required`, `hideLabel`, `labelPosition`, `helperText`, `error`, `className`, `classNames`는 공통 필드 구조에 적용됩니다. `className`은 바깥 요소에, `classNames.input`은 파일 `input`에 붙습니다. 파일 검증 오류가 있으면 해당 메시지를 표시하고, 오류를 해소하면 앱에서 전달한 오류 또는 도움말을 표시합니다.

## Dialog·Drawer

`Dialog`는 `open`과 `onOpenChange`로 제어하거나, `open`을 생략하고 `defaultOpen`으로 처음 상태를 정해 스스로 관리하게 합니다([열림 상태](#열림-상태)). 안에 둔 `DialogTitle`은 자동으로 `aria-labelledby`에 연결되며, 설명은 `aria-describedby`로 연결합니다. `closeOnBackdrop`은 배경 클릭으로 닫을지 정하며 기본값은 `false`입니다. Escape는 취소로 처리합니다. `initialFocusRef`에 내부 요소의 ref를 전달하면 모달이 열린 직후 해당 요소에 포커스를 줍니다. 생략하면 브라우저의 기본 포커스를 사용하며, 이 속성은 Drawer에서도 사용할 수 있습니다.

`size`를 생략하면 제목·본문·버튼과 내부 여백에 맞춰 너비를 정합니다. 너비를 지정할 때는 `sm`(360px), `md`(640px), `lg`(800px) 또는 픽셀 단위 숫자를 사용합니다. 예를 들어 `size={720}`은 720px을 지정하고, `size="md"`는 기존 기본 너비인 640px을 지정합니다. 화면이 좁으면 좌우에 각각 최소 24px의 여백을 확보하도록 줄어듭니다. 600px 이하의 구분선형에서는 최소 16px씩 확보합니다.

`modal`의 기본값은 `true`이며 배경 스크롤을 잠그고 키보드 포커스를 창 안에서 순환합니다. 모드는 창이 열릴 때 결정되며, 열려 있는 동안 바꾼 `modal` 값은 닫았다가 다시 열 때 적용합니다. `modal={false}`는 배경 조작·스크롤·Tab 이동을 허용하는 비모달 창으로 열고 `aria-modal="false"`를 제공합니다. 비모달 창도 Escape로 닫으며, 내부 선택 목록·팝업을 먼저 닫는 순서를 유지합니다. 닫힌 뒤 원하는 위치로 포커스를 돌리는 동작은 `onOpenChange`에서 연결할 수 있습니다.

모달이 열리면 문서 루트와 본문의 배경 스크롤을 잠급니다. 스크롤바가 사라지며 늘어난 폭은 문서 루트의 좌우 패딩으로 보정해 배경 배치를 유지합니다. 배경의 고정 요소도 기존 위치를 유지해야 한다면 `left`나 `right`에 각각 `var(--ids-scroll-lock-left, 0px)` 또는 `var(--ids-scroll-lock-right, 0px)`를 더할 수 있습니다. 마지막 모달이 닫히거나 제거되면 인라인 스타일과 스크롤 위치를 복원합니다. 이 동작은 `Drawer`와 처리 중 다이얼로그에도 적용됩니다.

처리 중인 작업은 `Dialog` 안에 `Spinner` 또는 `Progress`를 조합합니다. 진행률을 모르면 스피너와 상태 메시지를, 알면 `value`·`max`가 있는 진행률과 처리 건수를 표시합니다. 메시지를 `role="status"`로 알릴 때 장식용 스피너는 `aria-hidden="true"`로 중복 안내를 피합니다. 문서의 처리 예시는 완료·취소·재시작을 지원하며, 취소하거나 화면을 벗어나면 타이머를 정리합니다. 실제 비동기 작업의 취소는 앱에서 연결해야 합니다.

버튼 없는 처리형은 취소·닫기 버튼을 생략하고 `onOpenChange`의 닫기 요청을 무시해 Escape·배경 클릭으로 닫히지 않게 합니다. 작업이 완료되면 앱에서 `open`을 `false`로 바꿔 자동으로 닫으며 완료 안내와 실행 버튼 포커스를 복원합니다. 문서의 React 예시는 `<ProcessingDialogExample blocking />`으로 이 유형을 재현합니다.

기본형과 `variant="divided"` 모두 `DialogTitle`·`DialogContent`·`DialogActions`로 구성합니다. `DialogTitle`은 기본적으로 `h2`를 렌더링하며, `as="h3"`처럼 `h1`부터 `h6`까지 지정할 수 있습니다. `DialogTitle`의 `id`를 생략하면 자동 ID로 `Dialog`의 `aria-labelledby`와 연결합니다. `Dialog`에 `aria-labelledby`나 `aria-label`을 직접 지정하면 그 값이 우선합니다. 제목 옆에 설명이나 닫기 버튼을 둘 때는 `Dialog`의 직접 자식인 `<header>`에 `DialogTitle`과 함께 배치합니다. `DialogActions`는 `<div>`를 렌더링합니다.

직접 자식인 `DialogContent`가 높이 제한을 넘으면 본문이 스크롤되고 제목과 하단 버튼은 제자리에 있습니다. 본문 스크롤 이벤트는 `DialogContent`의 `onScroll`에서 받습니다. `DialogContent`를 사용하지 않은 Dialog는 창 전체가 스크롤됩니다.

Tab 키는 포커스 가능한 요소 사이를 이동합니다. 긴 본문에 링크나 입력란이 없다면 `DialogContent`에 `tabIndex={0}`과 접근 가능한 이름을 지정해 키보드로 스크롤할 수 있게 합니다. 처음 포커스를 받을 버튼이나 입력은 `initialFocusRef`로 지정합니다. 하단에서 본문의 폼을 제출할 때는 버튼의 `form` 속성을 본문 폼의 `id`에 연결합니다.

```tsx
import { Dialog, DialogTitle, DialogContent, DialogActions, Button } from '@idenflu/idf-ui-react';
import '@idenflu/idf-ui-react/styles.css';

// 구분선형은 variant="divided"를 추가합니다.
<Dialog open={open} onOpenChange={setOpen}>
  <DialogTitle>프로젝트 안내</DialogTitle>
  <DialogContent><p>프로젝트의 공유 범위를 확인해주세요.</p></DialogContent>
  <DialogActions>
    <Button variant="outline" onClick={() => setOpen(false)}>취소</Button>
    <Button onClick={() => setOpen(false)}>확인</Button>
  </DialogActions>
</Dialog>
```

`Drawer`는 `Dialog`의 모달 동작과 속성을 공유하며 배경 클릭 닫기의 기본값은 `true`입니다. `DrawerTitle`은 기본적으로 `h2`를 렌더링하며 `as`로 제목 수준을 바꿀 수 있습니다. 제목에 설명이나 닫기 버튼을 함께 배치할 때는 `<header>`로 묶습니다. `DrawerContent`와 `DrawerActions`는 `div`로 렌더링하며 각 슬롯은 HTML 속성과 ref를 전달합니다. `DrawerContent`를 직접 자식으로 배치하면 남은 높이를 채우고 내용이 넘칠 때 본문만 스크롤합니다. 스크롤 이벤트는 `DrawerContent`의 `onScroll`에서 처리합니다. `DialogTitle`·`DialogContent`·`DialogActions`도 함께 사용할 수 있습니다.

| Drawer 속성 | 타입 | 기본값 | 설명 |
| --- | --- | --- | --- |
| `side` | `'right' \| 'left' \| 'top' \| 'bottom'` | `'right'` | 패널이 열리는 물리적 화면 가장자리 |
| `size` | `'sm' \| 'md' \| 'lg' \| 'full' \| number` | `'md'` | 좌우는 너비, 위아래는 높이. SM 320px·MD 480px·LG 640px·full 전체 화면. 숫자는 px |
| `variant` | `'default' \| 'divided'` | `'default'` | `divided`는 제목과 하단 동작 영역에 구분선 표시 |
| `closeOnBackdrop` | `boolean` | `true` | 배경 클릭 닫기. `false`여도 Escape로 닫을 수 있음 |
| `initialFocusRef` | `React.RefObject<HTMLElement \| null>` | — | 열린 직후 포커스를 받을 내부 요소의 ref |

크기는 화면 안으로 제한하며 `className`·`style`로 조정할 수 있습니다. `--drawer-size`는 패널 크기를 지정하는 CSS 변수입니다. Drawer가 열리면 `side`로 지정한 화면 가장자리에서 안쪽으로 짧게 미끄러지며 나타납니다. 시스템의 동작 줄이기 설정을 켜면 즉시 표시합니다. 배경 닫기를 막아야 하는 편집·확인 흐름에는 `closeOnBackdrop={false}`를 사용하고, 명시적인 닫기 버튼을 제공합니다. 닫기 요청을 보류하려면 앱의 `onOpenChange`에서 미저장 변경이나 처리 상태를 확인합니다.

```tsx
import { Button, Drawer, DrawerTitle, DrawerContent, DrawerActions, Icon } from '@idenflu/idf-ui-react';

<Drawer side="right" size="lg" variant="divided"
        open={open} onOpenChange={setOpen} aria-labelledby="settings-title">
  <header>
    <DrawerTitle id="settings-title">프로젝트 설정</DrawerTitle>
    <Button variant="ghost" iconOnly aria-label="설정 닫기"
            onClick={() => setOpen(false)}><Icon name="x" /></Button>
  </header>
  <DrawerContent><p>스크롤할 상세 내용을 배치합니다.</p></DrawerContent>
  <DrawerActions><Button onClick={() => setOpen(false)}>완료</Button></DrawerActions>
</Drawer>
```

## Alert

`Alert`는 관련 입력이나 작업 영역에 표시하는 인라인 안내입니다. `severity`는 `info`(기본값), `success`, `warning`, `danger`를 지원합니다. `variant="default"`는 상태에 맞는 배경을 사용하고, `variant="outline"`은 투명한 배경에 1px 테두리를 표시합니다.

기본 아이콘은 `info`에 `info`, `success`에 `check-circle`, `warning`에 `warning`, `danger`에 `x-circle`을 사용합니다. `icon={<Icon name="info" />}`처럼 React 노드를 전달해 바꿀 수 있고, `icon={null}`로 아이콘과 그 간격을 없앨 수 있습니다. 아이콘은 장식으로 처리하며 상태의 의미는 메시지에 담습니다.

`AlertTitle`은 기본적으로 `strong`으로 렌더링되며, 문서 구조에 맞춰 `as="h2"`처럼 제목 수준을 지정할 수 있습니다. `AlertDescription`은 본문을 단락으로 렌더링합니다. 각 구성 요소는 필요할 때 추가하며, 텍스트만 자식으로 전달할 수도 있습니다. `action`에 전달한 버튼이나 링크는 본문 아래에 표시됩니다.

정적인 안내에는 알림 역할을 생략하고, 작업 후 나타나는 완료 안내에는 `role="status"`, 즉시 알려야 하는 오류에는 `role="alert"`를 지정합니다. 동적 메시지와 동작이 함께 있으면 본문을 감싼 요소에 역할을 지정합니다.

```tsx
import { Alert, AlertDescription, AlertTitle, Button } from '@idenflu/idf-ui-react';

<Alert severity="danger" variant="outline"
  action={<Button type="button" size="sm" onClick={retrySave}>다시 시도</Button>}>
  <div role="alert">
    <AlertTitle>저장 실패</AlertTitle>
    <AlertDescription>연결을 확인한 뒤 다시 시도해 주세요.</AlertDescription>
  </div>
</Alert>
```

## Toast

`Toast`의 `severity`에는 `info`·`success`·`warning`·`danger`를 지정합니다. 기본값은 `info`입니다. 기본 알림 역할은 `status`이며 `danger`는 `alert`입니다. `action`에 전달한 재시도·실행 취소 버튼은 기본적으로 메시지 옆에, 화면 너비가 600px 이하일 때는 메시지 아래에 표시됩니다. 표시 상태와 닫기 동작은 앱에서 연결합니다. `onClose`를 전달하면 닫기 버튼을 표시하고, `closeLabel`로 버튼 이름을 바꿉니다. `ToastProvider`의 `show()`에서는 `closable: false`로 닫기 버튼을 숨기고 `onClose`로 닫힘을 받습니다.

기본 `variant="default"`는 왼쪽 표시선에 상태 색상을 사용합니다. `variant="fill"`은 배경 전체에 상태 색상을 적용하며 글자·닫기 버튼·ghost 동작 버튼도 함께 맞춥니다. 직접 색상을 재정의할 때는 `--toast-on-info`·`--toast-on-success`·`--toast-on-warning`·`--toast-on-danger`로 배경 위 글자색을 지정할 수 있습니다. 문서 사이트 화면 조정에서는 색상 변경 시 이 글자색을 자동으로 보정합니다.

상태에 따라 완료 `check-circle`·안내 `info`·주의 `warning`·오류 `x-circle`이 기본 표시됩니다. `icon`에 다른 React 아이콘을 전달해 바꾸거나 `icon={null}`로 숨길 수 있습니다. 아이콘은 장식으로 처리하며 의미는 메시지와 알림 역할로 전달합니다.

```tsx
<Toast severity="danger" variant="fill" onClose={dismissToast}
  action={<Button variant="ghost" onClick={retrySave}>다시 시도</Button>}>
  저장하지 못했습니다. 다시 시도해주세요.
</Toast>
```

## Chip

`Chip`은 클릭, 옵션 선택, 필터 토글, 입력값 삭제에 쓰는 작은 컨트롤입니다. 정렬과 필터는 독립적으로 나열하고, 삭제 가능한 값은 수신자 입력 영역 안에 둘 수 있습니다. 본문 동작은 `onClick`으로 연결하고, 선택 상태는 `aria-pressed`, 비활성 상태는 `disabled`로 전달합니다.

선택된 칩의 글자와 아이콘은 `--text-on-color`를 사용합니다. 선택 배경은 `neutral`·`secondary`에 `neutral-500`, `primary`에 `blue-500`, `success`에 `green-500`, `warning`에 `amber-500`, `danger`에 `red-500`을 사용합니다.

`closable` 칩은 본문을 라벨로 표시하며 X만 포커스와 클릭을 받습니다. 삭제 동작은 `onClose`로 연결하고, `closeLabel`에는 `홍길동 제거`처럼 항목과 동작을 함께 설명하는 이름을 지정합니다. 닫을 수 있는 컴포넌트는 `closable`(닫기 버튼 표시)·`closeLabel`(닫기 버튼 이름)·`onClose`(닫기 처리기)를 같은 뜻으로 씁니다. `disabled`는 X 버튼에 적용됩니다. `onClick`, `onClickCapture`, `aria-pressed`, `type`은 일반 칩의 본문 버튼에서 사용합니다.

`size="sm | md | lg"`의 기본 높이는 각각 20·24·28px이며 기본값은 `md`입니다. 긴 라벨이 줄바꿈되면 높이가 늘어날 수 있습니다. 기본 `shape="rounded"`는 `--control-radius`를 따르고 `shape="pill"`은 알약 형태를 적용합니다. 색상은 `color="neutral | primary | secondary | success | warning | danger"`로 지정합니다.

`className`은 바깥 요소의 `idsChip-root` 및 변형 클래스에 추가됩니다. `ref`는 일반 칩에서는 본문 버튼을, `closable` 칩에서는 X 버튼을 가리킵니다. 기본 버튼 타입은 `button`입니다.

기존 선택·삭제 칩에서는 `interactive`를 빼고, 표시용 칩은 `Badge`로 옮깁니다. `variant`(`"ghost"`·`"default"`)와 `density`는 제거했으므로 지정하지 않습니다.

```tsx
import { useRef, useState } from 'react';
import { Chip } from '@idenflu/idf-ui-react';
import '@idenflu/idf-ui-react/styles.css';

export function ChipExample() {
  const [sortOrder, setSortOrder] = useState('최신순');
  const [filters, setFilters] = useState(['디자인']);
  const [recipients, setRecipients] = useState(['홍길동']);
  const [recipient, setRecipient] = useState('');
  const recipientInput = useRef<HTMLInputElement>(null);

  return <>
    <div role="group" aria-label="정렬 기준">
      {['최신순', '상태순'].map(order => (
        <Chip key={order} className="sort-chip" aria-pressed={sortOrder === order}
          onClick={() => setSortOrder(order)}>{order}</Chip>
      ))}
    </div>
    <div role="group" aria-label="분야 필터">
      {['디자인', '개발', '마케팅'].map(filter => (
        <Chip key={filter} aria-pressed={filters.includes(filter)}
          onClick={() => setFilters(current => current.includes(filter)
            ? current.filter(item => item !== filter) : [...current, filter])}>{filter}</Chip>
      ))}
      <Chip disabled>비활성</Chip>
    </div>
    <form onSubmit={event => {
      event.preventDefault();
      const name = recipient.trim();
      if (name) {
        setRecipients(current => current.includes(name) ? current : [...current, name]);
        setRecipient('');
      }
    }}>
      <fieldset>
        <legend>수신자</legend>
        {recipients.map(name => (
          <Chip key={name} shape="pill" closable closeLabel={`${name} 제거`}
            onClose={() => {
              setRecipients(current => current.filter(item => item !== name));
              recipientInput.current?.focus();
            }}>
            {name}
          </Chip>
        ))}
        <input ref={recipientInput} aria-label="수신자 이름" value={recipient}
          onChange={event => setRecipient(event.target.value)} />
        <button type="submit" disabled={!recipient.trim()}>추가</button>
      </fieldset>
    </form>
  </>;
}
```

## Divider

`Divider`는 기본 가로 구분선이며, `orientation="vertical"`로 세로 구분선을 표시합니다. 세로 구분선은 flex 부모에서 높이에 맞춰 늘어나므로 블록 안에서 사용할 때는 부모 높이나 `style`을 지정합니다. `label`로 표시할 내용을 전달하고 `align="start | center | end"`로 정렬합니다. `variant="dashed"`는 점선을 표시합니다. 의미 있는 구분선은 `separator`로 제공하며 장식용은 `decorative`로 숨깁니다.

```tsx
import { Divider } from '@idenflu/idf-ui-react';

<Divider />
<Divider align="start" label="추가 정보" />
<Divider variant="dashed" decorative />
```


## Card

`Card`는 `article`을 렌더링하며 `CardLabel`, `CardTitle`, `CardDescription`, `CardFooter`를 조합할 수 있습니다. 각 하위 컴포넌트는 일반 HTML 속성과 `className`을 받습니다. 제목은 기본 `h3`이며 `as="h2"`처럼 문서 계층에 맞게 변경할 수 있습니다.

```tsx
<Card shape="rounded">
  <CardLabel>PROJECT</CardLabel>
  <CardTitle as="h2">디자인 시스템</CardTitle>
  <CardDescription>공통 기준을 만듭니다.</CardDescription>
  <CardFooter>진행 중</CardFooter>
</Card>
```

`shape`는 `square`(기본값, 모서리 0px)와 `rounded`(8px)를 지원합니다. 다른 반경은 `style={{ borderRadius: 12 }}`처럼 `style`로 지정하며 `style`이 `shape`보다 우선합니다. 루트와 하위 요소는 각각 `.idsCard-root`, `.idsCard-label`, `.idsCard-title`, `.idsCard-description`, `.idsCard-footer`로 선택합니다. 일반 `h3`와 `p`에 카드 제목과 설명 스타일을 적용하려면 해당 하위 컴포넌트나 클래스를 사용합니다.

## Grid·GridItem

`Grid`는 CSS Grid를 기반으로 카드·폼·대시보드의 열 수, 간격과 정렬을 지정합니다. `GridItem`은 직접 자식 항목의 열·행 병합과 개별 정렬을 지정합니다. 두 컴포넌트는 `div`의 일반 HTML 속성·이벤트·`className`·`style`·`ref`를 전달하며 별도의 ARIA 역할을 부여하지 않습니다. 데이터 표의 검색·정렬·선택 기능은 `DataGrid`에서 제공합니다.

두 컴포넌트는 `padding`, `width`, `backgroundColor`, `pt`, `mt` 등 `Box`의 스타일 속성을 인라인 스타일로 적용합니다. 아래 표에 정의된 속성에는 해당 컴포넌트의 반응형 배치 규칙이 적용됩니다. 같은 CSS 속성을 `style`에도 지정하면 `style`이 우선합니다. 각 루트는 `.idsGrid-root`와 `.idsGridItem-root`로 선택할 수 있습니다.

| 컴포넌트 | 속성 | 타입 | 기본값 | 설명 |
| --- | --- | --- | --- | --- |
| Grid | `columns` | `ResponsiveValue<number>` | `1` | 양의 정수 열 수. 각 열은 가용 공간을 균등하게 나눕니다. |
| Grid | `gap` | `ResponsiveValue<GridGap>` | `'var(--space-06)'` | 두 축의 기본 간격. 숫자는 px, 문자열은 CSS 길이입니다. |
| Grid | `rowGap`·`columnGap` | `ResponsiveValue<GridGap>` | — | 행·열 간격을 각각 재정의합니다. |
| Grid | `alignItems` | `ResponsiveValue<'start' \| 'center' \| 'end' \| 'stretch' \| 'baseline'>` | `'stretch'` | 모든 항목의 세로 정렬 |
| Grid | `justifyItems` | `ResponsiveValue<'start' \| 'center' \| 'end' \| 'stretch'>` | `'stretch'` | 모든 항목의 가로 정렬 |
| GridItem | `colSpan` | `ResponsiveValue<number \| 'full'>` | `1` | 양의 정수 열 병합 수 또는 전체 열 |
| GridItem | `rowSpan` | `ResponsiveValue<number>` | `1` | 양의 정수 행 병합 수 |
| GridItem | `alignSelf`·`justifySelf` | 반응형 정렬 값 또는 `'auto'` | `'auto'` | 항목 하나의 세로·가로 정렬을 재정의합니다. `alignSelf`는 baseline도 지원합니다. |

`GridGap`은 `number | string`이며 `Box`의 `gap`과 같은 기준입니다. 숫자는 픽셀이므로 `gap={24}`는 24px이고, 문자열은 `'1.5rem'`, `'var(--space-06)'`, `calc()`처럼 CSS 길이를 그대로 사용합니다. 숫자 간격은 `--space-unit`과 관계없이 고정되므로 여백 배율을 따라야 하는 간격은 `gap="var(--space-06)"`처럼 여백 토큰을 문자열로 지정합니다. 생략하면 `var(--space-06)`을 사용하며 기본 여백에서 24px입니다. `GridItem`의 `gap`·`rowGap`·`columnGap`은 반응형이 아닌 `Box` 스타일 속성으로 같은 기준을 따릅니다. `rowGap`·`columnGap`을 명시한 구간부터 해당 축의 값이 유지되며, 축 값을 아직 지정하지 않은 구간은 `gap`을 따릅니다.

이전 버전의 간격 토큰 번호는 기본 루트 글꼴 16px(`--space-unit: 0.25rem`)에서 번호×4px입니다. `gap={6}`은 `gap={24}`, `rowGap={{ sm:4, lg:6 }}`은 `rowGap={{ sm:16, lg:24 }}`로 바꿉니다. 여백 배율을 계속 따르려면 `gap="var(--space-06)"`처럼 두 자리 토큰 이름의 문자열로 바꿉니다. `0`은 그대로 0px입니다.

각 배치 속성은 단일 값 또는 `{ base, sm, md, lg, xl }` 객체를 받습니다. `sm`은 600px, `md`는 900px, `lg`는 1200px, `xl`은 1440px부터 적용하는 화면 너비 기준입니다. 생략한 구간은 앞 구간의 값을 이어받으며 `base`도 생략하면 해당 속성의 기본값을 사용합니다. 화면 크기에 따라 DOM을 교체하지 않아 입력값과 포커스를 유지합니다.

```tsx
import { Grid, GridItem, Select, TextArea, TextField, Button } from '@idenflu/idf-ui-react';
import '@idenflu/idf-ui-react/styles.css';

export function ProjectForm() {
  return <form onSubmit={event => event.preventDefault()}>
    <Grid columns={{ base:1, sm:2, lg:3 }} gap={24} alignItems="start" padding={16}>
      <TextField label="프로젝트 이름" name="name" required />
      <Select label="담당 팀" name="team" defaultValue="design"
              options={[{ value:'design', label:'프로덕트 디자인' },
                        { value:'engineering', label:'플랫폼 개발' }]} />
      <TextField label="담당자" name="owner" />
      <GridItem colSpan={{ base:1, sm:2 }}>
        <TextArea label="프로젝트 설명" name="description" rows={3} />
      </GridItem>
      <GridItem colSpan="full"><Button type="submit">저장</Button></GridItem>
    </Grid>
  </form>;
}
```

숫자 `colSpan`은 현재 Grid의 열 수 안으로 제한합니다. 전체 너비에는 `colSpan="full"`을 사용하면 열 수가 바뀌어도 해당 행의 처음부터 끝까지 배치합니다. `GridItem`은 해당 `Grid`의 직접 자식으로 배치하고, 중첩 영역에는 새 `Grid`를 사용합니다. 내용이 길면 줄바꿈·말줄임 또는 해당 영역의 스크롤 정책을 함께 지정하세요.

시각적 배치와 읽기·키보드 탐색 순서를 일치시키도록 DOM 순서를 구성합니다. `Grid`에는 키보드 이동이나 `role="grid"`를 자동으로 추가하지 않습니다. `style`은 기본 배치보다 우선하므로 필요한 CSS Grid 설정을 직접 확장할 수 있습니다.

## Table

`TableHeader`, `TableBody`, `TableFooter`는 각각 `thead`, `tbody`, `tfoot`으로 렌더링합니다. 각 섹션 안에 `TableRow`를 배치하고, 열·행 제목에는 `TableHeaderCell`, 데이터에는 `TableCell`을 사용합니다. 표 제목과 열 너비는 기본 HTML 요소인 `caption`과 `colgroup`으로 지정합니다.

기존 HTML 마크업에 패키지의 표 스타일을 적용하려면 `table`에 `idsTable-root`를, 섹션·행·셀에 각각 `idsTable-header`, `idsTable-body`, `idsTable-footer`, `idsTable-row`, `idsTable-cell`을 지정하세요. `th`에는 `idsTable-cell idsTable-headerCell`을 함께 지정합니다. 밀도는 `idsTable-sm`, `idsTable-md`, `idsTable-lg`로 지정하고, 행 hover를 켜려면 `idsTable-interactive`를 추가합니다.

`Table`의 `size`는 `sm`, `md`, `lg`이며 기본값은 `md`입니다. 헤더·본문·푸터의 셀 위아래 패딩은 각각 `--space-01`(4px), `--space-02`(8px), `--space-03`(12px)입니다. 모든 크기에 같은 글자 크기와 좌우 패딩을 적용합니다. 표는 크기를 `data-size`가 아닌 `data-density`로 표시하므로 셀 안의 `Badge`는 표 크기를 상속하지 않습니다. `Pagination`의 `size`도 `sm`, `md`, `lg`이며 페이지 버튼의 높이를 정합니다. `density`라는 이름은 `default`·`compact` 두 값만 쓰는 `DataGrid`의 행 간격에만 사용합니다. 헤더와 푸터에는 진한 구분선을, 본문 행 사이에는 연한 구분선을 사용합니다. 본문의 마지막 행은 진한 구분선으로 마감하며, 세로 스크롤이 생기면 이 선을 숨깁니다. 열 너비는 데이터에 맞게 `colgroup`으로 정의합니다.

`Table`은 좁은 화면에서 가로로 스크롤할 수 있는 영역을 기본으로 제공합니다. 영역에 접근성 이름을 붙이려면 `scrollLabel`을 지정하세요. 기존 `TableContainer`를 사용하면 해당 컨테이너가 가로 스크롤을 담당합니다.

높이가 정해진 세로 flex 레이아웃에서는 `Table`을 직접 자식으로 배치하고 `fillHeight`를 지정하세요. 표가 위쪽 도구 모음 아래 남은 높이를 채우고, 헤더와 푸터 사이에서 본문을 스크롤할 수 있습니다. 높이가 바깥쪽 flex 레이아웃에서 전달된다면 중간 flex 항목에도 `min-height: 0`을 지정하세요.

```tsx
<div style={{ display: 'flex', flexDirection: 'column', height: 280, gap: 8 }}>
  <p>프로젝트 목록</p>
  <Table fillHeight scrollLabel="프로젝트 표 스크롤">
    <TableHeader><TableRow><TableHeaderCell scope="col">프로젝트</TableHeaderCell></TableRow></TableHeader>
    <TableBody>{projects.map(project => <TableRow key={project.id}><TableCell>{project.name}</TableCell></TableRow>)}</TableBody>
    <TableFooter><TableRow><TableCell>{projects.length}개 프로젝트</TableCell></TableRow></TableFooter>
  </Table>
</div>
```

표 전체에 고정폭 숫자를 적용합니다. 셀 내용에 필요한 정렬, 줄바꿈, 보조 문구 스타일은 사용하는 곳에서 지정하세요. 아래 예시는 파일 크기 열을 끝에 정렬하고 한 줄로 표시합니다. 20px 높이의 배지를 쓰려면 `size="sm"`을 지정합니다. 표 안의 체크박스는 행 높이를 늘리지 않습니다.

`interactive`를 지정한 표는 일반 행과 선택 행의 hover 배경을 구분합니다. 행 클릭으로 선택하거나 상세를 여는 표에 사용하며, 포인터 커서와 행 안의 키보드 포커스 표시도 함께 적용합니다. 선택한 행에는 `data-selected="true"`를 지정해 배경과 시작선으로 강조합니다. 선택 상태는 체크박스처럼 키보드로 조작할 수 있는 컨트롤로도 제공합니다.

```tsx
import { useState, type CSSProperties } from 'react';
import { Checkbox, Table, TableHeader, TableBody, TableRow, TableHeaderCell, TableCell } from '@idenflu/idf-ui-react';
import '@idenflu/idf-ui-react/styles.css';

const numericStyle: CSSProperties = { textAlign: 'end', whiteSpace: 'nowrap' };

const files = [
  { id: 'tokens', name: 'design-tokens.json', size: 0.2 },
  { id: 'brand', name: '브랜드 가이드.pdf', size: 24.8 },
  { id: 'draft', name: '릴리스 노트.md', size: 0.1 },
];

export function FileTableExample() {
  const [selected, setSelected] = useState<Set<string>>(() => new Set(['tokens']));
  const allSelected = files.length > 0 && files.every(file => selected.has(file.id));
  const toggle = (id: string) => setSelected(current => {
    const next = new Set(current);
    if (next.has(id)) next.delete(id); else next.add(id);
    return next;
  });
  return <Table scrollLabel="공유 파일 목록" interactive size="sm">
    <caption className="sr-only">공유 파일과 선택 상태</caption>
    <TableHeader><TableRow>
      <TableHeaderCell scope="col"><Checkbox label={<span className="sr-only">모든 파일 선택</span>}
        checked={allSelected} indeterminate={selected.size > 0 && !allSelected}
        onChange={() => setSelected(allSelected ? new Set() : new Set(files.map(file => file.id)))} /></TableHeaderCell>
      <TableHeaderCell scope="col">파일</TableHeaderCell><TableHeaderCell scope="col" style={numericStyle}>크기</TableHeaderCell>
    </TableRow></TableHeader>
    <TableBody>{files.map(file => <TableRow key={file.id}
      data-selected={selected.has(file.id) || undefined}
      onClick={event => { if (!(event.target as Element).closest('label, input, button, a')) toggle(file.id); }}>
      <TableCell><Checkbox label={<span className="sr-only">{file.name} 선택</span>}
        checked={selected.has(file.id)} onChange={() => toggle(file.id)} /></TableCell>
      <TableCell>{file.name}</TableCell><TableCell style={numericStyle}>{file.size}MB</TableCell>
    </TableRow>)}</TableBody>
  </Table>;
}
```
