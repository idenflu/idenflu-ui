# React 아이콘 참조

`icons.svg`의 259개 심볼이 Outline 아이콘의 원본이고, 그중 22종의 Fill 도형은 `icons-fill.svg`에 있습니다. Foundations의 아이콘 목록에서 영문 이름과 개별 컴포넌트 이름을 검색할 수 있고, Fill 지원 22종과 검색·추가·삭제 같은 기본 아이콘, 설비·물류 아이콘은 ‘북마크’, ‘즐겨찾기’, ‘경고’, ‘지게차’ 같은 한글 이름과 동의어, 용도로도 찾을 수 있습니다. 한글 이름과 검색어는 [아이콘 목록 데이터](../../site/pages/foundations/icons/icon-catalog.ts)의 `iconDescriptions`에 있습니다.

## 업무 화면에서 고르기

- 형식이 정해지면 `CsvIcon`, `ExcelIcon`, `PdfIcon` 옆에 형식 이름을 표시합니다. 여러 형식을 여는 버튼에는 `DownloadIcon`을 씁니다.
- 열 고정은 `PinColumnStartIcon`과 `PinColumnEndIcon`으로 구분하고 오른쪽에서 왼쪽으로 읽는 표에서는 좌우를 뒤집습니다. 너비는 `ColumnWidenIcon`과 `ColumnNarrowIcon`으로 구분합니다.
- 프로젝트 보기는 `ChartGanttIcon`, `KanbanIcon`, `ListIcon`을, 역할 비교에는 `CompareIcon`을 씁니다. 편집기의 서식 아이콘 7종도 같은 경로에서 가져옵니다.
- 구매 품의는 `ShoppingCartIcon`, 결제 환불은 `RefundIcon`, 할인율은 `PercentIcon`으로 표시합니다. 편집 취소에는 `UndoIcon`을 사용합니다.
- 새로고침과 재조회는 `RotateIcon`, 검색·필터 조건 초기화는 `FilterClearIcon`, 보기·배치를 처음 상태로 되돌리는 버튼은 `UndoIcon`으로 구분하고 동작 이름을 함께 표시합니다.
- 고급 검색의 ‘저장한 조건’은 `BookmarkIcon`을 유지합니다. 14·16px에서는 돋보기 안에 넣은 작은 책갈피가 일반 검색과 구분되지 않아 복합 도형은 공개하지 않습니다.

## 개별 아이콘

아이콘이 정해져 있으면 `@idenflu/idf-ui-react/icons`에서 필요한 SVG 컴포넌트를 가져옵니다. 채움형은 `BellFillIcon`처럼 이름 끝에 `FillIcon`을 붙입니다.

```tsx
import { Button, IconButton } from '@idenflu/idf-ui-react';
import { BellFillIcon, SearchIcon } from '@idenflu/idf-ui-react/icons';
import '@idenflu/idf-ui-react/styles.css';

export function Toolbar() {
  return <>
    <Button><SearchIcon />검색</Button>
    <IconButton label="알림"><BellFillIcon /></IconButton>
    <SearchIcon size={20} label="검색" />
  </>;
}
```

개별 아이콘과 동적 `Icon`은 현재 글자색을 따릅니다. 기본 크기는 16px이며 상위 컴포넌트가 크기를 정할 수 있습니다. 숫자 `size`는 너비와 높이에 픽셀 단위로 적용합니다. 두 방식 모두 `ref`가 가리키는 요소는 `SVGSVGElement`입니다.

아이콘만으로 의미를 전달하면 `label`을 지정합니다. 보조 기술이 이미지와 이름을 읽습니다. 문구 옆의 장식용 아이콘은 `label`을 생략하면 접근성 트리에서 숨겨집니다. 아이콘만 있는 버튼에는 버튼의 이름을 지정합니다.

