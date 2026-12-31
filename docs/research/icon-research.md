# 아이콘 확장 근거

**Outline 259종**의 원본은 `icons.svg`입니다. 그중 **22종**은
`icons-fill.svg`에 Fill 전용 도형이 있습니다. 같은 이름으로
`<Icon name="bookmark" variant="fill" />`처럼 사용합니다.
개별 컴포넌트는 `BellIcon`(Outline)과 `BellFillIcon`(Fill)처럼 구분합니다.
`-fill` 별칭은 제공하지 않습니다.
현재 사용법과 이름 정책은
[아이콘 참조](../reference/icons.md), 형태 기준은
[아이콘 디자인 원칙](../reference/icon-design-principles.md)을 따릅니다.
아래 2026-11-02·04 조사 내용은 당시의 선정 근거를 보존한 기록이며,
`-fill` 이름의 Filled·별칭·선 끝 처리에 대한 설명도 당시 정책입니다.

조사일: 2026-11-02. MUI·Material Symbols·Ant Design·Heroicons·Lucide의 공식 문서와 카탈로그를 비교했다. 아래 선정은 여러 라이브러리에 반복해서 등장하는 개념과 이 스튜디오의 탐색·폼·데이터·커머스 용도를 기준으로 한다. 다운로드 수나 실제 제품 사용 빈도의 순위를 측정한 결과는 아니다.

## 공식 자료에서 확인한 내용

