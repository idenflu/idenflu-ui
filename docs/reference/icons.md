# React 아이콘 참조

`icons.svg`의 205개 심볼이 Outline 아이콘의 원본이고, 그중 22종의 Fill 도형은 `icons-fill.svg`에 있습니다. Foundations의 아이콘 목록에서 영문 이름과 개별 컴포넌트 이름을 검색할 수 있고, Fill 지원 22종과 검색·추가·삭제 같은 기본 아이콘, 설비·물류 아이콘은 ‘북마크’, ‘즐겨찾기’, ‘경고’, ‘지게차’ 같은 한글 이름과 동의어, 용도로도 찾을 수 있습니다. 한글 이름과 검색어는 [아이콘 목록 데이터](../../site/pages/foundations/icons/icon-catalog.ts)의 `iconDescriptions`에 있습니다.

```tsx
import { Icon } from '@idenflu/idf-ui-react';
import { SearchIcon } from '@idenflu/idf-ui-react/icons';
import '@idenflu/idf-ui-react/styles.css';

<Icon name="search" />
<Icon name="search" size={24} />
<SearchIcon size={20} label="검색" />
```

`Icon`과 개별 아이콘 컴포넌트의 기본 크기는 16px입니다. 숫자 `size`를 전달하면 가로와 세로에 픽셀 단위로 적용합니다. `Icon`은 현재 글자색으로 표시되며 접근성 트리에서 숨겨집니다. 의미를 전달하는 개별 아이콘에는 `label`을 지정하세요. 아이콘만 있는 버튼에는 버튼의 접근 가능한 이름을 지정하세요.

기존 이름과 `-fill` 이름의 Filled 아이콘은 최종 목록에서 제거되었습니다. 예를 들어 `add`, `close`, `person`, `microsoft-excel`은 각각 `plus`, `x`, `user`, `excel`로 변경합니다. 선택·강조 상태의 채운 형태는 아래 [Outline과 Fill](#outline과-fill)의 `variant`를 사용합니다.

아이콘 원본을 수정한 후 패키지 디렉터리에서 `npm run generate:icons`를 실행하고 `npm run check:icons`로 생성 결과를 확인합니다. 생성된 컴포넌트와 마스크 CSS, 이름 타입과 배열은 직접 수정하지 않습니다. 형태 기준은 [아이콘 디자인 원칙](icon-design-principles.md)을 참고합니다.

## 아이콘 목록 사용

아이콘 선택 화면처럼 앱에서 전체 목록이 필요하면 `iconNames`를, Fill을 지원하는 이름만 필요하면 `fillIconNames`를 가져옵니다. 두 배열은 영문 이름순이며 값을 `Icon`의 `name`에 그대로 전달할 수 있습니다.

```tsx
import { useState } from 'react';
import { Icon, IconButton, TextField, iconNames, type IconName } from '@idenflu/idf-ui-react';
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

- 서버나 저장소에서 받은 문자열은 `iconNames.find(name => name === value)`로 확인합니다. 지원하는 이름이면 `IconName`, 아니면 `undefined`를 반환합니다.
- 배열은 읽기 전용입니다. 순서를 바꾸려면 `[...iconNames]`로 복사합니다.
- 한글 이름, 분류와 검색어는 제공하지 않습니다. 필요하면 앱에서 이름별 문구를 정합니다.
- 메뉴처럼 사용할 아이콘이 정해져 있으면 전체 목록 대신 필요한 이름만 `IconName[]`으로 둡니다.
- Next.js App Router에서는 `'use client'`를 선언한 파일에서 배열을 사용합니다. 패키지 기본 경로가 클라이언트 경계이므로 서버 컴포넌트에서는 배열 값을 읽을 수 없습니다.

## Outline과 Fill

기본 상태에는 Outline을, 선택하거나 강조할 때 같은 이름의 Fill을 사용합니다. `variant`를 생략하면 지금처럼 Outline으로 표시되므로 기존 코드는 바꿀 필요가 없습니다. 크기, 글자색 상속, 접근성 트리에서 숨기는 동작도 두 형태가 같습니다.

```tsx
import { useState } from 'react';
import { Icon, IconButton } from '@idenflu/idf-ui-react';
import '@idenflu/idf-ui-react/styles.css';

export function BookmarkToggle() {
  const [bookmarked, setBookmarked] = useState(false);
  return (
    <IconButton
      label="북마크"
      aria-pressed={bookmarked}
      onClick={() => setBookmarked(value => !value)}
    >
      <Icon name="bookmark" variant={bookmarked ? 'fill' : 'outline'} />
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
- `IconProps`는 기존처럼 확장할 수 있는 interface입니다. `IconProps<'search'>`처럼 이름을 지정하면 그 이름에서 허용하는 `variant`만 받습니다.
- Fill은 name 기반 `Icon`에서 제공합니다. `@idenflu/idf-ui-react/icons`의 개별 컴포넌트는 Outline만 제공합니다.

Fill 도형의 원본은 `assets/icons/icons-fill.svg`입니다. 심볼 `id`는 Outline 이름과 같아야 하며, 생성기는 Outline에 없는 이름이나 허용하지 않는 요소·속성을 거부합니다. 생성 결과는 `FillIconName` 타입, `fillIconNames` 배열과 `.idsIcon-fill.icon-<이름>` 마스크 CSS입니다. Foundations 아이콘 목록의 형태 선택과 ‘Outline과 Fill 22종’ 섹션에서 16px·24px, 라이트·다크 테마의 두 형태를 비교할 수 있습니다.

알림 상태에는 기존 `bell` 외에 `bell-dot`, `bell-check`를 사용할 수 있습니다.

## 설비·물류 아이콘 추가

컨베이어 관리와 점검 일정 화면에서 설비 유형과 현장 작업을 구분하는 32종을 제공합니다. 기존 이름과 공개 경로는 그대로 유지하며, 모두 `Icon`의 `name`과 `@idenflu/idf-ui-react/icons`의 개별 컴포넌트로 사용할 수 있습니다.

| 분류 | 이름 |
| --- | --- |
| 설비·부품 | `motor` 모터, `sensor` 센서, `roller` 롤러, `gear` 기어, `valve` 밸브, `pump` 펌프 |
| 자동화 설비 | `robot-arm` 로봇팔, `agv` 무인 운반차, `amr` 자율 이동 로봇, `lift` 리프트, `sorter` 소터 |
| 컨베이어 | `conveyor-belt` 벨트형, `conveyor-roller` 롤러형, `conveyor-chain` 체인형, `conveyor-curve` 곡선형, `conveyor-junction` 분기·합류 |
| 물류 장비 | `forklift` 지게차, `pallet` 팔레트, `storage-rack` 적재 랙, `platform-cart` 운반 카트, `cargo-container` 컨테이너 |
| 물류 작업 | `inbound` 입고, `outbound` 출고, `picking` 피킹, `sorting` 분류, `packing` 포장 작업, `returns` 반품 |
| 설비 관리 | `emergency-stop` 비상 정지, `preventive-maintenance` 예방 정비, `fault` 고장, `vibration` 진동, `pressure` 압력 |

```tsx
import { Chip, Icon } from '@idenflu/idf-ui-react';
import { ForkliftIcon } from '@idenflu/idf-ui-react/icons';

<Icon name="conveyor-belt" />
<ForkliftIcon size={24} label="지게차" />
<Chip color="danger"><Icon name="fault" />고장</Chip>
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