이전 이름 `add`, `close`, `person`, `microsoft-excel`은 각각 `plus`, `x`, `user`, `excel`로 변경합니다. 동적 아이콘의 채움형은 이름에 `-fill`을 붙이지 않고 [Outline과 Fill](#outline과-fill)의 `variant`로 지정합니다.

아이콘 원본을 수정한 후 패키지 디렉터리에서 `npm run generate:icons`를 실행하고 `npm run check:icons`로 생성 결과를 확인합니다. 생성된 컴포넌트, 도형 데이터, 이름 타입과 배열은 직접 수정하지 않습니다. 형태 기준은 [아이콘 디자인 원칙](icon-design-principles.md)을 참고합니다.

## 아이콘 목록 사용

`@idenflu/idf-ui-react/icons/names`는 이름과 타입만 제공합니다. React, SVG 도형, CSS를 불러오지 않으므로 서버에서도 저장한 이름을 확인할 수 있습니다. 전체 이름은 `iconNames`와 `IconName`, Fill을 지원하는 이름은 `fillIconNames`와 `FillIconName`을 사용합니다. 두 배열은 영문 이름순이며 읽기 전용입니다.

```ts
import { iconNames, type IconName } from '@idenflu/idf-ui-react/icons/names';

export const isIconName = (value: string): value is IconName =>
  iconNames.some(name => name === value);

export const unknownIcons = (saved: readonly string[]) =>
  saved.filter(value => !isIconName(value));
```

서버나 사용자가 실행 중에 고른 아이콘을 표시할 때는 `@idenflu/idf-ui-react/icons/dynamic`의 `Icon`을 사용합니다. 이 경로는 모든 아이콘의 도형을 포함합니다. 다음 예제는 저장된 이름이 없거나 잘못되면 `folder`를 선택하고 검색 결과만 그립니다. 한글 이름과 검색어는 앱에서 별도로 정합니다.

```tsx
import { useState } from 'react';
import { IconButton, TextField } from '@idenflu/idf-ui-react';
import { Icon } from '@idenflu/idf-ui-react/icons/dynamic';
import { iconNames, type IconName } from '@idenflu/idf-ui-react/icons/names';
import '@idenflu/idf-ui-react/styles.css';

export function IconPicker({ savedIcon }: { savedIcon?: string }) {
  const [query, setQuery] = useState('');
  // 저장한 이름이 목록에 없으면 기본 아이콘을 사용합니다.
  const [selected, setSelected] = useState<IconName>(
    () => iconNames.find(name => name === savedIcon) ?? 'folder',
  );
  const visible = iconNames.filter(name => name.includes(query.trim().toLowerCase()));

  return <>
    <TextField type="search" label="아이콘 검색" placeholder="영문 이름"
      value={query} onChange={event => setQuery(event.target.value)} />
    <div role="group" aria-label="아이콘 선택" style={{ display: 'flex', flexWrap: 'wrap', gap: 4 }}>
      {visible.map(name => (
        <IconButton key={name} label={name} aria-pressed={selected === name}
          onClick={() => setSelected(name)}>
          <Icon name={name} />
        </IconButton>
      ))}
    </div>
    <p role="status">{visible.length ? `선택한 아이콘: ${selected}` : '검색 결과가 없습니다.'}</p>
  </>;
}
```

## Outline과 Fill

기본 상태에는 Outline을, 선택하거나 강조할 때는 같은 이름의 Fill을 사용합니다. 동적 `Icon`은 `variant`를 생략하면 Outline으로 표시합니다. 두 형태의 크기, 색상, 접근성 동작은 같습니다.

```tsx
import { useState } from 'react';
import { IconButton } from '@idenflu/idf-ui-react';
import { BookmarkIcon, BookmarkFillIcon } from '@idenflu/idf-ui-react/icons';
import '@idenflu/idf-ui-react/styles.css';

export function BookmarkToggle() {
  const [bookmarked, setBookmarked] = useState(false);
  return (
    <IconButton
      label="북마크"
      aria-pressed={bookmarked}
      onClick={() => setBookmarked(value => !value)}
    >
      {bookmarked ? <BookmarkFillIcon /> : <BookmarkIcon />}
    </IconButton>
  );
}
```

Fill 도형은 다음 22종에서 제공하며 공개 타입 `FillIconName`과 같습니다.

| 용도 | 이름 | Fill을 쓰는 경우 |
| --- | --- | --- |
| 선택 토글 | `bookmark`, `star`, `heart`, `pin` | 북마크 저장, 즐겨찾기 등록, 좋아요 선택, 항목 고정 |
| 필터 적용 | `filter` | 필터 조건이 하나 이상 적용된 상태 |
| 홈·프로젝트 메뉴 | `home`, `dashboard`, `grid`, `folder`, `clock` | 홈·대시보드나 프로젝트 목록에서 현재 메뉴 |
| 일정·관리 메뉴 | `calendar`, `user`, `shield-check`, `settings`, `bell` | 점검 일정, 멤버, 권한, 설정, 알림 중 현재 위치 |
| 결과·안내 | `info`, `check-circle`, `warning`, `x-circle` | 안내, 성공, 주의, 오류를 문구와 함께 강조 |
| 작업 상태 | `pause-circle`, `minus-circle`, `ban` | 보류, 비활성, 차단을 문구와 함께 강조 |

- 메뉴에서는 현재 위치의 항목에만 Fill을 사용합니다. 알림 메뉴의 선택은 `bell`의 Fill로, 읽지 않은 알림은 `bell-dot`으로 구분합니다.
- 상태를 강조할 때는 상태 문구를 함께 표시합니다. 대기의 `circle-dashed`와 진행·검토 중의 `circle-dot`은 점선과 점이 구분되도록 Outline을 유지합니다. Alert·Toast·Chip·Badge와 기존 메뉴의 기본 아이콘은 Outline 그대로입니다.
- 화살표·편집·정렬 같은 일반 동작과 설비·물류 아이콘은 Fill을 제공하지 않습니다.
- 토글 버튼의 이름은 상태와 관계없이 같게 두고 `aria-pressed`로 선택 상태를 전달합니다. 아이콘의 형태는 시각적 보조 수단입니다.

### 지원하지 않는 이름

- JSX에 이름을 직접 쓰면 Fill이 없는 이름의 `variant="fill"`은 타입 오류입니다. 예를 들어 `<Icon name="search" variant="fill" />`은 컴파일되지 않습니다.
- `IconName` 타입의 변수처럼 범위가 넓은 이름이나 JavaScript에서 Fill이 없는 이름에 `fill`을 전달하면 오류 없이 Outline으로 표시합니다. 항상 Fill로 표시해야 하는 값은 `FillIconName`으로 좁혀 사용하세요.
- 목록에 없는 이름이나 빈 문자열은 TypeScript에서 허용하지 않습니다. 검증하지 않은 JavaScript 값이 들어오면 크기와 `label`을 유지한 빈 SVG를 렌더링합니다. 대체 아이콘은 앱에서 먼저 정합니다.

래퍼의 속성은 `IconProps<Name>`으로 확장합니다. 이름 타입만 필요할 때는 `import type`을 사용합니다. `IconProps<'search'>`는 `variant="outline"`만 허용합니다.

```tsx
import { useRef } from 'react';
import { Icon } from '@idenflu/idf-ui-react/icons/dynamic';
import type { IconProps, IconVariant } from '@idenflu/idf-ui-react/icons/dynamic';
import type { IconName } from '@idenflu/idf-ui-react/icons/names';

interface MenuIconProps<Name extends IconName> extends IconProps<Name> {
  selected?: boolean;
}

export function MenuIcon<Name extends IconName>({ selected, ...props }: MenuIconProps<Name>) {
  const ref = useRef<SVGSVGElement>(null);
  return <Icon<Name> {...props} ref={ref} data-selected={selected} />;
}

export function ServerIcon({ name, variant }: { name: IconName; variant?: IconVariant }) {
  return <MenuIcon name={name} variant={variant} />;
}
```

Fill 도형의 원본은 `assets/icons/icons-fill.svg`입니다. 심볼 `id`는 Outline 이름과 같아야 하며, 생성기는 Outline에 없는 이름이나 허용하지 않는 요소·속성을 거부합니다. Foundations 아이콘 목록의 형태 선택과 ‘Outline과 Fill 22종’ 섹션에서 16px·24px, 라이트·다크 테마의 두 형태를 비교할 수 있습니다.

알림 상태에는 기존 `bell` 외에 `bell-dot`, `bell-check`를 사용할 수 있습니다.

## 설비·물류 아이콘 추가

컨베이어 관리와 점검 일정 화면에서 설비 유형과 현장 작업을 구분하는 32종을 제공합니다. 모두 `Icon`의 `name`과 `@idenflu/idf-ui-react/icons`의 개별 컴포넌트로 사용할 수 있습니다.

| 분류 | 이름 |
| --- | --- |
| 설비·부품 | `motor` 모터, `sensor` 센서, `roller` 롤러, `gear` 기어, `valve` 밸브, `pump` 펌프 |
| 자동화 설비 | `robot-arm` 로봇팔, `agv` 무인 운반차, `amr` 자율 이동 로봇, `lift` 리프트, `sorter` 소터 |
| 컨베이어 | `conveyor-belt` 벨트형, `conveyor-roller` 롤러형, `conveyor-chain` 체인형, `conveyor-curve` 곡선형, `conveyor-junction` 분기·합류 |
| 물류 장비 | `forklift` 지게차, `pallet` 팔레트, `storage-rack` 적재 랙, `platform-cart` 운반 카트, `cargo-container` 컨테이너 |
| 물류 작업 | `inbound` 입고, `outbound` 출고, `picking` 피킹, `sorting` 분류, `packing` 포장 작업, `returns` 반품 |
| 설비 관리 | `emergency-stop` 비상 정지, `preventive-maintenance` 예방 정비, `fault` 고장, `vibration` 진동, `pressure` 압력 |

```tsx
import { Chip } from '@idenflu/idf-ui-react';
import { ConveyorBeltIcon, FaultIcon, ForkliftIcon } from '@idenflu/idf-ui-react/icons';
import '@idenflu/idf-ui-react/styles.css';

export function Equipment() {
  return <>
    <ConveyorBeltIcon label="벨트 컨베이어" />
    <ForkliftIcon size={24} label="지게차" />
    <Chip color="danger"><FaultIcon />고장</Chip>
  </>;
}
```

- 기존 `conveyor`는 컨베이어 설비 전체를 나타냅니다. `conveyor-*`는 이송 방식과 배치를 구분하는 세부 유형이며, 벨트형은 이어진 벨트, 체인형은 끊긴 체인 선, 롤러형은 롤러 열로 구분합니다.
- `package`는 상자·화물 같은 물품을, `packing`은 열린 상자에 물품을 넣는 포장 작업을 나타냅니다.
- `inbound`는 상자로 들어오는 화살표, `outbound`는 상자에서 나가는 화살표입니다. 화살표 방향과 상자의 위치가 함께 달라 16px에서도 구분됩니다.
- `agv`는 바닥 유도선을 따라 주행하는 운반차, `amr`은 주변을 감지해 스스로 경로를 정하는 로봇입니다. `sorter`는 자동 분류 장비, `sorting`은 분류 작업입니다.
- 설비 아이콘에는 가동 상태를 넣지 않았습니다. 가동·정비·고장·정지는 읽기 전용 `Chip`의 문구와 색으로 따로 표시해 같은 설비 아이콘을 모든 상태에서 사용합니다.
- 24×24·1.5px·square·miter 규칙을 유지합니다. `fault`의 균열은 공통 마스크 간격을, `conveyor-chain`은 끝 처리 없는 점선을 사용합니다. 16px과 24px, 라이트·다크 테마에서 Foundations 아이콘 페이지의 비교 섹션으로 확인할 수 있습니다.

문서 사이트 아이콘 목록은 ‘설비’와 ‘물류’ 분류를 따로 제공합니다. 컨베이어, `agv`, `amr`, `lift`, `sorter`처럼 두 분야에 쓰이는 아이콘은 두 분류에서 모두 찾을 수 있고, `barcode`, `qr-code`, `scan-line`은 ‘소통·미디어’와 ‘물류’에 함께 표시됩니다. 전체 목록에서는 각 아이콘을 한 번만 표시합니다.

## 목록·설비·데이터·기기 아이콘 추가

`list-expand`, `list-fold`, `dot`과 설비·물류의 `factory`, `truck`, `package`,
`warehouse`, `gauge`, `thermometer`, `zap`, `activity`를 제공합니다. 데이터 흐름에는
`trending-up`, `trending-down`, `cloud-upload`, `cloud-download`, `server`, `layers`,
`power`, 기기에는 `phone`, `smartphone`, `monitor`, `mic`, `video`, `at-sign`,
`qr-code`, `barcode`를 사용합니다.

목록 펼치기·접기는 `line-height`와 같은 선 길이와 화살촉 크기를 사용합니다.
`line-height`는 가운데 줄을 없애 메뉴 모양과 구분했습니다. 새로 고침은 기존
`rotate`, 오류·차단·주의는 기존 `x-circle`·`ban`·`warning`을 사용합니다.

## 행 간격·설비 아이콘 추가

`rows-compact`, `rows-comfortable`, `conveyor`, `wrench`를 제공합니다.
행 간격 두 종류는 데이터그리드의 기존 도형을 공통 자산으로 옮겼습니다.
`conveyor`는 컨베이어 설비, `wrench`는 점검·정비를 나타냅니다.
24×24·1.5px·square·miter 규칙을 유지하며 14·16·18·20px에서 비교할 수 있습니다.

## 탐색·작업 아이콘 추가

`history`, `bell-off`, `link-off`, `file-plus`, `folder-plus`, `panel-left`,
`chevrons-left`, `chevrons-right`를 제공합니다. 기존 파일·폴더·알림·링크의
외곽과 24×24·1.5px·square·miter 규칙을 유지합니다. 비활성 파생형은
빗금 주변을 마스크로 비워 작은 크기에서도 선이 뭉치지 않게 합니다.

## 편집·문서 작업 아이콘 추가

`clipboard`, `clipboard-check`, `zoom-in`, `zoom-out`, `list-checks`, `inbox`,
`message-square-plus`, `chart-pie`를 제공합니다. 확대·축소는 기존 검색 아이콘의
외곽을, 새 대화는 기존 채팅 아이콘의 외곽을 공유합니다. 클립보드 두 종류도
동일한 외곽을 사용하며, 모든 아이콘에 공통 Outline 규칙을 적용합니다.

## 일정·연동 아이콘 추가

`calendar-plus`, `calendar-check`, `file-check`, `archive-restore`, `database`,
`plug`, `wifi-off`, `scan-line`을 제공합니다. 일정·문서·보관의 파생형은 기존
외곽을 재사용하고, 연결 끊김의 빗금에는 공통 마스크 간격을 적용합니다.