| 자료 | 확인한 내용 | 이번 확장에 적용한 판단 |
| --- | --- | --- |
| [MUI Icons](https://mui.com/material-ui/icons/), [Material Icons 카탈로그](https://mui.com/material-ui/material-icons/) | Filled가 기본이며 Outlined·Rounded·Two-tone·Sharp 테마를 제공한다. 컴포넌트 이름에 테마 접미사를 붙여 구분한다. | 기존 파일명 규칙을 유지하면서 같은 개념의 Outline/Filled를 명시적으로 구분한다. |
| [Google Material Symbols 가이드](https://developers.google.com/fonts/docs/material_symbols) | FILL 축은 기본 0과 완전히 채운 1을 제공하며 상태 전환·상호작용을 표현하는 데 사용할 수 있다. | 북마크의 기본/선택 상태에 Outline/Filled 쌍을 사용한다. 가변 폰트 자체는 도입하지 않는다. |
| [Ant Design Icon 공식 문서 소스](https://github.com/ant-design/ant-design/blob/master/components/icon/index.en-US.md), [공식 SVG 목록](https://github.com/ant-design/ant-design-icons/tree/master/packages/icons-svg/svg) | `StarOutlined`·`StarFilled`·`StarTwoTone`처럼 테마를 구분한다. SVG의 크기와 색상을 조정할 수 있다. | 선호·저장·알림 등 구분이 유용한 개념에 Filled 짝을 제공한다. |
| [Heroicons 공식 README](https://github.com/tailwindlabs/heroicons#react), [24px Outline 목록](https://github.com/tailwindlabs/heroicons/tree/master/optimized/24/outline) | 24×24 Outline과 Solid를 별도 제공하며 20×20·16×16 Solid도 제공한다. | 24px 기준의 두 형태를 비교하되, 기존 스튜디오의 각진 선 끝과 1.5px 선 두께를 유지한다. |
| [Lucide 아이콘 목록](https://lucide.dev/icons/), [Filled 아이콘 안내](https://lucide.dev/guide/react/advanced/filled-icons) | 광범위한 Outline 개념을 제공한다. Filled는 공식 지원하지 않으며 일부 아이콘에서만 `fill`이 동작할 수 있다고 설명한다. | 모든 Outline에 단순히 `fill`을 적용하지 않고 Filled 도형을 따로 작성한다. |

Ant Design과 Heroicons의 웹 카탈로그는 조사 시 HTTP 403을 반환해 공개 공식 GitHub 문서·목록으로 확인했다.

## 선정 범위

| 제품 용도 | 신규 Outline | 카탈로그에서 확인한 대응 개념의 예 |
| --- | --- | --- |
| 탐색·콘텐츠 | `home`, `folder`, `external-link`, `image`, `globe` | MUI Home·Folder·OpenInNew·Image·Public, Heroicons home·folder·arrow-top-right-on-square·photo·globe-alt |
| 편집·작업 | `edit`, `save`, `refresh`, `attachment`, `undo`, `redo`, `sort` | MUI Edit·Save·Refresh·AttachFile·Undo·Redo·Sort, Ant Design edit·save·reload·paper-clip·undo·redo·sort-ascending |
| 협업·선호·계정 | `bell`, `chat`, `heart`, `star`, `bookmark`, `users`, `shield-check`, `logout` | MUI Notifications·Chat·Favorite·Star·Bookmark·Group·VerifiedUser·Logout, Heroicons bell·chat-bubble-left·heart·star·bookmark·users·shield-check |
| 데이터·대시보드 | `dashboard`, `chart-bar`, `chart-line` | MUI Dashboard·BarChart·ShowChart, Ant Design dashboard·bar-chart·line-chart |
| 커머스·업무 | `cart`, `credit-card`, `receipt`, `tag`, `briefcase` | MUI ShoppingCart·CreditCard·Receipt·Label·Work, Heroicons shopping-cart·credit-card·receipt-percent·tag·briefcase |
| 입력·위치·도움 | `camera`, `location`, `send`, `help-circle` | MUI CameraAlt·LocationOn·Send·Help, Heroicons camera·map-pin·paper-airplane·question-mark-circle |

동일한 의미도 라이브러리마다 이름과 도형이 다르다. 대응 예는 개념 선정의 근거이며 파일명·경로·도형을 그대로 가져왔다는 의미는 아니다.

신규 Filled는 `home`, `folder`, `bell`, `chat`, `heart`, `star`, `bookmark`, `image`, `users`, `shield-check`, `dashboard`, `cart`, `credit-card`, `receipt`, `tag`, `briefcase`, `camera`, `location`, `send`, `help-circle`의 20종이다. 파일과 React 이름에는 `-fill`을 붙인다.

2026-11-02 확장 당시에는 기존 47종에 Outline 32종·Filled 20종을 더한 **99종**이었다. 이후 애플리케이션 1종, 업무 24종, 상태 6종, 권한·역할 10종을 더한 시점에는 **140종(Outline 106종·Filled 34종)**이었다. 당시에는 공개 React `Icon`과 공통 CSS 마스크로 사용할 수 있었고, 기존 `plus`·`email` 같은 별칭도 유지했다.

## 업무·데이터 확장 · 2026-11-04

현재 폼·데이터그리드·워크스페이스의 동작을 기준으로 선정했다. 아래 이름은
idenflu mono의 공개 이름이며 외부 라이브러리의 이름과 일치할 필요는 없다.
외부 라이브러리를 런타임 의존성으로 추가하지 않고 기존 톤에 맞춰 작성했다.

| 용도 | 추가 이름 | 선택 이유 |
| --- | --- | --- |
| 정렬·필터 | `sort-ascending`, `sort-descending`, `filter-clear` | 기존 `sort`만으로 구분하기 어려운 방향·초기화 동작을 표현한다. |
| 그리드·목록 | `columns`, `pin`, `pin-off`, `drag-handle`, `more-vertical` | 표시 열, 고정 상태, 순서 변경과 행 메뉴를 구분한다. |
| 문서·파일 | `file-text`, `folder-open`, `archive`, `share`, `printer` | 문서 종류, 폴더 상태와 문서 작업에 사용한다. |
| 계정·권한 | `user-plus`, `user-minus`, `login`, `unlock` | 멤버 초대·제외, 로그인과 잠금 해제에 사용한다. |
| 상태 | `error-circle`, `ban` | 오류와 사용 제한을 분리한다. 오류는 메시지, 제한은 사유와 함께 표시한다. |
| 설정·화면 | `sliders`, `maximize`, `minimize`, `sun`, `moon` | 상세 설정과 화면·테마 전환에 사용한다. 해·달은 기존 화면의 도형을 공통 자산으로 옮긴다. |

공식 개념 참고: Lucide의 [정렬](https://lucide.dev/icons/arrow-up-narrow-wide),
[열](https://lucide.dev/icons/columns-3), [필터 초기화](https://lucide.dev/icons/funnel-x),
[드래그 핸들](https://lucide.dev/icons/grip-vertical),
[고정 해제](https://lucide.dev/icons/pin-off), [오류](https://lucide.dev/icons/circle-x),
[Heroicons 카탈로그](https://heroicons.com/),
[Carbon 아이콘 목록](https://www.carbondesignsystem.com/building-blocks/foundations/icons/library).

24종 모두 24×24·1.5px·butt·miter 규칙을 사용한다. 선 끝을 둥글게 바꾸거나
전체에 Filled를 일괄 적용하지 않는다. 문서에서는 14·16·18·20px에서 비교하며,
정렬 전에는 아이콘을 숨기고 정렬 후에만 방향을 표시하는 예시를 제공한다.

## 상태·권한과 도형 보정 · 2026-11-04

실제 14·16px 표시와 SVG 원본을 함께 검토해 원형 프레임·파생형 비율·내부 밀도를 보정했다.
원형 오류·차단의 반지름은 10으로 맞추고, 잠금·파일·필터의 파생형은 원본 외곽을 재사용한다.
인물 계열의 머리와 어깨 곡선을 맞추고, 복잡한 빗금의 간격과 Filled 내부 여백을 확보했다.

상태 신규 6종은 `circle-dashed`, `circle-dot`, `pause-circle`, `minus-circle`,
`error-circle-fill`, `ban-fill`이다. 대기·진행·보류·비활성을 구분하며 완료는 체크,
주의는 삼각형, 오류는 원형 X, 차단은 원형 빗금을 사용한다. 검토 중은 진행 상태이고
검토가 필요한 조건은 주의 상태로 구분한다. 기본은 Outline, 반전 피드백은 대응 Filled를 사용한다.
진행 상태의 정지형 아이콘과 요청 처리 중의 Spinner는 역할을 나눈다.

권한·역할 신규 10종은 `key`, `shield`, `shield-off`, `shield-alert`, `user-check`,
`user-lock`, `user-settings`, `id-card`, `hierarchy`, `crown`이다. 역할 이름과 접근 결과를
구분해 표시하며 인물 복합 도형은 16px 이상을 권장한다. 소유자는 crown, 역할 관리는
user-settings, 접근 허용은 기존 shield-check, 거부는 shield-off로 표현한다.

상태 4종과 권한 6종의 원본은 [Lucide 0.468.0](https://github.com/lucide-icons/lucide/tree/0.468.0/icons)이다.
선 두께·끝·연결을 조정하고 인물·프레임·점의 크기는 기존 시스템에 맞췄다.
나머지는 기존 도형의 조합·반전이며 출처와 변경 내역은 자산의 [SOURCE.md](../../packages/react/assets/icons/idenflu/SOURCE.md)에 기록한다.

## 당시 사용 기준

- 일반 동작·보조 정보는 Outline을 기본으로 고려한다. 선택·즐겨찾기·저장 상태나 강조가 필요한 곳은 대응 Filled를 사용할 수 있다. 이는 이 스튜디오의 적용 기준이다.
- 화살표·편집·정렬처럼 채워도 상태 구분의 이점이 적은 개념은 Outline으로 유지한다. 모든 아이콘의 Filled를 기계적으로 만들지 않는다.
- 상태는 아이콘 형태 외에 `aria-pressed`·선택 속성·텍스트로도 전달한다. 아이콘만 있는 버튼의 이름은 버튼에 지정한다. [Lucide 접근성 안내](https://lucide.dev/how-to/accessibility)와 [MUI 접근성 안내](https://mui.com/material-ui/icons/#accessibility)를 참고했다.
- 신규 도형은 기존의 24×24·1.5px·butt·miter 규칙에 맞춰 이 스튜디오용으로 작성했다. 외부 라이브러리를 런타임 의존성으로 추가하거나 원본 47종을 교체하지 않는다. 출처 구분은 [SOURCE.md](../../packages/react/assets/icons/idenflu/SOURCE.md)에 기록한다.

## 행 간격·설비 확장 · 2026-11-15

외부 카탈로그의 사용 빈도가 아닌 현재 컴포넌트와 화면의 용도를 기준으로 선정했다.

| 추가 이름 | 선정 근거 |
| --- | --- |
| `rows-compact`, `rows-comfortable` | 데이터그리드에서 직접 그리던 두 행 간격 SVG를 공통 자산으로 옮긴다. |
| `conveyor` | 컨베이어 메뉴에서 사용하던 보관함 `archive`를 설비 모티프로 구분한다. |
| `wrench` | 설비 점검·정비를 일반 설정과 구분한다. |

4종 모두 24×24·1.5px·square·miter 규칙을 따른다. 컨베이어의 곡선은
순환 벨트와 롤러를 식별하는 요소이며, 지지대 접합부에만 butt를 적용한다.
기존 `columns`와 `filter-clear`도 표시 열·필터 초기화 동작에 재사용한다.

## 목록·설비·데이터·기기 확장 · 2026-11-27

[이슈 #2](https://github.com/idenflu/idenflu-design-system-studio/issues/2)의 목록 아이콘 3종과
설비·데이터·기기 화면에 필요한 23종을 더해 26종을 추가하고 `line-height`를 수정했다.
외부 카탈로그의 사용 빈도가 아닌 현재 설비·업무 화면의 용도를 기준으로 선정했다.

| 용도 | 추가 이름 | 선정 근거 |
| --- | --- | --- |
| 목록·표시 | `list-expand`, `list-fold`, `dot` | 목록 전체 펼치기·접기와 단독 상태 점을 표시한다. |
| 설비·물류 | `factory`, `truck`, `package`, `warehouse`, `gauge`, `thermometer`, `zap`, `activity` | 기존 `conveyor`·`wrench`와 함께 생산·운송·보관과 계측 값을 구분한다. |
| 상태·데이터 흐름 | `trending-up`, `trending-down`, `cloud-upload`, `cloud-download`, `server`, `layers`, `power` | 추세와 클라우드 전송, 시스템 구성과 전원 상태를 나타낸다. |
| 커뮤니케이션·기기 | `phone`, `smartphone`, `monitor`, `mic`, `video`, `at-sign`, `qr-code`, `barcode` | 연락 수단과 기기, 식별 코드 입력을 나타낸다. |

후보였던 `refresh`는 기존 `rotate`와 의미가 겹쳐 `cloud-download`로 대체했다.
`alert-octagon`은 오류 `x-circle`·차단 `ban`·주의 `warning`으로 구분한 상태 체계와
의미가 겹쳐 제외했다. `line-height`는 가운데 줄을 없애 `menu`와 구분했다.

26종 모두 24×24·1.5px·square·miter 규칙과 정사각형 18·원 20 키라인을 따르며,
렌더링한 외곽이 24×24 캔버스를 벗어나지 않는 것을 확인했다. 원형은 기존과 같은
r=9.25를 사용하고, 외부에 드러나는 선 끝은 square, 다른 선과 만나는 끝만 butt로 처리했다.
`trending-*`의 대각선은 `external-link`처럼 화살촉 안쪽 모서리에서 끝나며,
`list-expand`·`list-fold`는 `line-height`와 같은 선 길이와 화살촉 크기를 공유한다.
`zap`은 예각의 miter가 세로 키라인을 넘지 않도록 높이를 조정했다.

다음 두 가지는 원칙의 예외로 기록한다. `truck`의 바퀴는 겹침 간격을 두지 않고
`sliders`의 손잡이처럼 차체 하단 선과 접합한다. `layers`는 관례적인 모티프인 비스듬히
쌓은 판 모양을 유지한다. 크기별 권장 안내는 따로 두지 않으며, 14·16·18·20px에서
기존 아이콘과 크기·밀도를 비교했다.

## 업무 아이콘 54종 추가 검증

업무 화면 12종, 편집기 7종, 구매·협업·재무 등 35종을 같은 SVG 원본에 등록했습니다.
14·16·20·24·32px로 라이트와 다크에서 비교했습니다. CSV와 PDF는 작은 크기에서
글자 구별이 어려워 버튼 이름이나 메뉴 문구로 형식을 함께 표시합니다.
저장한 검색은 14·16px에서 돋보기 안의 책갈피가 작아 기존 책갈피를 유지합니다.

아이콘 선택기 표본은 이름과 모든 도형을 함께 불러옵니다. Outline과 Fill 합계가
227개에서 281개로 늘면서 gzip 9,470B에서 11,602B로 늘었습니다. 선택기의 상한을
12KB로 정하고 이름, 동적 렌더러, 선택기의 측정값별 추가 허용량은 0B를 유지합니다.
개별 아이콘 표본은 597B로 유지됐습니다.

편집기 서식 7종을 공용 아이콘으로 바꾸면서 일부 코드가 첫 화면으로 이동했습니다.
같은 환경에서 `88018860`과 비교하면 편집기 표본의 첫 화면은 23,456B에서
23,844B로 늘고 지연 로드 파일은 31,025B에서 30,630B로 줄었습니다.
두 파일의 합계는 7B 줄었고 첫 화면의 추가 허용량은 500B를 유지합니다.
