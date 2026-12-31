# 변경 이력

## 0.28.0 — 2026-12-31

게시일 2026-12-31 (KST) · 원본 main [`1098fa3`](https://github.com/idenflu/idenflu-ui/commit/1098fa34204a43857edb4027f771d9f709c98e3e) · 게시 커밋 [`a18f256`](https://github.com/idenflu/idenflu-ui/commit/a18f256e9b719bc4de177142440cdd2d1db43f86) · [실행 기록](https://github.com/idenflu/idenflu-ui/actions/runs/52910409690)

### 추가

- Chip에 tintedOutline 외형을 추가한다 (`6ab5215`)
- 표의 구성과 집계를 확장하고 검색과 선택 입력을 보강한다 (`e3c7736`)
- DataGrid에서 사용자별 표 설정을 저장하고 복원한다 (`59aead9`)
- 파이와 도넛에서 가리킨 조각만 선명하게 둔다 (`130806b`)
- 업무와 편집에 쓰는 아이콘 54종을 공개한다 (`1098fa3`)

### 수정

- 파이와 도넛의 바깥 라벨 연결선을 수평으로 잇는다 (`80771b0`)

### 기타

- 화면 밀도에 맞춰 표 머리글의 높이를 조정한다 (`14ed60b`)
- 테마별로 안내색과 상태 그래픽의 대비를 맞춘다 (`c1cf2c4`)

## 0.27.0 — 2026-12-30

게시일 2026-12-30 (KST) · 원본 main [`bb8ab8b`](https://github.com/idenflu/idenflu-ui/commit/bb8ab8ba1d33fdf415c85815ca00eb4aa34abcad) · 게시 커밋 [`f3270c1`](https://github.com/idenflu/idenflu-ui/commit/f3270c139c5972d8009b2ad9b59310796a627be0) · [실행 기록](https://github.com/idenflu/idenflu-ui/actions/runs/52753067901)

### 호환성 변경

- CSS로 다크 버튼을 브랜드 색에 맞추는 앱은 --ids-primary-control과 그 hover, pressed 변수를 지정하고 --ids-text-on-primary로 글자색을 맞춘다. (`c9a671e`)

### 추가

- 그리드의 제목 표시와 칸반 열 요약을 지원한다 (`1b53f7d`)
- 차트의 값과 선택을 바로잡고 폭포와 게이지를 추가한다 (`e300bc3`)

### 수정

- 다크 모드에서 선택한 칸반 카드의 글자 대비를 높인다 (`4a44dd6`)
- 다크 테마의 게이지와 선택 행, 칸반 열 대비를 높인다 (`ea93c76`)

### 기타

- 읽기 전용 필드를 통일하고 다크 채움 배경을 조정한다 (`91d2fbf`)

## 0.26.0 — 2026-12-29

게시일 2026-12-29 (KST) · 원본 main [`27fe1a0`](https://github.com/idenflu/idenflu-ui/commit/27fe1a076c70ca0c5bfdaf27303e87e417f564c0) · 게시 커밋 [`2ecde6b`](https://github.com/idenflu/idenflu-ui/commit/2ecde6bd8a75518506806b7e18953bd55077ba3e) · [실행 기록](https://github.com/idenflu/idenflu-ui/actions/runs/52448720329)

### 추가

- DataGrid 화면 전환 시 포커스를 유지하고 내보내기를 묶는다 (`99ea22e`)
- 좁은 화면에서 파일 목록과 표 조작을 간소화한다 (`98da437`)
- DataGrid 숫자 필터를 NumberField로 통일한다 (`b28694c`)
- DataGrid 셀 편집을 한 줄로 배치하고 연속 편집을 지원한다 (`75f970f`)
- DataGrid 셀 편집 버튼을 입력칸 밖에 띄운다 (`de471c0`)
- 달력 화살표로 이동할 때 새 날짜를 밀어 표시한다 (`deea0a8`)
- DataGrid 숫자 서식과 편집값 변환을 지원한다 (`e73840d`)
- FilterBar 조건 묶음과 상세 검색을 지원한다 (`f707cb3`)

### 수정

- 태그가 축약된 MultiSelect의 높이를 맞춘다 (`f7797e7`)
- 입력 라벨의 클릭 영역을 문구 너비로 줄인다 (`082b3ae`)
- DataGrid 숫자 필터의 하단 테두리 가림을 고친다 (`15a8c17`)
- 좁은 복수 선택 필드에 첫 선택값을 표시한다 (`41427c3`)
- DataGrid에서 아주 작은 소수의 자릿수를 보존한다 (`4a75dd6`)

### 문서

- 앱 적용 스킬에 화면 밀도와 표면 및 모션 설정을 안내한다 (`302998f`)
- 디자인 시스템 작업별 스킬과 검증 절차를 정리한다 (`e866657`)

### 기타

- 라이트 테마에서 표 양쪽 스크롤 음영을 흰색으로 바꾼다 (`138236d`)
- 표 양쪽 스크롤 음영을 두 테마 모두 32px로 넓힌다 (`7e91eb2`)
- 채움 입력 경계와 칸반 상태 및 닫기 버튼을 정돈한다 (`e79d306`)

## 0.25.0 — 2026-12-28

게시일 2026-12-28 (KST) · 원본 main [`7dfd146`](https://github.com/idenflu/idenflu-ui/commit/7dfd146b97465f8bf653c9ab905528b04f1de96f) · 게시 커밋 [`e4aea27`](https://github.com/idenflu/idenflu-ui/commit/e4aea27910fb9d80a1ef96fa7a63dbf698cc36b2) · [실행 기록](https://github.com/idenflu/idenflu-ui/actions/runs/52139551482)

### 호환성 변경

- DataGrid의 pinned와 data-pinned가 end도 지원합니다. 시작 열용 선택자는 [data-pinned="start"]로 한정하고 열 방향을 처리하는 코드에 end 분기를 추가하세요. (`f7dc4a4`)
- 기존 기준 일정을 계속 표시하려면 GanttChart에 showBaseline을 지정하세요. (`4f0ba35`)
- 값을 바꿀 Checkbox, Radio, Switch, Slider에서 readOnly를 제거한다. 파일 선택 창이 열려 있을 때는 input.files 대신 onFilesChange로 받은 값을 사용한다. (`93405c6`)
- 편집기 제출 값은 textarea를 찾는 대신 FormData에서 name으로 읽는다. 동일한 내용의 다른 문서를 열 때는 문서 ID를 편집기의 key로 지정한다. (`e00a56d`)
- 간트의 두 번째 인자를 받는 공유 함수는 작업 목록에 GanttChartTaskListChange, 연결에 GanttChartDependenciesChange를 사용한다. 첫 번째 인자만 받는 함수는 그대로 사용할 수 있다. (`14a118a`)
- ButtonVariant의 모든 값을 나열하는 객체나 분기문에 text 항목을 추가한다. (`9aff0b1`)

### 추가

- Tabs에서 외부 패널 연결과 선택 해제를 지원한다 (`b8a6b86`)
- NumberField 증감 버튼을 길게 누르면 점차 빠르게 반복한다 (`2e4881f`)
- Tabs 전체 탭 메뉴에 사용자 작업과 일괄 닫기를 추가한다 (`5322255`)
- 차트 5종에 첫 표시와 값 변경 모션을 제공한다 (`7e47361`)
- 브랜드와 화면 밀도를 독립적으로 설정한다 (`abe89dc`)
- 그리드와 차트를 확장하고 첨부 관리와 확인창을 추가한다 (`1c66812`)
- 차트 범례로 계열을 강조하고 테마별 색상 편집을 지원한다 (`a80a95c`)
- 차트를 PNG, SVG, CSV로 내보내는 옵션을 추가한다 (`03656b2`)
- Splitter에서 패널을 접고 이전 배치를 복원한다 (`f600dcd`)
- ImageViewer에서 이미지를 확대하고 회전한다 (`af47001`)
- 실험 컴포넌트 4종과 업무 템플릿 6종, 화면 밀도 설정을 추가한다 (`beeadba`)
- 카드 표면 스타일과 그림자 강도 설정을 추가한다 (`99a2d7c`)
- 데이터그리드 조건부 서식과 모션 설정을 지원한다 (`c725e20`)
- 간트 차트와 칸반 보드에서 프로젝트 작업을 편집한다 (`0ce9bfc`)
- 간트 차트에 작업 관리와 연결 편집, 내보내기를 추가한다 (`bb2dfce`)
- 간트 작업을 끌어 순서와 상하 관계를 변경한다 (`1a89f74`)
- 트리 상위 항목 선택과 계층 표의 첫 열 고정을 지원한다 (`1fa5f57`)

### 수정

- 차트 범례 테두리를 없애고 바깥 클릭으로 선택을 해제한다 (`f2fa604`)
- 고정폭 숫자의 자릿수가 어긋나는 문제를 고친다 (`e7c3073`)
- 다크 테마에서 선택 배경과 차트 파란색을 밝힌다 (`f7268cf`)
- 칸반 카드를 빠르게 끌어도 이동 위치를 놓치지 않는다 (`476a258`)
- 칸반 카드 밖에서도 드래그와 놓기를 추적한다 (`7227404`)
- 간트 차트 툴팁을 닫을 때 연결선 강조를 해제한다 (`83ad110`)
- 간트 차트의 열 너비 조절과 마우스 강조를 안정화한다 (`a6a0b97`)
- 간트 연결점을 누르면 작업 연결 창을 연다 (`17e8333`)
- 간트 연결점을 탭하면 손을 뗄 때 창을 연다 (`c76cf9f`)
- 여러 단어로 문서를 찾고 업그레이드 안내를 보완한다 (`21a22d7`)

### 기타

- Select 계열의 검색과 선택 처리를 분리한다 (`4ec55f7`)
- 지연 화면에 쓰는 코드와 문구를 분리한다 (`dc1cf8f`)

## 0.24.0 — 2026-12-25

게시일 2026-12-25 (KST) · 원본 main [`5e7c9c3`](https://github.com/idenflu/idenflu-ui/commit/5e7c9c36b732b3b34de70b1d2df3a3064f50171d) · 게시 커밋 [`551f4a8`](https://github.com/idenflu/idenflu-ui/commit/551f4a800ab3502e6ae08fc0c3b7222ef8163b4c) · [실행 기록](https://github.com/idenflu/idenflu-ui/actions/runs/51664179109)

### 호환성 변경

- CSS 변수는 --ids- 이름으로 옮기고 토큰의 크기는 control.sizes에서 읽는다. 아이콘은 /icons, /icons/dynamic, /icons/names에서 가져오고 ref는 SVGSVGElement로 바꾼다. docs/migrations/design-system.md에 따라 내부 클래스 참조를 교체한다. (`156dfc5`)
- BarChart의 stacked는 막대 끝에 마지막 계열의 값 대신 합계를 적고, 계열이 둘 이상이면 툴팁과 aria-valuetext 끝에 합계를 붙인다. 끝 숫자를 설명한 문구와 이 값을 비교하는 테스트를 고친다. (`8cce8a1`)
- ProportionBar 옆의 목록에 ChartMarker를 직접 붙였다면 다섯째 항목에 marker와 color를 지정하거나 legend로 목록을 표시한다. ChartMarker에는 가로 막대 기호가 없다. (`454ad1c`)
- 첫째 계열에 앱 강조색을 유지하려면 --ids-chart-series-1에 var(--ids-primary)를 지정한다. 이전 파이 표시에는 legendValues="share"와 sliceGap={0}을 지정한다. 기존 도넛 두께를 유지하려면 반지름의 45%를 계산해 thickness에 px 값으로 넘긴다. (`054331e`)

### 추가

- Tabs 선택 표시선이 새 탭으로 이동한다 (`dc9ef0a`)
- 입력을 확정할 수 없을 때 앱에 알린다 (`b281b87`)
- 입력 필드가 한국식 숫자와 날짜를 읽는다 (`f971f87`)
- SearchSelect에 화살표를 넣고 눌러서 연다 (`77b2746`)
- 목록과 표 검색에서 띄어쓰기를 구분하지 않는다 (`a003232`)
- Select에서 글자를 입력해 옵션으로 이동한다 (`4acd51d`)
- DataGrid에서 Shift로 행 범위를 선택한다 (`cbba3eb`)
- 파이와 도넛 차트를 추가한다 (`35b9bd5`)
- 여러 줄 높이와 금액 쉼표를 입력에 맞춘다 (`f4290c7`)
- 본문용 링크 Link를 추가한다 (`71fedef`)
- 항목과 값을 짝짓는 상세 목록을 추가한다 (`6023170`)
- Select에 지정 안 함 항목을 추가한다 (`7a4c9ef`)
- Select 목록 아래에 안내 문구를 표시한다 (`e7c4c4d`)
- DataGrid 열마다 정렬 기준을 정한다 (`d649821`)
- DataGrid에서 숨긴 열까지 내보낸다 (`f946ca5`)
- DataGrid 열을 한 줄로 줄여 표시한다 (`29e53df`)
- 좁은 DataGrid의 행을 카드로 표시한다 (`34c9401`)
- Select 검색에서 목록에 없는 값을 받는다 (`7ead20d`)
- 원시 팔레트에 주황·보라·청회색을 추가한다 (`9c92ffc`)
- PieChart 라벨의 글자와 위치를 바꾼다 (`2e589a9`)
- 파이와 도넛에서 선택한 조각만 확대한다 (`1ac4013`)
- 누적 막대의 숫자 굵기와 파이·도넛 선택 간격을 조정한다 (`017869e`)

### 수정

- 가상 스크롤이 전체 행을 그리지 않는다 (`f311603`)
- 읽기 전용 필드를 편집 가능한 필드와 구분한다 (`3a7cdfb`)
- 터치 화면에서 입력 글자를 16px 이상으로 표시한다 (`6bc57a3`)
- 페이지 번호와 Segmented의 배경을 상태에 맞춘다 (`764d328`)
- 폼 안에 둔 Dialog가 바깥 폼을 제출하지 않는다 (`68f23f2`)
- 마우스로 창을 여닫을 때 포커스 테두리를 숨긴다 (`9f1ec75`)
- 휴대폰에서 Drawer 본문이 좁아지지 않게 한다 (`9e81ad0`)
- 단독 Checkbox와 Switch의 클릭 높이를 필드에 맞춘다 (`330b42b`)
- DataGrid의 숫자 열 머리글을 값의 끝에 맞춘다 (`3d1d1f3`)
- 한글 문장을 낱말 단위로 줄바꿈한다 (`46c3f2f`)
- LineChart에 없는 계열의 강조를 무시한다 (`f2799ae`)
- PieChart 오른쪽 범례에서 가운뎃점을 없앤다 (`0768ce1`)

### 기타

- 차트 기본 색을 더 선명하게 바꾼다 (`0ddae6c`)
- 앞에 아이콘을 둔 필드의 글자 위치를 맞춘다 (`d6423fa`)
- 옵션이 많은 선택 목록을 빨리 연다 (`4310282`)
- 파이와 도넛의 조각 안 라벨 굵기를 500으로 낮춘다 (`5e7c9c3`)

## 0.23.0 — 2026-12-24

게시일 2026-12-24 (KST) · 원본 main [`dd7c124`](https://github.com/idenflu/idenflu-ui/commit/dd7c1248fc8110db6efcc85ed4a43d0db048b87f) · 게시 커밋 [`5ed7817`](https://github.com/idenflu/idenflu-ui/commit/5ed7817b8662d083c977ffae85cc71b8408ecfa5) · [실행 기록](https://github.com/idenflu/idenflu-ui/actions/runs/51524283666)

### 호환성 변경

- 사각형을 유지하려면 Avatar에 shape="square"를 지정하세요. (`8938d0e`)
- NumberField, DatePicker, DateRangePicker의 onValueChange로 포커스가 빠지는 시점을 확인하던 앱은 필드의 onBlur를 사용합니다. (`3de1c92`)
- 숫자·날짜·시간 필드의 error로 폼 제출을 막던 앱은 onSubmit에서 오류 상태를 직접 확인합니다. (`78c92ba`)
- 닫힌 Select, SearchSelect, MultiSelect에는 옵션 요소가 없습니다. 옵션을 직접 찾는 앱 테스트는 목록을 먼저 엽니다. (`01aec7b`)
- 본문이 14px이 아닌 앱에서는 List, Accordion, CardDescription, Stepper, DataState, DropdownMenu, Select 옵션의 글자가 14px/22px로 바뀝니다. 앱의 크기를 유지하려면 :root나 해당 영역에 --font-size-body와 --line-height-body를 지정합니다. (`e079cba`)
- --info-lightest로 Avatar 배경을 조정하던 앱은 --primary-lightest를 바꾸거나 Avatar의 className에 background를 지정합니다. (`b91647a`)
- modal={false}로 연 Dialog가 문서에 놓인 자리 대신 화면 가운데에 열립니다. 다른 위치가 필요하면 className이나 style에 top 또는 bottom을 지정하세요. 문서 흐름의 자리는 position: absolute로 유지합니다. (`3e71c78`)
- 기존 좌우 외곽선을 유지하려면 Table과 DataGrid에 showSideBorders를 지정한다. TableContainer를 쓸 때도 Table에 지정한다. (`b3b5570`)
- ButtonLink에 href 또는 render를 지정한다. ButtonLinkProps를 확장할 때는 교차 타입을 쓴다. IconButton에서 tooltip이 true이면 label이 표시되므로 숨기려면 생략하거나 false를 쓴다. (`6cfa204`)

### 추가

- requiredMark로 폼과 필드의 필수 표시를 지정한다 (`a006fd4`)
- 막대, 꺾은선, 추이선과 비율 막대 차트를 추가한다 (`5f1b4bb`)
- DataGrid의 숨긴 열과 너비를 저장하고 복원한다 (`d5992e2`)
- DataGrid 열마다 파일에 저장할 값을 지정한다 (`1f418fe`)
- DataGrid에 id와 포커스 이벤트를 지정한다 (`5998f59`)
- 숫자·날짜 필드에 data 속성과 onBlur를 전달한다 (`20f6eb0`)
- 날짜·시간 필드의 라벨을 왼쪽에 둔다 (`30a2850`)
- DataGridCellEditor에 id·data 속성을 전달한다 (`6296cc8`)
- Select와 선택 묶음에 id·data 속성을 전달한다 (`cd8d66d`)
- 여러 줄 입력과 선택 필드의 라벨을 왼쪽에 둔다 (`e45674c`)
- Tree가 현재 항목의 상위 그룹을 펼치게 한다 (`a336c28`)
- 빈 화면을 안내하는 EmptyState를 추가한다 (`3287b13`)
- Tabs 등 표시 컴포넌트에 id와 onBlur를 전달한다 (`31c0080`)
- 버튼과 메뉴 항목을 링크로 쓸 수 있게 한다 (`613af9e`)
- 팝업과 툴팁에 id·data 속성을 전달한다 (`1866e3b`)
- BarChart의 여러 계열을 기본 색으로 구분한다 (`1ad5e53`)
- 차트에서 가리킨 항목의 값을 그 옆에 띄운다 (`bcc628c`)
- 차트에 색 목록을 colors로 한 번에 넘긴다 (`3ba7ac8`)
- 차트 범례를 위·아래·오른쪽에 두고 정렬한다 (`dcc65cc`)
- 선 차트와 스파크라인에 곡선과 계단형을 추가한다 (`2684e8b`)
- Segmented 항목이 테두리를 공유한다 (`8a355d3`)
- Dialog와 Drawer를 부드럽게 여닫는다 (`6e902c0`)
- TextArea의 크기를 고를 수 있게 한다 (`ccf4d6b`)
- 켜 둔 버튼을 선택 색으로 표시한다 (`59d1ce1`)
- DataGrid 열을 날짜 기간으로 거른다 (`7da13f6`)
- 넘친 Tabs의 양 끝에 이동 버튼을 표시한다 (`f27d34d`)
- 전체 아이콘 이름 목록을 공개한다 (`ca18940`)

### 수정

- 앱이 취소한 reset에서 입력값을 유지한다 (`a780064`)
- DataGrid 조회 중에 현재 페이지를 유지한다 (`b78393b`)
- 가상 스크롤 표에서 행을 지워도 위치를 유지한다 (`ddc4021`)
- DataGrid 페이지를 넘기면 첫 행부터 보인다 (`4dd31cf`)
- DataGrid가 빈 문자열과 NaN을 마지막에 정렬한다 (`f88e464`)
- 저장하지 않은 셀 값을 이동 중에 잃지 않는다 (`9533706`)
- 금액을 고친 뒤 천 단위 쉼표를 다시 맞춘다 (`d5a5ba6`)
- 필드 오류가 나타나도 누른 버튼을 처리한다 (`06f4609`)
- 기간의 두 날짜를 입력한 뒤 오류를 확인한다 (`4f3f136`)
- Tab으로 날짜 필드를 벗어나면 달력을 닫는다 (`b94145a`)
- Select의 빈 값 안내를 옅은 색으로 구분한다 (`240e1fc`)
- 좁은 영역에서 Segmented를 줄바꿈한다 (`f8c5f16`)
- 한글 조합 중 검색 결과를 유지한다 (`8e9234f`)
- 진행률을 모르는 Progress를 0%와 구분한다 (`d28e564`)
- 좁은 폭에서 목록·칩·버튼 묶음을 읽기 쉽게 한다 (`6f1c060`)
- ButtonGroup 안의 툴팁·메뉴 버튼을 같은 모양으로 묶는다 (`0e77838`)
- Stepper의 완료한 단계를 보조 기술에 알린다 (`aebbdd9`)
- 긴 메뉴와 Popover를 화면 안에서 스크롤한다 (`06c13e6`)
- 닫기를 거부한 Dialog를 폼 제출 뒤에도 유지한다 (`fbce7d3`)
- 제거된 Dialog도 연 버튼으로 포커스를 돌린다 (`1d5fb29`)
- 마우스로 창을 닫은 뒤 툴팁이 남지 않는다 (`d184203`)
- 모달이 열려 있어도 알림을 보여 준다 (`6b6bcee`)
- 확정한 입력이 이전 값으로 잠깐 바뀌지 않게 한다 (`392ad00`)
- Accordion 행 전체를 눌러 여닫는다 (`a0a1c17`)
- 좁은 영역의 Stepper를 세로로 배치한다 (`fe0cb5e`)
- normalize.css 없이도 크기를 유지한다 (`a050570`)
- 빈 DataGrid 안내를 가운데에 한 번 표시한다 (`68fd689`)
- 닫히는 Dialog가 옆으로 밀리지 않게 한다 (`0bf1181`)
- Tabs 전체 탭 버튼을 가로선 아이콘으로 바꾼다 (`dd7c124`)

### 문서

- DataGrid 공개 타입에 한국어 설명을 추가한다 (`628ab20`)
- 숫자·날짜 필드의 속성 설명을 채운다 (`0c1edfb`)
- Select와 선택 입력 속성의 설명을 보강한다 (`a78a833`)
- 표시와 탐색 컴포넌트의 속성 설명을 채운다 (`4e9ce68`)
- 창·메뉴·알림 속성의 설명을 채운다 (`f30a0ec`)
- Segmented 등 남은 속성의 설명을 채운다 (`3e05707`)
- DataGrid에 전체 데이터가 필요함을 알린다 (`1449c43`)
- 문서 목록과 변경 이력 링크를 바로잡는다 (`4d24107`)

### 기타

- 보조 버튼의 외곽선을 입력창 테두리와 맞춘다 (`9ca6da2`)
- Splitter에 세로 경계선과 여섯 점 손잡이를 표시한다 (`812b58f`)
- 차트 기본 색을 더 밝고 잘 구분되게 바꾼다 (`086b945`)
- Splitter 손잡이를 길고 좁게 다듬고 점 색을 낮춘다 (`6fa846d`)
- 필드의 공통 속성과 포커스 이벤트를 정한다 (`dc14ebe`)
- Tree 항목의 글자 시작 위치를 맞춘다 (`25f72d4`)
- 표의 가로 스크롤 음영을 어두운색으로 표시한다 (`b0b9cb7`)
- Secondary soft를 기본형과 같게 맞춘다 (`5760ee5`)
- Select 팝업에 그림자를 적용한다 (`3ad622b`)
- DataGrid 행을 표 끝까지 잇는다 (`bcb134f`)
- 선택한 행 내보내기를 문구로 구분한다 (`6f82ab9`)

## 0.22.0 — 2026-12-23

게시일 2026-12-23 (KST) · 원본 main [`c784fcd`](https://github.com/idenflu/idenflu-ui/commit/c784fcd64fe8cf759eb1c1eaeb11bfc5d3e8c28c) · 게시 커밋 [`f0b7bb3`](https://github.com/idenflu/idenflu-ui/commit/f0b7bb390010252d90bcbde782fb119a5c09c140) · [실행 기록](https://github.com/idenflu/idenflu-ui/actions/runs/51266346356)

### 호환성 변경

- Select와 SearchSelect에서 기존 체크박스를 유지하려면 checkbox={true}를 지정한다. (`8186e92`)

### 추가

- Segmented에 선택 표시 이동과 전환 시간 옵션을 추가한다 (`74dc78d`)
- Heading, Text, Caption을 추가한다 (`99c664a`)
- Spinner 모션을 개선하고 표시 지연과 링 두께를 지원한다 (`96e4457`)
- Spinner 4종에 형상별 컴포넌트와 속성을 제공한다 (`78b2773`)

### 수정

- 화면 조정의 모서리 값을 외곽과 내부 버튼에 반영한다 (`613928b`)

### 기타

- 손잡이 폭을 줄이고 조작할 때만 강조한다 (`2aa76e7`)
- CodeBlock 배경을 밝히고 함수 이름을 강조한다 (`0a5cafd`)
- 패널 크기 조절 손잡이를 막대형으로 바꾼다 (`fcbe796`)

## 0.21.0 — 2026-12-22

게시일 2026-12-22 (KST) · 원본 main [`4bea73a`](https://github.com/idenflu/idenflu-ui/commit/4bea73a7f0da1eedd8a78e784554329f922fba07) · 게시 커밋 [`f3b410e`](https://github.com/idenflu/idenflu-ui/commit/f3b410e72c5deb4d82d759b47a6ab101b0d08c5f) · [실행 기록](https://github.com/idenflu/idenflu-ui/actions/runs/51003078892)

### 호환성 변경

- Tabs에서 선택한 탭을 닫고 이웃 탭으로 이동하려면 호출부에서 items와 value를 함께 갱신한다. 탭을 제거할 때는 onValueChange를 호출하지 않는다. (`4bea73a`)

### 추가

- Grid 컨테이너에 현재 적용한 분기점을 표시한다 (`7d38fec`)

### 수정

- 선택한 탭이 실제로 닫힐 때만 선택을 옮긴다 (`be9b0a4`)

## 0.20.0 — 2026-12-22

게시일 2026-12-22 (KST) · 원본 main [`cee380a`](https://github.com/idenflu/idenflu-ui/commit/cee380a7aa2c223a06536808fea541a98a094755) · 게시 커밋 [`33a3a53`](https://github.com/idenflu/idenflu-ui/commit/33a3a531aba62ec1b66e00d649646ec7eb267a86) · [실행 기록](https://github.com/idenflu/idenflu-ui/actions/runs/50852079410)

### 호환성 변경

- 동작 없는 Chip은 span으로 바뀐다. 버튼을 유지하려면 type="button"을 지정한다. 단일 요소를 담은 텍스트 Badge에서는 대상을 감싸는 방식으로 해석되는 dot={false}를 생략한다. (`b296581`)
- 기존 Grid에 container를 추가하고 기본 1열은 columns={1}로 지정한다. GridItem colSpan은 Grid size로, base는 xs로 옮긴다. 기본은 12열이며 화면 대신 컨테이너 너비를 따른다. #118의 containerColumns는 columns로 통합한다. 전환 예시는 docs/migrations/grid.md에 있다. (`cee380a`)

### 추가

- 선택과 강조에 쓸 Fill 아이콘 22종을 추가한다 (`29a7755`)
- 파일명을 표시하고 코드와 머리글을 간결하게 다듬는다 (`737bf51`)
- CommandPalette로 항목을 검색하고 실행한다 (`62d5c5f`)
- Splitter로 좌우 패널 너비를 조절한다 (`19986e8`)
- 날짜와 일시 기간 입력의 줄 배치를 선택한다 (`05900a7`)
- Grid 너비에 따라 열 수를 조절한다 (`4ed6dd2`)

### 수정

- 서버 검색에서 비활성 선택값의 제출을 막는다 (`bbfc267`)
- 강제 색상에서 아이콘과 선택 표시를 유지한다 (`6aec253`)
- 가로 스크롤 음영을 표 끝까지 채운다 (`f4a03c2`)
- 태그형 MultiSelect의 크기를 입력칸에 맞춘다 (`a0de065`)
- 기간을 연달아 입력할 때 시작일을 유지한다 (`ba29668`)
- 날짜와 시간 선택기에서 기간 배경을 이어 표시한다 (`c5cc3ac`)
- Splitter 손잡이를 강조하고 예제의 구분선을 잇는다 (`41785c6`)
- DataGrid 검색 결과가 줄어도 표를 유지한다 (`241c86f`)

### 기타

- 상단 라벨과 입력칸의 간격을 4px로 줄인다 (`6fb934d`)
- Table 외곽선을 잇고 열 헤더에 배경을 적용한다 (`017722b`)

## 0.19.0 — 2026-12-21

게시일 2026-12-21 (KST) · 원본 main [`7ac3bf1`](https://github.com/idenflu/idenflu-ui/commit/7ac3bf161de92d6d4f7cbc6c342903e841d76f51) · 게시 커밋 [`a6d346f`](https://github.com/idenflu/idenflu-ui/commit/a6d346f6572b1e129f94d0dd059339d0baa87b1a) · [실행 기록](https://github.com/idenflu/idenflu-ui/actions/runs/50736776252)

### 추가

- 새 선택과 탐색 동작의 다국어 문구를 제공한다 (`d21f1d1`)
- 파일 추가와 기본 열 복원을 지원한다 (`5137094`)
- 선택 지우기와 검색 결과 일괄 선택을 지원한다 (`4360725`)
- 달력에서 연도와 월을 바로 선택하게 한다 (`eb3f174`)
- 페이지와 가로 탭의 바로 이동을 지원한다 (`78ec6f5`)
- 날짜와 첨부를 제한하고 서버 검색과 필터, 계층 선택을 지원한다 (`e546b51`)

## 0.18.0 — 2026-12-20

게시일 2026-12-20 (KST) · 원본 main [`9d9a21e`](https://github.com/idenflu/idenflu-ui/commit/9d9a21ec15df5553585766c5d4194a60aa2af14f) · 게시 커밋 [`7bdf222`](https://github.com/idenflu/idenflu-ui/commit/7bdf22298067c01c86d17cc0b000eb2190761a79) · [실행 기록](https://github.com/idenflu/idenflu-ui/actions/runs/50631437103)

### 호환성 변경

- NovaSpinner를 import하는 코드는 Spinner로 바꾸거나 로고 애니메이션을 앱에 직접 둔다. Spinner variant="nova"는 ring·dual· dots·bars 중 하나로 바꾸고, .idsNovaSpinner-* 클래스와 --nova-spinner-* 변수를 쓰는 앱 CSS를 지운다. (`5b9d090`)
- Slides의 initialIndex를 defaultIndex로 바꾼다. 현재 위치를 앱 상태로 관리하려면 index와 onIndexChange를 함께 전달한다. (`2bad568`)
- DataState 루트에서 data-state 클래스가 빠진다. 앱 CSS나 테스트의 .data-state 선택자를 .idsDataState-root로 바꾸고, [data-data-*] 선택자에 기대던 스타일은 앱에서 직접 정의한다. (`e8ab12c`)
- Tree 루트 역할이 group에서 tree로, 항목이 button·link 에서 treeitem으로 바뀐다. 그룹은 details·summary 대신 .idsTree-branch·.idsTree-summary[aria-expanded]로, 링크 없는 잎 노드는 button 대신 div[role="treeitem"]로 렌더링한다. 앱 CSS의 .idsTree-branch[open]은 .idsTree-summary[aria-expanded="true"]로, :disabled·:enabled는 [aria-disabled="true"] 기준으로 바꾸고, 테스트는 getByRole('tree')·getByRole('treeitem')으로 찾는다. 트리 안의 항목 이동은 Tab 대신 방향키로 한다. (`5b3dbb9`)
- 공개 styles.css와 icon.css에 .demo-tree summary의 화살표 마스크가 없다. 이전 .demo-tree 마크업을 쓰는 앱은 Tree 컴포넌트로 바꾸거나 해당 아이콘 규칙을 앱 CSS에 직접 정의한다. (`d538137`)
- base.css, tokens.css, fields.css, theme.css, reset.css import를 지우고 styles.css만 불러옵니다. 필요하면 normalize.css를 그 앞에 두고, reset.css의 문서 기본값이나 tokens.css에만 있던 변수는 앱 CSS에 직접 정의합니다. (`37863b3`)
- 지운 색 토큰을 새 이름으로 바꿉니다. --disabled는 --surface-disabled, --divider는 --border-subtle, --selected-surface는 --surface-selected, --canvas-inverse와 --inverse-canvas는 --surface-inverse, --text-inverse는 --text-on-color, --surface-subtle은 --surface로 바꾸고, --border-inverse·--secondary-light가 필요하면 앱 CSS에 정의합니다. (`b077c00`)
- <html> 외의 요소에 data-theme="dark"가 있으면 이제 그 영역이 다크로 표시되므로 의도하지 않은 속성은 지웁니다. 앱의 다크 재정의를 일부 영역에도 적용하려면 :root[data-theme="dark"] 대신 [data-theme="dark"]에 지정합니다. (`8771896`)
- 필드의 className은 이제 라벨·입력·문구를 감싼 바깥 요소에 붙습니다. TextField·TextArea·FileUpload·Checkbox·Radio·Switch의 입력에 주던 className은 classNames.input으로, containerClassName과 classNames.root는 className으로 옮기세요. Select·SearchSelect· MultiSelect의 className은 선택 영역 래퍼(.idsSelect-root) 대신 바깥 요소(.idsSelect-field)에 붙으므로 래퍼를 꾸미던 CSS는 `.앱클래스 .idsSelect-root`로 바꾸세요. (`d7e6b40`)
- --badge-height 등 Badge 크기 변수와 --chip-min-height를 지정했다면 지우고 size나 --badge-base-font-size· --badge-base-line-height로 조정합니다. 상위 영역에 둔 --badge-*· --chip-*·--dialog-size가 이제 그 안의 컴포넌트에 적용되므로 의도하지 않은 지정은 지웁니다. (`b92bfbb`)
- TextField·TextArea·Select·SearchSelect·MultiSelect에 error=""를 넘기면 더는 오류 상태가 되지 않습니다. 문구 없이 오류 상태만 표시하려면 aria-invalid를 지정하세요. error 타입이 ReactNode로 넓어졌으므로 필드 props에서 error를 string으로 받아 쓰던 코드는 타입을 확인하세요. (`18a0de9`)
- font-family: Pretendard나 Wanted Sans Variable을 지정했다면 "Pretendard Variable"로 바꾸거나 --font-family-body를 따릅니다. assets/fonts의 Pretendard-*.woff2와 wanted-sans 파일을 참조했다면 PretendardVariable.woff2를 쓰거나 앱에 직접 둡니다. (`767e7fd`)
- Grid의 gap·rowGap·columnGap 숫자는 이제 토큰 번호가 아닌 px입니다. 기본 루트 글꼴 16px(--space-unit 0.25rem)에서 토큰 n은 n×4px이므로 gap={6}은 gap={24}, rowGap={{ sm:4, lg:6 }}은 rowGap={{ sm:16, lg:24 }}로 바꾸세요. --space-unit이나 여백 배율을 계속 따르려면 gap="var(--space-06)"처럼 두 자리 토큰 이름 문자열로 바꾸세요. GridSpacing 타입은 GridGap으로 바꾸세요. (`1295e2b`)
- Progress와 CircleProgress의 variant를 color로 바꾸세요. 값(primary·success·warning·danger)은 같습니다. (`d9c23b0`)
- Avatar variant는 shape로, Badge·Chip rounded는 shape="pill"로, Skeleton variant="rectangular|circular|rounded"는 shape="square|circle|rounded"로 바꾸세요. Card radius={8}은 shape="rounded"로, 다른 반경은 style={{ borderRadius }}로 옮기세요. .idsBadge-rounded·.idsChip-rounded 선택자는 -pill로, .idsSkeleton-rectangular·-circular는 -square·-circle로 바꾸세요. (`38f9b2a`)
- Chip에 넘기던 variant="default"를 지우세요. .idsChip-default 선택자는 .idsChip-root로 바꾸세요. (`0dc5233`)
- Tooltip position은 placement로, IconButton tooltipPosition은 tooltipPlacement로 바꾸세요. Popover· DropdownMenu의 align="start|center|end"는 placement= "bottom-start|bottom|bottom-end"로 바꾸세요. PopupAlign 타입은 Placement나 PopoverProps["placement"]로, [data-align]· [data-position] 선택자는 [data-placement]로 바꾸세요. (`c97af2d`)
- Table과 DropdownMenu의 density를 size로 바꾸세요. 값(sm·md·lg)과 기본값(md)은 같습니다. DataGrid의 density는 그대로 씁니다. (`f0ad171`)
- Chip의 onRemove·removeLabel을 onClose·closeLabel로, Tabs의 onTabClose를 onClose로, Toast의 onDismiss·dismissLabel을 onClose·closeLabel로, toast 옵션의 dismissible을 closable로 바꾸세요. 인자와 동작은 같습니다. (`9e758c9`)
- 입력 테두리를 `--control-border`·`--control-border-hover`로 바꾸던 앱은 같은 값을 `--field-border`·`--field-border-hover`로 옮깁니다. (`3770699`)
- 기본 진행률이 브랜드색을 따라야 하면 color="primary"를 지정하세요. 기존 Primary 배지의 기본형을 안내색으로 유지하려면 color="info"를 지정하세요. (`e6e3653`)
- Card에서 shape와 .idsCard-rounded 사용을 제거한다. 기존 둥근 모서리를 유지하려면 style={{ borderRadius: 8 }}을 지정한다. (`9d9a21e`)

### 추가

- Segmented 선택 항목을 트랙 안쪽 칩으로 표시한다 (`5300544`)
- 내장 문구를 LocaleProvider로 바꿀 수 있게 한다 (`0deffe8`)
- DataGrid와 DataState 문구도 LocaleProvider를 따른다 (`2260078`)
- z-index·모션·그림자 단계를 토큰으로 제공한다 (`2229887`)
- DropdownMenu를 키보드로 열면 항목에 포커스한다 (`8eec48c`)
- DialogTitle을 Dialog 이름으로 자동 연결한다 (`600acc9`)
- Slider에 label과 hideLabel을 추가한다 (`5544848`)
- 시간·일시 선택기 문구도 LocaleProvider를 따른다 (`a2ae652`)
- 브랜드 색을 바꾸는 --color-brand-* 별칭을 추가한다 (`7da238f`)
- 공개 컴포넌트가 실제 요소로 ref를 전달한다 (`a3140ad`)
- Slider 클래스 규칙을 다른 필드와 맞춘다 (`58053be`)
- 남은 표시 컴포넌트도 ref를 전달한다 (`7e407e8`)
- 오버레이 열림 상태를 open·defaultOpen으로 맞춘다 (`14d5c5a`)
- 색상·간격·글자 기본값을 tokens.json으로 제공한다 (`6036da5`)
- CheckboxGroup과 RadioGroup을 추가한다 (`b5a7809`)
- 토큰 JSON에 크기와 레이어와 모션 값을 추가한다 (`6dfb28d`)
- 표에서 가로로 더 볼 열이 있는 방향을 표시한다 (`4cc1456`)

### 수정

- Dialog·Drawer를 열 때 배경이 깜빡이지 않게 한다 (`d8358c1`)
- Accordion이 사용자의 onToggle을 호출하게 한다 (`296aa6e`)
- 글자 크기와 행간이 기준 변수를 따르게 한다 (`273802c`)
- Popover에 이름과 팝업 역할을 주고 포커스가 나가면 닫는다 (`8bfaa16`)
- Badge 크기 변수를 배지에만 선언한다 (`ddf57cf`)
- 가변 글꼴에 굵기 범위와 대체 글꼴을 지정한다 (`4e9f5cd`)
- Tooltip의 Escape를 공용 Escape 계층으로 처리한다 (`98fc8d7`)
- 강제 색상 모드에서도 포커스 링을 표시한다 (`11abdac`)
- DataGrid 고정 열이 좁은 표에서 다른 열을 가리지 않는다 (`05918e5`)
- 카테고리 Tree의 범주명을 그룹 이름으로만 노출한다 (`4b8f133`)
- 닫힌 날짜·시간 선택이 없는 팝업을 참조하지 않는다 (`54076ff`)
- Select 옵션의 체크박스 표시를 조작 요소에서 제외한다 (`8b31adb`)
- Dialog 제목이 테마의 글자색을 따른다 (`dcb0226`)
- 강제 색상 모드에서 버튼 가장자리를 표시한다 (`869d963`)
- 완료·주의 상태색이 초록과 주황으로 구분된다 (`813a4c6`)
- 다크 테마의 보조 표면이 카드와 구분된다 (`96c304d`)
- 다크 테마의 기본 Alert 배경이 덜 짙다 (`55ce750`)
- DataGrid 도구 모음의 보조 도구를 중립색으로 표시한다 (`76c3979`)
- 강제 색상 모드에서 눌린 토글 버튼을 강조한다 (`19d0d9a`)
- 버튼과 편집 중인 입력의 대비와 포커스를 유지한다 (`ff025a5`)
- 기간 입력을 필드 폭과 글자 크기에 맞춰 배치한다 (`9c0c7ae`)
- 읽기 전용 입력에서 변경 아이콘을 숨기고 값 위치를 유지한다 (`0f562eb`)
- 선택 그룹에서 누락되거나 중복된 값을 구분한다 (`e6b5f2b`)
- DataGrid 초기화 후 검색 입력으로 포커스를 돌린다 (`4c4ef7f`)

### 문서

- 패키지에서 문서 사이트와 변경 이력으로 연결한다 (`73ecb8b`)
- 다크 테마와 color-scheme 지정 방법을 안내한다 (`4273c4a`)
- 컴포넌트 속성 설명을 사이트 API 표로 모은다 (`687dd4b`)
- 설치·테마 안내를 문서 사이트로 모은다 (`5ddecef`)
- 업무 화면 설계에 공통 디자인 원칙을 적용한다 (`8aa4ec8`)
- Button과 TextField 속성 도움말을 한국어로 제공한다 (`8482fe5`)
- 제품명 표기를 Idenflu UI로 통일한다 (`6a3e0ff`)

### 기타

- jsdom을 31로 올려 취약한 의존성을 없앤다 (`508aa5d`)
- 패키지가 지원하는 Node.js 버전을 명시한다 (`9e48f4f`)
- 날짜·시간 선택기 팝업 배치를 공통 훅으로 옮긴다 (`22c85d6`)
- 날짜 선택기 달력을 공통 컴포넌트로 합친다 (`4f6dbf0`)
- 시간 선택 목록을 공통 컴포넌트로 합친다 (`69a832f`)
- 선택기 값과 폼 초기화에 공통 훅을 쓴다 (`88207e5`)
- 일시 선택기의 해석·검사·문구를 모듈로 나눈다 (`257ae20`)
- 스타일 검사가 대체값 있는 변수도 확인한다 (`62b0161`)
- 팝업과 필드의 중복 상태 처리를 공용 hook으로 옮긴다 (`5b455a3`)
- classes() 대신 cva로 클래스를 조합한다 (`af415ac`)
- 바깥 누름 처리를 한 hook으로 합친다 (`a57138c`)

## 0.17.1 — 2026-12-18

게시일 2026-12-18 (KST) · 원본 main [`b73c724`](https://github.com/idenflu/idenflu-ui/commit/b73c724fee293e6ae5c4d6ad454d254bd149b65a) · 게시 커밋 [`127b375`](https://github.com/idenflu/idenflu-ui/commit/127b37557b2fb609d79c7023c803ee4b7bdba075) · [실행 기록](https://github.com/idenflu/idenflu-ui/actions/runs/50263078903)

### 추가

- 앱에서 연결해 쓰는 ds-use 스킬을 패키지에 포함한다 (`d61e259`)

### 문서

- @idenflu/mono-react에서 전환하는 방법을 안내한다 (`a6f4f10`)
- 변경 이력에 쓰이는 커밋 작성 기준을 정한다 (`c3eac6c`)
- 문서 사이트에 설치 안내와 프레임워크 구현을 표시한다 (`b73c724`)

### 기타

- 스킬을 단일 시스템과 개발 서버 설정에 맞춘다 (`81e12a2`)
- 레이아웃 변동과 로컬 서버에서도 검사를 안정시킨다 (`dfdb76e`)

## 0.17.0 — 2026-12-18

게시일 2026-12-18 (KST) · 원본 main [`46ae4ce`](https://github.com/idenflu/idenflu-ui/commit/46ae4cef0f133311445d566a4260bc8fdb6ef5b9) · 게시 커밋 [`ac30f78`](https://github.com/idenflu/idenflu-ui/commit/ac30f787a680b1f750e7f7340215f0694284f862) · [실행 기록](https://github.com/idenflu/idenflu-ui/actions/runs/50257401852)

### 호환성 변경

- import 경로를 @idenflu/mono-react에서 @idenflu/idf-ui-react로 바꿔야 한다. 문서 사이트에 저장된 테마와 화면 설정은 새 저장 키로 바뀌어 초기화된다. (`05e2586`)

### 추가

- 그리드의 선택 범위와 파일 보존 옵션을 제공한다 (`14eb814`)
- 선택한 행의 배경을 표시하고 끌 수 있게 한다 (`426fb28`)
- 알림 대기열과 날짜 및 알림 지역화를 지원한다 (`e38d0d4`)

### 수정

- 단독 사용 시 불필요한 코드를 번들에서 제외한다 (`16fe7da`)
- 테마별 선택 표시와 입력 테두리 대비를 높인다 (`6a03e17`)
- 모달과 로딩 버튼의 키보드 포커스를 유지한다 (`123c5ff`)
- 탭 복원과 문서 검색 및 목차 이동을 개선한다 (`158bfee`)
- 개발 서버가 문서 소스 진입점을 쓰게 한다 (`66bf835`)
- 게시 전 패키지로도 Pages를 배포한다 (`ed0fe4b`)
- 새 저장소에서 0.16.1 다음 버전을 게시한다 (`46ae4ce`)

### 문서

- 설치와 개발 및 패키지 배포 절차를 정리한다 (`5ad5435`)
- 이전 저장소의 0.16.1까지 누적 이력을 옮긴다 (`018fae7`)

### 기타

- 패키지 폴더를 packages/react로 옮긴다 (`a1b738f`)
- 디자인 시스템 ID 선택을 제거한다 (`82d394c`)
- 문서 사이트를 단일 시스템 구조로 평탄화한다 (`b11a763`)
- Cursor 규칙 폴더를 제거한다 (`577d821`)
- Storybook 설정과 의존성을 제거한다 (`e4418a4`)
- 문서 스튜디오를 문서 사이트로 바꾼다 (`d2edfee`)
- Pages와 아티팩트 액션을 Node 24 버전으로 올린다 (`cf76eb8`)

## 0.16.1 — 2026-12-18

게시일 2026-12-18 (KST) · 원본 main [`5805713`](https://github.com/idenflu/idenflu-design-system-studio/commit/5805713f737394dd259881d8b42775cd84e4e506) · 게시 커밋 [`8e9911b`](https://github.com/idenflu/idenflu-design-system-studio/commit/8e9911b11fb2b861e7644b6467d21fa75b9f85ad) · [실행 기록](https://github.com/idenflu/idenflu-design-system-studio/actions/runs/50204422628)

### 호환성 변경

- 컨트롤 CSS 변수 교체 (#44, docs/migrations/css-variables.md) (`05e0548`)

### 추가

- Studio 문서에 스크롤 위치를 표시하는 우측 고정 목차를 추가했습니다. 1280px 미만에서는 제목 아래에서 목차를 펼칠 수 있습니다.
- `CodeBlock`에서 27개 언어와 형식의 구문을 강조합니다. `highlight`는 `"default"`, `"subtle"`, `"vivid"`, `false`를 지원합니다. 패키지 기본값은 `"default"`이며 Mono 문서에서는 화면 조정에서 기본 스타일인 Subtle을 변경할 수 있습니다.
- `TextField`, `TextArea`, `NumberField`, `Select`에 `variant="fill"`을 추가했습니다. 배경을 채우고 마우스를 올리면 테두리를 표시합니다. 속성을 생략하거나 `"default"`로 지정하면 기존 스타일을 유지합니다.
- `SearchSelect`, `MultiSelect`, `DatePicker`, `DateRangePicker`, `TimePicker`, `DateTimePicker`, `DateTimeRangePicker`에서도 `variant="fill"`을 사용할 수 있습니다. 입력 영역과 열기 버튼만 채우며 범위 입력은 구분 기호까지 한 배경으로 표시합니다. 팝업 목록, 달력, 시간 패널은 기존 스타일을 유지합니다.
- 설비·물류 아이콘 32종을 추가했습니다. 모터·센서·밸브 같은 설비 부품, 로봇팔·AGV·AMR 같은 자동화 설비, 벨트·롤러·체인·곡선·분기 컨베이어, 지게차·팔레트·적재 랙 같은 물류 장비, 입고·출고·피킹·분류·포장·반품 작업과 비상 정지·예방 정비·고장·진동·압력을 표현합니다. `Icon`의 `name`과 `@idenflu/mono-react/icons`의 개별 컴포넌트로 사용하며 기존 아이콘 이름과 경로는 유지합니다.
- Studio 아이콘 카탈로그에서 ‘설비’와 ‘물류’를 나눠 보고, 한 아이콘을 관련된 여러 분류에서 찾을 수 있습니다. ‘지게차’, ‘컨베이어’, ‘입고’, ‘바코드’ 같은 한글 키워드로도 검색합니다.
- Studio Data grid 문서의 넓은 예제에 **넓게 보기**를 추가했습니다. 목차는 그대로 두고 예제만 화면 너비로 펼쳐 여러 열을 함께 비교합니다. 닫으면 검색어·정렬·선택과 가로 스크롤 위치를 유지한 채 원래 위치의 버튼으로 포커스가 돌아오며 Esc로도 닫을 수 있습니다. 사이드바가 없는 900px 이하에서는 예제가 이미 본문 너비를 채우므로 버튼을 표시하지 않습니다.
- 여러 디자인 시스템에서 쓸 공통 스킬 5개를 추가한다 (`cf787ae`)
- 버전 유형 선택으로 React 패키지 게시를 자동화한다 (`40a0413`)

### 수정

- `Button`과 `IconButton`에 마우스를 올리거나 누르면 `color`에 맞는 배경색을 표시합니다. `outline`보다 `ghost`의 배경을 더 옅게 표시합니다.
- Studio의 Buttons 문서에서 외형과 색상 9가지 조합을 비교할 수 있도록 정리하고, 로딩과 아이콘 버튼 등 복사 예제의 오류를 수정했습니다.
- 아이콘이나 버튼이 있는 `TextField`에 유효성 오류가 있을 때 포커스 테두리가 겹치지 않도록 수정했습니다.
- 다크 테마의 `--focus`를 Blue 300(`#7FABEE`)으로 바꿔 입력 필드, 체크박스, 탭 등의 키보드 포커스가 어두운 배경에 묻히지 않도록 했습니다. 라이트 테마는 기존 Blue 500을 유지합니다.
- 포커스 링과 채움색이 같은 `Button`, 선택된 `Chip`, 달력의 선택일은 링 안쪽에 `--canvas` 색의 선을 표시해 포커스를 구분합니다. 강제 색상 모드의 표시는 바뀌지 않습니다.
- Studio Popover 문서의 ‘표시 설정’ 버튼에서 설정 아이콘이 버튼 글자색을 따르도록 수정했습니다. 복사 예제는 설정 아이콘과 `Icon` 가져오기를 포함하고 상태를 함수 안에서 관리하는 실행 가능한 컴포넌트로 바꿨습니다.
- 다크 테마의 `--text-danger`를 Red 300(`#E69389`)으로 바꿔 입력 오류와 DropdownMenu의 삭제처럼 위험한 동작의 문구를 캔버스와 팝업 배경에서 4.5:1 이상으로 표시합니다. 위험 버튼과 배지의 채움색은 그대로입니다.
- 읽기 전용 필드의 값은 비활성 글자색 대신 새 `--text-readonly`(라이트 `#5D5D5D`, 다크 `#ABABAB`)로 표시해 기본형과 채움형 모두에서 읽기 쉽게 했습니다. 비활성 필드와는 계속 구분됩니다.
- 읽기 전용 `MultiSelect`에서 +N개로 줄여 표시한 선택값도 마우스와 키보드로 모두 확인할 수 있습니다. 읽기 전용과 비활성 상태에서는 값을 추가하거나 삭제할 수 없습니다.
- 다크 테마에서 비활성 입력의 배경과 테두리(`--surface-disabled`, `--border-disabled`)를 `#353535`로 낮춰 활성 입력보다 두드러지지 않게 했습니다. 라이트 테마는 바뀌지 않습니다.
- `DataState`의 검색창과 목록 불러오기·다시 시도 버튼을 `TextField`와 `Button`으로 표시해 `styles.css`만 불러온 앱에서도 다른 컴포넌트와 같은 글꼴, 높이, 테두리를 사용합니다.
- `Spinner`에 `variant="nova"`와 `color="neutral"` 또는 `"inverse"`를 함께 지정하면 같은 색의 `NovaSpinner`로 표시합니다. 크기, 속도와 레이블은 유지합니다.
- 닫을 수 있는 `Tabs`에서 탭 목록의 하위 역할 접근성 경고를 해소했습니다. 닫기 버튼의 이름과 Delete 키로 닫는 동작은 그대로입니다.
- 터치 화면에서 `NumberField`의 증감 버튼, `Chip`의 삭제 버튼, `Tabs`의 닫기 버튼을 누를 수 있는 영역을 넓혀 인접한 조작부가 잘못 눌리지 않게 했습니다. 아이콘 크기와 데스크톱 배치는 유지합니다.
- Studio에서 문서를 연 뒤 처음 Tab을 누르면 **본문 바로가기**가 로고를 완전히 가리는 불투명한 배경과 선명한 포커스 링으로 표시됩니다. 두 테마 모두 글자 대비가 4.5:1 이상이며 Enter를 누르면 본문으로 이동합니다.
- Studio Time picker 문서의 목차에서 **스타일**이 **React 사용 예시**로 이동하던 문제를 고쳤습니다. 이미 공유한 React 사용 예시 주소는 그대로 동작하며, 자동 번호가 기존 주소와 겹치면 다른 섹션의 번호를 바꾸지 않고 건너뜁니다.
- Studio의 목차와 공유 주소로 이동한 제목이 고정 헤더에 가리지 않도록 실제 헤더 높이를 반영합니다. 화면 조정에서 글자·행간·여백을 키운 좁은 화면과 태블릿에서도 제목 전체가 보이고, 넓은 화면의 오른쪽 목차와 현재 섹션 강조도 같은 기준을 사용합니다.
- Studio의 API 표와 예제 표 위에 보이던 화면 읽기용 표 설명을 시각적으로 숨겼습니다. 표의 접근 가능한 이름으로는 계속 제공합니다.
- React 컴포넌트 참조의 기본 색상 표를 `styles.css` 기준으로 바꿔 다크 캔버스를 `#1D1D1D`로 안내합니다. 비활성·읽기 전용·위험 문구 색상을 함께 표시하며, 제거 예정인 `tokens.css`를 함께 불러온 앱의 값은 별도 호환 표에 정리했습니다. Studio 사용 안내의 문서 수는 등록된 56개 문서와 분류별 수로 갱신했습니다.
- Linux 설치용 잠금 파일을 복구한다 (`e8606f6`)
- 팝업 여백과 대화상자 헤더 정렬을 바로잡는다 (`e854d3b`)
- 문서 여백과 모바일 배치 및 복사 예제를 고친다 (`99b73b5`)
- 상태 색상 대비와 화면 조정 적용을 바로잡는다 (`13bc0ca`)
- 패키지 스타일 격리와 접근성을 복구한다 (`964833a`)
- 문서 탐색과 화면 설정 오류를 고친다 (`6e1edb6`)
- 칩 예제 넘침과 배경 클릭 검사를 고친다 (`aa6d7d4`)
- 좁은 화면에서 선택 예제가 열 너비에 맞게 표시되도록 한다 (`68a356a`)
- 방문한 문서 링크의 색상을 테마에 맞춘다 (`9f017f7`)
- 목록과 표에서 선택 상태와 호버를 구분한다 (`af71762`)
- 날짜와 시간의 선택 표시 및 메뉴 포커스를 유지한다 (`5e2c53d`)
- 필터와 업무 화면의 선택 상태를 명확히 표시한다 (`5805713`)

### 문서

- 컴포넌트 메뉴를 오름차순으로 정렬한다 (`1b51692`)

### 기타

- 문서 예제와 브라우저 회귀 검사를 맞춘다 (`5bf4686`)
- main 품질 검사를 줄이고 배포 파일 검증을 통합한다 (`00cf07a`)

## 0.16.0 — 2026-12-16

[게시 소스 `421ccb7`](https://github.com/idenflu/idenflu-design-system-studio/commit/421ccb7) · [게시 워크플로](https://github.com/idenflu/idenflu-design-system-studio/actions/runs/49693897496)

### 추가

- `TreeNode.href`로 잎 노드를 링크로 렌더링하고 새 탭 열기를 지원합니다.
- Studio 문서를 경로별로 구성하고, 사이드바에 Tree를 적용하며 동작 중심의 API 표를 추가합니다.
- `Skeleton`에 `variant`, `width`, `height`, `animation`을 추가해 모양, 크기, 로딩 애니메이션을 지정할 수 있습니다.
- `DropdownMenu`에 메뉴 항목의 세로 간격을 조절하는 `density`를 추가합니다. `sm`, `md`, `lg`를 지원하며 기본값은 `md`입니다.
- `Icon`에 숫자 `size`를 추가합니다. 기본 크기는 16px입니다.
- `Grid`와 `GridItem`에서 `padding`, `width`, `backgroundColor` 등 Box와 같은 스타일 속성을 사용할 수 있습니다.
- `Chip`에 `closable`, `removeLabel`, `onRemove`를 추가해 X 버튼에 삭제 동작을 연결할 수 있습니다.
- `Badge`에 `rounded`와 `dot`을 추가하고, `BadgeAnchor`로 아이콘이나 텍스트 위에 숫자와 점을 겹쳐 표시할 수 있습니다.
- `Badge`의 `max`로 숫자 상한을 지정하면 그 값을 넘는 개수를 `max+`로 표시합니다.
- `AlertTitle`과 `AlertDescription`으로 인라인 알림을 구성하고 `action`으로 버튼이나 링크를 전달할 수 있습니다.
- `Alert`는 `severity`별 기본 아이콘을 표시합니다. `icon`으로 아이콘을 교체하거나 `icon={null}`로 숨길 수 있습니다.
- 선형, 원형, 분할형 Progress는 값이 바뀔 때 채움 상태를 전환합니다. 모션 감소 설정에서는 값이 즉시 반영됩니다.

### 수정

- `Button`의 기본 너비를 콘텐츠에 맞추고, `fullWidth`를 지정하면 부모 너비를 채웁니다.
- `Badge`는 크기를 생략하면 주변 크기를 상속합니다.
- `TextField`와 `NumberField`의 도움말과 오류를 입력의 접근성 설명에 연결합니다.
- 배포 빌드에 갤러리 스타일과 폰트·파비콘을 포함합니다.
- Tooltip을 네 방향 모두 트리거 중앙에 정렬하고, 화면 가장자리에서 배치 방향과 위치를 보정합니다.
- `Dialog`의 기본 너비를 콘텐츠에 맞춥니다. 기존 기본 너비인 640px을 지정하려면 `size="md"`를 사용합니다.
- `Dialog`와 `Drawer`가 열린 동안 스크롤바 너비를 문서 패딩으로 보정합니다. 배경 배치를 유지하면서 `Drawer`를 화면 가장자리에 맞춥니다.
- `Drawer`가 열릴 때 지정한 화면 가장자리에서 안쪽으로 짧게 이동하며 나타납니다. 동작 줄이기 설정에서는 즉시 표시합니다.
- 태그형 `MultiSelect`는 태그의 X 버튼으로 선택값을 제거합니다. 라벨을 눌러도 태그를 제거하거나 목록을 열지 않으며, 읽기 전용 태그와 축약 개수는 Badge로 표시합니다.

### 호환성

- DataGrid의 루트 `.data-grid`는 `.idsDataGrid-root`로, 내부 `.data-grid-*` 선택자는 `.idsDataGrid-*`(camelCase 슬롯명)로 변경합니다. 예: `.idsDataGrid-toolbar`, `.idsDataGrid-tools`, `.idsDataGrid-search`, `.idsDataGrid-viewport`, `.idsDataGrid-scroll`, `.idsDataGrid-table`, `.idsDataGrid-filterRow`, `.idsDataGrid-editor`, `.idsDataGrid-footer`. 밀도는 `.idsDataGrid-default`·`.idsDataGrid-compact`를 사용하며, 기존 상태 data 속성과 `--data-grid-header-height`는 유지합니다.

- Segmented의 루트 선택자를 `.segmented-control`에서 `.idsSegmented-root`로 변경하고 선택 버튼에는 `.idsSegmented-item`을 사용합니다. 공통 컨트롤 크기를 적용하며 크기별 클래스는 `.idsSegmented-sm`, `.idsSegmented-md`, `.idsSegmented-lg`입니다.

- TextArea의 입력 선택자 `.text-area`를 `.idsTextArea-input`으로 변경합니다. 루트는 `.idsTextArea-root`이며, 라벨·입력·도움말·오류·정렬에는 공통 필드의 `.idsField-*` 클래스를 사용합니다.

- IconButton의 루트와 아이콘 콘텐츠 선택자를 각각 `.icon-button-control`에서 `.idsIconButton-root`, `.icon-button-content`에서 `.idsIconButton-content`로 변경합니다. 색상·외형·로딩 상태는 Button의 클래스를 공유합니다. 일반 버튼에 사용하던 `.icon-button` 스타일은 제거합니다. 아이콘 전용 버튼은 `IconButton`을 사용합니다.

- Tabs의 루트, 목록, 탭 버튼, 닫을 수 있는 탭의 래퍼, 닫기 버튼, 패널 선택자를 각각 `.idsTabs-root`, `.idsTabs-list`, `.idsTabs-tab`, `.idsTabs-item`, `.idsTabs-close`, `.idsTabs-panel`로 변경합니다. 방향은 `.idsTabs-horizontal`과 `.idsTabs-vertical`로 선택합니다.

- Tree 루트의 `.demo-tree`는 `.idsTree-root`로, `.tree-item`, `.tree-children`, `.tree-category`, `.tree-category-label`은 각각 `.idsTree-item`, `.idsTree-children`, `.idsTree-categoryGroup`, `.idsTree-categoryLabel`로 바뀝니다. 선택 항목은 `.idsTree-item[aria-current="true"]`로 선택합니다. 펼침 영역과 토글에는 `.idsTree-branch`와 `.idsTree-summary`를 사용합니다.
- 날짜·시간·일시 피커의 루트는 각각 `.idsDatePicker-root`, `.idsTimePicker-root`, `.idsDateTimePicker-root`로 선택합니다. 입력과 열기 버튼은 `.idsField-input`과 `.idsField-action`, 범위 필드는 `.idsDatePicker-rangeGroup`을 사용합니다. 팝업은 각 루트 접두사의 `-popup`, 날짜 버튼은 `.idsDatePicker-day`, 시간 옵션은 `.idsTimePicker-option`으로 선택합니다. 날짜 버튼의 확정 범위와 미리보기는 `[data-in-range]`, `[data-preview-range]`, `[data-preview-end]`를 사용합니다.
- Card의 `.demo-card`, `.card-label`, `.card-title`, `.card-description`, `.card-footer`는 각각 `.idsCard-root`, `.idsCard-label`, `.idsCard-title`, `.idsCard-description`, `.idsCard-footer`로 변경합니다. 기본 모서리는 `0px`이며, 모서리를 둥글게 하려면 `radius`를 지정합니다.
- `FileUpload`의 `.upload-area`, `.upload-button`, `.upload-input`, `.upload-result`는 각각 `.idsFileUpload-dropzone`, `.idsFileUpload-trigger`, `.idsFileUpload-input`, `.idsFileUpload-result`로 변경합니다. 드래그 중인 입력 영역은 `.idsFileUpload-dropzone[data-dragging]`으로, 오류 문구는 `.idsFileUpload-error`로 선택합니다. `label`은 필드 라벨에 표시되며, 파일 선택 버튼의 문구는 `triggerLabel`로 지정합니다.
- `Skeleton`의 루트 선택자는 `.skeleton`에서 `.idsSkeleton-root`로 바뀝니다. 아바타·제목·본문의 모양과 크기는 `variant`, `width`, `height`로 지정합니다.
- `NovaSpinner`의 루트는 `.idsNovaSpinner-root`, 외형은 `.idsNovaSpinner-orbit`과 `.idsNovaSpinner-mark`, 색상은 `.idsNovaSpinner-brand`, `.idsNovaSpinner-neutral`, `.idsNovaSpinner-inverse`로 선택합니다. SVG 슬롯은 `.idsNovaSpinner-icon`, `.idsNovaSpinner-track`, `.idsNovaSpinner-arc`, `.idsNovaSpinner-facet`이며, 로고의 각 면은 `.idsNovaSpinner-facetLeft`, `.idsNovaSpinner-facetDiagonal`, `.idsNovaSpinner-facetRight`로 선택합니다.
- `DrawerHeader`, `DrawerBody`, `DrawerFooter`는 각각 `DrawerTitle`, `DrawerContent`, `DrawerActions`로 바뀝니다. 설명이나 닫기 버튼을 함께 배치할 때는 `DrawerTitle`을 `<header>`로 묶습니다. 루트와 슬롯 선택자는 `.idsDrawer-root`, `.idsDrawer-title`, `.idsDrawer-content`, `.idsDrawer-actions`입니다.
- `DrawerContent`가 남은 높이를 채우며 본문의 스크롤을 담당합니다. 본문 스크롤을 감지하려면 `onScroll`을 `DrawerContent`에 전달합니다.
- Popover의 루트 `.popover-wrap`과 패널 `.popover-content` 선택자를 각각 `.idsPopover-root`와 `.idsPopover-content`로 변경합니다. 기존 `.popover-choice` 스타일과 패널 직계 자식 `.button`의 여백 규칙을 제거합니다.
- DropdownMenu의 루트, 팝업, 항목, 위험 항목, 아이콘, 구분선 선택자를 각각 `.idsDropdownMenu-root`, `.idsDropdownMenu-popup`, `.idsDropdownMenu-item`, `.idsDropdownMenu-danger`, `.idsDropdownMenu-icon`, `.idsDropdownMenu-divider`로 변경합니다.
- Tooltip의 루트, 열림 상태, 본문 선택자를 각각 `.idsTooltip-root`, `.idsTooltip-open`, `.idsTooltip-content`로 변경합니다.
- Pagination의 루트 `.pagination`과 버튼 `.page-button` 선택자를 각각 `.idsPagination-root`와 `.idsPagination-button`으로 변경합니다.
- Stepper의 루트, 단계, 번호·완료 아이콘, 라벨은 각각 `.idsStepper-root`, `.idsStepper-item`, `.idsStepper-counter`, `.idsStepper-label`로 선택합니다. 기존 `.is-current`와 `.is-complete`는 각각 `.idsStepper-item[aria-current="step"]`과 `.idsStepper-item[data-complete]`로 변경합니다. 완료 단계는 번호 대신 체크 아이콘을 표시합니다.
- `Icon`의 루트 선택자를 `.idsIcon-root`로 통일합니다. 기존 `--icon-size`로 지정하던 크기는 `size`로 전달합니다.
- Grid 선택자 `.mono-grid`와 `.mono-grid-item`을 각각 `.idsGrid-root`와 `.idsGridItem-root`로 변경합니다. Grid와 GridItem의 CSS 사용자 정의 속성 접두사는 `--mono-grid-`에서 `--grid-`로 변경합니다.
- CodeBlock의 루트·헤더·언어명·복사 버튼·본문 선택자를 각각 `.idsCodeBlock-root`, `.idsCodeBlock-header`, `.idsCodeBlock-language`, `.idsCodeBlock-copy`, `.idsCodeBlock-body`로 변경합니다. `wrap`을 켜면 루트에 `.idsCodeBlock-wrap`이 추가됩니다.
- Divider에 표시할 라벨은 자식에서 `label` 속성으로 옮깁니다. `<Divider label="추가 정보" />`로 사용합니다.
- Divider 루트와 라벨은 `.idsDivider-root`와 `.idsDivider-label`로 선택합니다. 기존 `.divider--*`는 `.idsDivider-horizontal`, `.idsDivider-vertical`, `.idsDivider-solid`, `.idsDivider-dashed`, `.idsDivider-start`, `.idsDivider-center`, `.idsDivider-end`, `.idsDivider-labeled`로 바뀝니다.
- 목록 루트 선택자 `.simple-list`와 `.selectable-list`는 `.idsList-root`와 `.idsSelectableList-root`로 바뀝니다. `ListItem`과 `SelectableListItem`은 각각 `.idsList-item`과 `.idsSelectableList-item`으로 선택합니다.
- `SelectableListItem`의 현재 항목은 `aria-current="true"`로 표시합니다. 현재 항목은 마우스나 터치의 입력 대상에서 제외되며, `aria-pressed`는 토글 버튼 상태를 표시합니다.
- Select 계열의 CSS 선택자를 갱신합니다. 루트·기본 트리거·팝업·옵션은 각각 `.idsSelect-root`, `.idsSelect-trigger`, `.idsSelect-popup`, `.idsSelect-option`을 사용합니다. 검색 입력과 태그 컨트롤은 `.idsSelect-searchInput`, `.idsSelect-inlineControl`이고, 태그 영역과 축약 버튼은 `.idsSelect-tags`, `.idsSelect-more`입니다. 도움말과 오류에는 `.idsField-helper`, `.idsField-error`를 사용합니다.
- 네이티브 `<select>`에 제공하던 `.select-input` 스타일을 제거합니다.
- `DialogHeader`, `DialogBody`, `DialogFooter`를 제거합니다. 각각 `DialogTitle`, `DialogContent`, `DialogActions`를 사용합니다. 대응하는 CSS 선택자는 `.idsDialog-title`, `.idsDialog-content`, `.idsDialog-actions`입니다. `Dialog` 루트와 구분선형은 `.idsDialog-root`와 `.idsDialog-divided`로 선택합니다.
- `DialogTitle`은 기본적으로 `h2`를 렌더링하며, `as`로 `h1`부터 `h6`까지 지정합니다. 제목과 설명 또는 닫기 버튼을 함께 배치할 때는 `<header>`로 묶습니다.
- `DialogActions`를 `<div>`로 렌더링합니다. `DialogContent`가 있는 창에서는 본문만 스크롤되며, 스크롤 이벤트는 `DialogContent`의 `onScroll`에서 받습니다.
- `Chip`을 버튼으로 통일하고 `interactive`, `density`, `variant="ghost"`를 제거합니다. 표시용 칩은 `Badge`로 옮기고, 동작 칩의 SM·MD·LG 기본 높이는 각각 20·24·28px을 사용합니다. 기존 `.chip` 선택자는 `.idsChip-root`로 변경합니다.
- `Badge`의 기존 색상 `variant`는 `color`로, `appearance="solid"`는 `variant="fill"`로 변경합니다. 기존 `.badge` 선택자는 `.idsBadge-root`로 변경하고, 배지의 이벤트 핸들러와 포커스 속성은 버튼이나 링크로 옮깁니다.
- Table은 `density="sm"`, `"md"`, `"lg"`를 사용하며 기본값은 `md`입니다. 기존 `compact`는 `sm`, `default`는 `md`로 옮깁니다. 셀 위아래 패딩에는 각각 `--space-01`, `--space-02`, `--space-03`을 사용하며, 밀도별 클래스는 `.idsTable-sm`, `.idsTable-md`, `.idsTable-lg`입니다.
- Table의 `.data-table`은 `.idsTable-root`로 바뀝니다. 섹션·행·셀은 `.idsTable-header`, `.idsTable-body`, `.idsTable-footer`, `.idsTable-row`, `.idsTable-cell`, `.idsTable-headerCell`로 선택합니다. 스크롤 영역과 바깥 래퍼는 `.idsTable-scroll`과 `.idsTable-viewport`로 바뀝니다. 셀 간격과 구분선에 사용하던 `--table-*` 변수는 제거합니다. 셀 내용의 정렬과 보조 텍스트 스타일은 사용처에서 지정합니다. [Table 사용 문서](docs/reference/react-components.md#table)
- `Alert variant="success"` 또는 `Alert color="success"`로 지정하던 상태값은 `Alert severity="success"`로 옮깁니다. `AlertColor`는 `AlertSeverity`로 바뀝니다. 기본 외형의 왼쪽 보더를 제거하고 `variant="outline"`으로 전체 테두리를 표시할 수 있습니다. 기존 `.inline-alert` 선택자는 `.idsAlert-root`로 변경합니다. 기존 제목과 본문에 알림 스타일을 적용하려면 `AlertTitle`과 `AlertDescription`을 사용합니다.
- Progress 셀렉터를 갱신합니다. `.progress-bar`는 `.idsProgress-root`로, 두께·색상 셀렉터는 `.idsProgress-thin`, `.idsProgress-thick`, `.idsProgress-success`, `.idsProgress-warning`, `.idsProgress-danger`로 바뀝니다. 원형은 `.idsCircleProgress-root`, `.idsCircleProgress-success`, `.idsCircleProgress-ring`, `.idsCircleProgress-track`, `.idsCircleProgress-value`, `.idsCircleProgress-label`을 사용합니다. 분할형은 `.idsSegmentedProgress-root`와 `.idsSegmentedProgress-segment`를 사용하고, 완료 구간은 `.idsSegmentedProgress-segment[data-complete]`로 선택합니다.
- Toast의 기존 상태 `variant`는 `severity`로, `appearance="solid"`는 `variant="fill"`로 옮깁니다. 기존 `.toast` 루트는 `.idsToast-root`로, 배경형 `.idsToast-solid`는 `.idsToast-fill`로 바뀝니다. 상태는 `.idsToast-info`, `.idsToast-success`, `.idsToast-warning`, `.idsToast-danger`로 선택합니다. 메시지·아이콘·동작·닫기 버튼은 각각 `.idsToast-message`, `.idsToast-icon`, `.idsToast-action`, `.idsToast-dismiss`를 사용합니다.

## 0.15.0 — 2026-12-01

[게시 소스 `45fdb48`](https://github.com/idenflu/idenflu-design-system-studio/commit/45fdb48ec8f67e190547b11558c9852228a3c43a) · [게시 워크플로](https://github.com/idenflu/idenflu-design-system-studio/actions/runs/46600311143)

### 추가

- 아이콘 26종 추가: 목록 `list-expand`·`list-fold`·`dot`, 설비·물류 `factory`·`truck`·`package`·`warehouse`·`gauge`·`thermometer`·`zap`·`activity`, 데이터 흐름 `trending-up`·`trending-down`·`cloud-upload`·`cloud-download`·`server`·`layers`·`power`, 기기 `phone`·`smartphone`·`monitor`·`mic`·`video`·`at-sign`·`qr-code`·`barcode`
- 아이콘 목록에 설비·물류 분류와 신규 아이콘의 크기별 미리보기 추가

### 수정

- `line-height` 아이콘의 가운데 줄을 제거해 메뉴 모양과 구분
- `Select`·`SearchSelect`·`MultiSelect`의 옵션 목록이 좁은 트리거에서도 옵션 라벨과 선택 체크가 들어가도록 넓어집니다. 넓어진 목록은 화면 안에 머물고, 폭이 부족하면 어절 단위로 줄바꿈합니다.

## 0.14.0 — 2026-11-25

[게시 소스 `8ce5e51`](https://github.com/idenflu/idenflu-design-system-studio/commit/8ce5e511761e26862dc4d0957a7c260eb7c55d61) · [게시 워크플로](https://github.com/idenflu/idenflu-design-system-studio/actions/runs/45611285128)

### 추가

- DataGrid 열에 `searchAccessor`를 써서 원본 값과 함께 표시용 문자열을 검색할 수 있습니다.

### 수정

- DataGrid 열 너비를 조절하는 동안 앞쪽 열 너비를 유지합니다. 뒤쪽의 가변 열은 남은 공간을 나누며, 너비를 초기화하면 함께 고정한 열도 원래 설정으로 돌아옵니다.

## 0.13.0 — 2026-11-20

[게시 소스 `f33b1e7`](https://github.com/idenflu/idenflu-design-system-studio/commit/f33b1e74c4c90092f3e3f79b13c6710cf95cd210) · [게시 워크플로](https://github.com/idenflu/idenflu-design-system-studio/actions/runs/44671790146)

### 추가

- `ButtonGroup`으로 관련 동작 버튼을 공통 테두리와 구분선으로 묶습니다. 버튼의 `color`가 텍스트와 아이콘에 함께 적용되며, 그룹의 `size`로 내부 버튼 크기를 조정합니다.

### 수정

- `Table`과 `DataGrid`의 세로 스크롤바를 헤더와 푸터 사이의 본문에 맞춰 배치합니다.
- `TextField`의 비밀번호 표시 토글을 입력값이 비어 있거나 사용자 지정 동작이 있는 경우에도 표시합니다.

## 0.12.1 — 2026-11-20

[게시 소스 `dc511d5`](https://github.com/idenflu/idenflu-design-system-studio/commit/dc511d5353237a3c984f878e2016d80ae3a1731c) · [게시 워크플로](https://github.com/idenflu/idenflu-design-system-studio/actions/runs/44652602164)

### 수정

- 기본 `List` 항목의 마지막 `span`에도 다른 텍스트와 동일한 글자색을 적용합니다.

## 0.12.0 — 2026-11-19

[게시 소스 `9f11538`](https://github.com/idenflu/idenflu-design-system-studio/commit/9f11538a9e737f908755a42349ee9bb1a3818db9) · [게시 워크플로](https://github.com/idenflu/idenflu-design-system-studio/actions/runs/44503738202)

### 추가

- `List`, `SelectableList`, `Table`, `DataGrid`에 공통 높이 옵션을 제공합니다. `maxHeight`를 넘는 행은 본문에서 스크롤하며, `fillHeight`는 높이가 정해진 세로 flex 부모의 남은 공간을 채웁니다.
- `CodeBlock`에서 현재 표시된 코드를 복사할 수 있습니다.
- `Box`에 방향별 여백 속성 `pt`, `pb`, `pr`, `pl`, `mt`, `mb`, `ml`, `mr`을 추가했습니다.

### 수정

- `DropdownMenu`를 클릭이나 Enter·Space로 열면 트리거에 포커스를 유지합니다. 위아래 방향키로 활성 항목을 탐색할 수 있으며 비활성 항목의 표시를 개선했습니다.

### 호환성

- `Chip`의 기본값이 표시용 라벨로 바뀝니다. 기존 선택·삭제 버튼에는 `interactive={true}`를 추가해야 합니다.

## 0.11.0 — 2026-11-19

[게시 소스 `0866b84`](https://github.com/idenflu/idenflu-design-system-studio/commit/0866b8425b361f340b3cac162eae6e31469dd6e1) · [게시 워크플로](https://github.com/idenflu/idenflu-design-system-studio/actions/runs/44479559589)

### 추가

- `CodeBlock`으로 JSON과 XML을 표시할 수 있습니다. `format="pretty"`로 코드를 정리하고 `indentSize`, `wrap`, `maxHeight`로 표시 방식을 조절할 수 있습니다.

### 변경

- `Chip`의 배경 스타일과 의미 색상을 독립적으로 지정할 수 있습니다. `variant`는 `default`, `fill`, `ghost`를 지원하고 `color`는 `neutral`, `primary`, `secondary`, `success`, `warning`, `danger`를 지원합니다.

### 호환성

- `Chip`에서 색상값을 지정하던 `variant`를 `color`로 옮깁니다. 예를 들어 `<Chip variant="primary">상태</Chip>`는 `<Chip color="primary">상태</Chip>`로 변경합니다. `variant="ghost"`는 계속 사용할 수 있습니다.

## 0.10.0 — 2026-11-19

[게시 소스 `db3a9c8`](https://github.com/idenflu/idenflu-design-system-studio/commit/db3a9c8bacdab32371f4ee6c37615496547d5317) · [게시 워크플로](https://github.com/idenflu/idenflu-design-system-studio/actions/runs/44432337947)

### 추가

- `DropdownMenuDivider`로 메뉴 항목을 구분할 수 있습니다. 방향키 탐색은 구분선을 건너뜁니다.
- `DropdownMenuItem`에 `color="danger"`를 지정하면 삭제 같은 작업의 텍스트와 아이콘을 위험 색상으로 표시합니다.

### 수정

- `DialogBody`와 `DrawerBody`의 기본 Tab 정지점을 제거했습니다. 구분선형의 긴 본문은 키보드로 스크롤할 수 있으며 헤더와 하단 영역은 고정됩니다.

### 호환성

- 구분선형 `Dialog`와 `Drawer`의 스크롤은 루트에서 처리합니다. 본문의 `onScroll`을 사용하던 호출부는 `Dialog` 또는 `Drawer`로 옮겨야 합니다.

## 0.9.0 — 2026-11-18

[게시 소스 `7d06eff`](https://github.com/idenflu/idenflu-design-system-studio/commit/7d06eff6863afa992ae92a66f7e692b0a738a515) · [게시 워크플로](https://github.com/idenflu/idenflu-design-system-studio/actions/runs/44276480184)

### 추가

- 레이아웃용 `Box`와 `BoxProps`를 공개합니다. `as`로 HTML 요소를 선택하고 `display`, `gap`, `padding` 등의 스타일을 prop으로 지정할 수 있습니다.
- `Dialog`의 `size`에 `sm`(360px), `md`(640px, 기본값), `lg`(800px) 또는 픽셀 단위 숫자를 지정할 수 있습니다.
- `Chip`에 배경이 투명한 `ghost` 변형을 추가했습니다.
- `TextField`, `TextArea`, `NumberField`, `Select` 계열과 날짜·시간·일시 선택기에서 `required`인 필드의 표시 라벨에 별표를 추가했습니다.

### 변경

- `IconButton`에 `tooltipEnterDelay`와 `tooltipLeaveDelay`를 추가했습니다. 포인터로 툴팁을 표시하거나 숨기는 데 걸리는 시간을 밀리초 단위로 지정할 수 있습니다.

### 수정

- `DropdownMenu`, `Popover`, `Tooltip`과 날짜·시간 선택 팝업이 스크롤 영역이나 모달 안에서 상위 요소에 가려지거나 잘리던 문제를 수정했습니다.
- 포인터를 툴팁 위로 옮겨도 Escape로 닫을 수 있습니다. 숨겨진 툴팁이 좁은 화면에서 가로 스크롤을 만들던 문제도 수정했습니다.

### 호환성

- `IconButton` 툴팁은 `tooltip`을 지정할 때 표시됩니다. 기존 `label` 문구를 툴팁에도 표시하려면 `<IconButton label="설정" tooltip="설정">…</IconButton>`처럼 두 prop에 같은 문구를 전달합니다. `label`은 계속 접근성 이름으로 쓰입니다.

## 0.8.0 — 2026-11-18

[게시 소스 `14ce01f`](https://github.com/idenflu/idenflu-design-system-studio/commit/14ce01f1d3c1d331d28b68ae94cc20def649f1cc) · [게시 워크플로](https://github.com/idenflu/idenflu-design-system-studio/actions/runs/44256279306)

### 추가

- `Table`에 기본 가로 스크롤 영역과 접근성 이름을 지정하는 `scrollLabel`을 추가했습니다.
- `fillHeight`를 지정하면 세로 flex 레이아웃의 남은 높이를 표가 채웁니다. 헤더와 푸터를 고정하고 넘치는 본문을 세로로 스크롤할 수 있습니다. Studio에 행 추가 예제를 제공합니다.

### 변경

- `TableFooter` 셀의 전용 글자색과 굵기를 제거했습니다. 푸터 셀은 기본 텍스트 스타일을 사용합니다.

### 호환성

- 단독으로 사용하는 `Table`은 `table`을 스크롤 영역으로 감쌉니다. 기존 `TableContainer`는 기본 가로 스크롤을 계속 담당하며, `fillHeight` 사용 시에는 `Table`을 세로 flex 컨테이너의 직접 자식으로 배치합니다. [Table 사용 문서](docs/reference/react-components.md#table)를 참고하세요.

## 0.7.0 — 2026-11-18

[게시 소스 `1c20665`](https://github.com/idenflu/idenflu-design-system-studio/commit/1c20665d3ee506ffc9d34ba63708695afebbc340) · [게시 워크플로](https://github.com/idenflu/idenflu-design-system-studio/actions/runs/44245517372)

### 추가

- `TableHeader`·`TableBody`·`TableFooter`와 `TableRow`·`TableHeaderCell`·`TableCell`을 공개합니다. 각 컴포넌트는 네이티브 표 요소의 의미와 속성을 유지하고 `className`과 `ref`를 지원합니다.

### 변경

- Table 스타일을 클래스 선택자로 전환하고 DataGrid와 Studio 예제를 새 컴포넌트로 옮겼습니다.

### 호환성

- Table 스타일을 적용하는 기존 HTML 표의 섹션·행·셀을 새 컴포넌트로 교체하거나 해당 클래스를 지정해야 합니다. [Table 사용 및 이전 방법](docs/reference/react-components.md#table)을 참고하세요.

## 0.6.2 — 2026-11-17

[게시 소스 `033bccf`](https://github.com/idenflu/idenflu-design-system-studio/commit/033bccf7354b1433c0126c94668df90acddefb86) · [게시 워크플로](https://github.com/idenflu/idenflu-design-system-studio/actions/runs/44001391173)

### 수정

- `bell-dot`과 `bell-check`의 상태 표시를 종 우상단으로 이동하고 외곽과의 간격을 조정

## 0.6.1 — 2026-11-17

[게시 워크플로](https://github.com/idenflu/idenflu-design-system-studio/actions/runs/43998758744)

### 추가

- 알림 상태를 구분하는 `bell-dot`, `bell-check` 아이콘 추가
- 행 간격·설비 아이콘 `rows-compact`, `rows-comfortable`, `conveyor`, `wrench` 4종과 크기별 미리보기 추가

### 수정

- 아이콘 목록 카드의 최소 너비·높이와 내부 여백을 줄여 한 화면의 표시 수 개선
- DataGrid 행 간격 아이콘을 공통 자산으로 전환하고 표시 열·컨베이어 메뉴·점검 필터 초기화 아이콘을 용도에 맞게 정리
- 아이콘 참조와 조사 기록의 현재 제공 수·스타일·별칭 정책 갱신
- 클릭 후 포커스가 남은 Tooltip을 다시 호버하면 열리지 않던 문제 수정
- 모바일 DataGrid에서 내장 선택 작업 버튼의 공간을 미리 확보해 선택·해제 시 툴바 높이 변화 방지
- 브라우저 검사의 버튼 색상·로딩 API, 크기·스피너 속도·시간 헤더 기본값, 문서 이동 순서와 중복 아이콘 선택자를 현재 기준에 맞게 갱신

## 0.6.0 — 게시 예정

### 추가

- `Button`에 색상과 로딩 상태를 추가하고, 로딩 중 버튼을 비활성화하며 진행 상태를 표시
- `Select`·`SearchSelect`·`MultiSelect`에 읽기 전용 상태 추가
- `TimePicker`·`DateTimePicker`와 일시 범위 선택기에 초 선택과 초 단위 설정을 추가하고 시간 선택 패널 개선
- `Tooltip`의 표시·숨김 지연과 `Spinner`의 밀리초 단위 속도 설정 추가
- `Card`의 하위 구성 요소와 모서리 크기 설정 추가

### 변경과 수정

- 아이콘 원본을 SVG 스프라이트로 통합하고 `Icon` 이름과 CSS 마스크를 최종 아이콘 목록에 맞춤
- 공통 컨트롤 크기, 필드 레이블·읽기 전용 필드, Chip·Slider·TabPanel의 스타일 조정
- DataGrid 높이 레이아웃과 행 경계선 수정
- Spinner 기본 속도와 회전 애니메이션 조정

### 호환성

- `Button`의 기존 색상 `variant`는 `color`로 옮기고, `variant`는 `default`·`outline`·`ghost`를 사용합니다. 기존 `appearance`는 제거되었습니다.
- `NativeSelect`와 공개 `PageHeader`를 제거했습니다. 선택 UI와 페이지 제목 영역은 프로젝트에서 직접 구성하며 Page header 패턴 문서를 참고할 수 있습니다.
- `Tree`의 `rootStyle`을 `variant`로 변경하고 DOM의 `data-root-style`을 `data-variant`로 변경했습니다.
- `DropdownMenu`와 `Popover`의 `trigger`에 버튼 요소를 직접 전달합니다. `DropdownMenu`의 `items`는 `DropdownMenuItem` 자식으로 교체하고, 아이콘 전용 트리거의 접근성 이름과 툴팁은 버튼에서 지정합니다.
- `Icon`의 이름이 스프라이트 기준으로 변경되었으며 기존 개별 SVG 에셋이 제거되었습니다. 기존 이름과 에셋 경로를 사용하는 코드를 확인해야 합니다.

## 0.5.2 — 2026-11-12

[게시 소스 `c58faf5`](https://github.com/idenflu/idenflu-design-system-studio/commit/c58faf5994a77b72dbd4746024e4b464525fb478) · [게시 워크플로 #10](https://github.com/idenflu/idenflu-design-system-studio/actions/runs/43061203691)

### 수정

- 기본형 `Dialog`에서 `DialogHeader`·`DialogBody`·`DialogFooter`를 사용할 때 본문 여백과 하단 버튼 간격·우측 정렬이 누락되던 문제 수정. 패키지 CSS만 불러오는 라이트·다크·모바일 환경 검증 추가
- 기본형 `Drawer`의 영역 간격·버튼 정렬과 `NumberField` 도움말·오류의 문서 CSS 의존 수정. 버튼·입력의 폰트를 외부 앱의 글꼴이 덮어쓰던 문제를 수정하고 `PageHeader`·`DataGrid`의 기본 스타일과 `DataState`의 레이아웃을 패키지 CSS에 적용
- `TextArea`·`NativeSelect`의 오류, 검색·태그 선택과 날짜 입력의 비활성 상태, 달력의 비활성 일자 스타일 보완. 점·막대형 `Spinner`의 크기 옵션 반영 및 Popover 내부 컨트롤에 불필요한 버튼 여백이 적용되던 문제 수정

## 0.5.1 — 게시 예정

### 추가

- `Dialog`에 배경 스크롤·조작을 유지하는 `modal={false}` 옵션 추가. 화면 조정 패널이 공개 Dialog를 사용하고 내부 팝업의 Escape 순서를 유지하도록 전환
- 설비 관리에 월·주 점검 캘린더와 날짜별 일정 목록, 점검 등록·수정·완료 결과 기록 추가. 설비·상태 필터와 시간 충돌 검증, 컨베이어 상세의 최근·다음 점검일 연동 지원
- 사이드바 샘플에 `설비 관리 > 컨베이어` 카드형 목록과 상세 Drawer, 기본 정보·하위 유닛·검토의 3단계 등록 흐름 추가. 검색·상태 필터·유닛 추가와 삭제·입력 검증·등록 후 목록 반영 지원
- 제목·설명·보조 제목·작업 슬롯을 제공하는 공개 `PageHeader` 컴포넌트와 사용 문서 추가. 워크스페이스 샘플의 공통 제목을 이관하고 반응형 배치·제목 단계·네이티브 속성·ref 지원
- 사이드바 샘플의 업무 탭을 URL 해시와 연결. `#/projects/PRJ-001`, `#/roles`, `#/settings/notifications` 같은 주소로 바로 열고, 새 화면은 히스토리에 추가·탭 전환은 현재 항목을 갱신하며, 열린 탭 목록은 `sessionStorage`에 보관해 새로고침 후 복원. 없는 화면·프로젝트는 요청한 주소를 유지한 채 `찾을 수 없음` 탭에서 안내하고 전체 프로젝트·대시보드로 이동할 수 있음
- 문서에서 없는 해시 주소는 Overview로 바꾸지 않고 `문서를 찾을 수 없습니다` 문서를 표시하며, `?layout=` 값이 잘못되면 사용할 수 있는 샘플 목록을 안내
- `Select`·`SearchSelect`·`MultiSelect`에 `helperText`·`error`와 실제 조작 요소를 가리키는 표준 `ref` 추가. 외부 설명·도움말·오류 ID를 함께 연결하고 부모의 오류 메시지를 우선 표시
- Select 컴포넌트 화면에 외부 검증·첫 오류 포커스·폼 제출·초기화 예제와 API 안내 추가
- 코어 색상 토큰에서 참조 문서의 기본값 표를 생성하는 `docs:tokens`와 문서 불일치를 검출하는 `check:tokens` 추가. 기본 정적 검사에도 연결
- `NumberField`·날짜·시간·일시 선택기에 실제 입력을 가리키는 표준 `ref`와 외부 `aria-describedby`·`aria-invalid` 연결 추가. 날짜·일시 범위의 종료 입력은 `endInputRef`로 지정
- 공개 패키지 선언에서 API 자료를 생성하는 `docs:api`와 실제 문서 표의 속성·타입·필수 여부를 확인하는 `check:api` 추가
- Chromium·Firefox·WebKit의 핵심 입력·팝업 시나리오 검사와 React 18.3.1·19.2.0의 공개 ESM·CJS 서버 렌더링·hydration 검사 추가
- 대표 컴포넌트의 라이트·다크 시각 회귀와 검토한 macOS 기준 이미지 추가. Linux CI 시각 기준은 추후 별도 검토
- Layout 패턴 문서에 PageHeader·FilterBar·MasterDetail 등 현재 업무 샘플의 재사용 후보·우선순위·추출 범위를 정리. PageHeader 외 후보 추출은 별도 검토

### 변경

- 문서 빌드·API 검사·예제 추출 도구와 문서·업무 예제 테스트, 독립 React 예제를 Studio로 이관. 패키지 검사는 문서 없이 실행하고 스튜디오는 공개 배포물로 동작하도록 분리
- 패키지 소스 경로를 `packages/idenflu-mono-react/`로 정리해 디자인 시스템과 프레임워크를 구분. 공개 `@idenflu/mono-react` 이름과 import 유지. 이전 `packages/react` 디렉터리와 구 미리보기 출력, 불필요한 패키지 `studio/` 리다이렉트 폴더를 제거하고 문서 소스를 `systems/idenflu-mono/studio/`로 일원화
- React 구현과 CSS를 컴포넌트별 폴더로 정리하고 공통 토큰·폰트·기본 스타일을 패키지 소스로 통합. 공개 import·클래스·토큰과 선택적 초기화 방식 유지. SVG·폰트·라이선스 원본을 패키지 assets로 이관하고 스튜디오는 같은 원본 사용
- 패키지 CSS 입력 누락·독립 토큰·에셋 검사와 실제 tarball 설치 검증 추가. ESM·CJS·TypeScript·CSS 번들·React 18/19 SSR·hydration을 설치한 배포물로 검사
- 기본 테마 색상을 NOVA 로고 블루(`#1062D3`)에 맞춰 조정. 중립색을 같은 청회색 계열로 통일하고 Success·Warning·Danger 채도를 보정하며, 다크 Control Primary는 `#336ABB`로 설정
- 화면 조정의 기본값·내보내기, 갤러리 미리보기와 스튜디오 가이드의 색상 값을 새 기본 테마에 맞춤
- 선택 행 배경을 `--selected-surface`로 분리하고 Primary 배지에 `--badge-primary-background`·`--badge-primary-text`를 추가. 선택한 행 위에서도 `진행 중` 같은 Primary 배지가 구분됨
- 다크 테마의 보조 글자(`--text-secondary` `#A6A6A6`)와 흐린 글자(`--text-muted` `#949494`)를 한 단계 낮춰 본문과의 위계를 분리. 모든 배경에서 4.5:1 이상 유지
- 채움 버튼의 Control Primary 채도를 낮춤. 라이트 `#2466C8`(hover `#1F5AB3`, pressed `#1A4F9E`), 다크 `#3B6CAE`(hover `#4376B8`, pressed `#34619F`). 글자·링크용 `--primary`는 유지
- 프로필·환경 설정·역할 삭제 샘플의 선택 필드 도움말을 공통 API로 연결하고, 초대·설정 오류 시 해당 입력으로 포커스 이동
- 역할 관리의 권한 그룹 선택과 알림 수신 설정을 정리하고, 모바일 간격과 선택 항목의 접근성 연결을 개선
- 아이콘 목록의 미리보기를 24px로 확대해 모양을 구분하기 쉽게 조정
- 입력 전용 `--border-control`·`--border-control-hover` 토큰을 추가하고 입력 컴포넌트와 색상 안내에 적용
- 문서 목차를 `#/문서경로?section=제목ID` 주소로 연결해 새 탭·직접 열기·새로고침·뒤로/앞으로 이동에서 문서와 섹션을 유지. 긴 목차를 구획으로 정리하고 모바일은 기본 접힘으로 표시하며 DataGrid 중복 바로가기를 통합

### 수정

- API 문서 검사의 타입 수집 환경을 실행 위치와 무관하게 고정하고, 데이터그리드 목차 링크 검증을 공통 섹션 주소에 맞춤
- 스크롤하는 모달 안에서 `TimePicker`의 확인 버튼이 잘리지 않도록 날짜 선택기와 같은 최상위 팝업 배치 적용
- 실제 초기화 버튼 클릭 후 Select의 표시값과 네이티브 제출값이 달라져 재제출이 막히던 문제 수정. 제어·비제어 선택 상태를 유지하고 값 바인딩 샘플의 강제 재생성 제거
- 색상 참조 문서의 이전 기본값과 경계 설명을 코어에 맞추고, 일반·오류 상태의 포커스 색상 안내를 구분

### 호환성

- 색상 토큰 이름과 화면 조정 API는 유지하며 기본값만 바뀝니다. 저장된 화면 조정 색상은 그대로 적용됩니다.

## 0.5.0

[게시 소스 `0d69b82`](https://github.com/idenflu/idenflu-design-system-studio/commit/0d69b82b2bd545455de8ea8a22781bd0d2e47895)

### 추가

- `@idenflu/mono-react/icons`에서 117종의 개별 Outline 아이콘 React 컴포넌트 제공. 크기·색상·접근성 레이블과 SVG 속성 지원
- 아이콘 디자인 원칙과 도해, SVG 스프라이트를 원본으로 하는 컴포넌트 생성·검증 절차 추가
- 스튜디오의 아이콘 목록과 사용 예시를 0.4.1과 0.5.0 버전별로 구분
- 패키지 게시 전 변경 이력에 해당 버전과 내용이 있는지 확인하는 검사 추가

### 호환성

- 기존 `Icon`의 `name`과 개별 SVG 기반 CSS 마스크, Outline·Filled 아이콘은 유지합니다.
- 새 개별 컴포넌트는 Outline만 제공하며, 기존 `Icon`과 일부 이름·도형이 다릅니다. 예를 들어 기존 `person`은 새 컴포넌트에서 `UserIcon`으로 사용합니다.

## 0.4.1 — 2026-11-05

- 반응형 열 수·토큰 간격·정렬·행과 열 병합을 지원하는 `Grid`·`GridItem`과 폼·카드·대시보드 사용 예시 추가
- 반복되는 폼과 샘플 배치를 공통 Grid로 이관하고 화면 구간별 간격과 열 수를 통일
- Drawer의 네 방향 배치와 크기 옵션, 고정 헤더·하단과 본문 스크롤을 위한 구성 요소 추가
- Dialog·Drawer의 초기 포커스를 지정하는 `initialFocusRef` 지원
- Drawer의 설정 저장·취소, 위치·크기 선택, 긴 본문·달력·중첩 확인 예시와 사용 안내 보완

## 0.4.0 — 2026-11-04

- `Badge`의 반전 표시와 테마별 색상을 추가하고, 업무·데이터·상태·권한 아이콘과 공통 상태 표시를 보강
- 조회 결과가 있는 DataGrid 탭의 첫 진입·재진입에서 스크롤바와 열 너비가 깜박이며 조정되던 현상 수정
- DataGrid의 로딩·빈 데이터·오류·검색 결과 없음 안내 행에서 호버·포커스에 따른 배경 강조 제거
- DataGrid에 사용자 지정 footer 슬롯과 타입이 지정된 조회·선택·페이지 상태를 제공
- 페이지네이션 없는 합계·선택 건수·마지막 조회 일시 예시와 하단 숨김 지원 추가
- `scrollResetKey`로 밀도·열 너비를 유지하면서 그리드의 가로·세로 스크롤을 외부에서 초기화하도록 지원
- 워크스페이스의 기본 사이드 메뉴를 카테고리형으로 정리하고 프로젝트명·ID 조회, 검색 시 1~3초 로딩, 목록 초기화와 조회 일시 표시를 추가
- 프로젝트 생성·선택 수정·삭제를 목록 툴바에 모으고 헤더·검색 조건·링크 표시를 개선
- 역할 추가·이름과 설명 수정·삭제, 사용 중인 역할의 대체 지정과 멤버·초대·프로필 역할 동기화를 추가
- 역할 권한을 1열 행으로 정리하고 분류별 선택 건수, 변경 항목과 저장 전 변경 요약을 표시

## 0.3.2 — 2026-11-04

- `MultiSelect`의 inline 태그를 입력 너비에 맞춰 표시하고 넘친 선택 항목을 `+N개`로 요약. `maxVisibleTags`로 표시 개수 제한 지원
- **표시 동작 변경:** inline 선택 태그는 기본적으로 가용 너비에 맞춰 요약합니다. 선택값·폼 제출값은 유지하며 추가 항목은 목록에서 확인합니다.
- 검색형 `TextField`에 기본 지우기 버튼을 제공하고 제어형·비제어형 입력의 값·이벤트·포커스와 폼 초기화 유지
- 입력·선택 컴포넌트의 API와 값 바인딩 예시를 보완하고, 복사한 13개 전체 예제를 공개 패키지 타입으로 검증
- 브라우저 검사를 기능·색상·반응형 책임에 따라 선별하고 중복 시나리오와 조합 반복을 축소
- 공개 QA 기록을 재현 방법과 CI 근거로 정리하고 설치·컴포넌트·마이그레이션 안내를 현행화
- 문서 배포물의 서드파티 고지와 배포본에서도 사용할 수 있는 아이콘 출처 링크 보완

## 0.3.1 — 2026-11-04

[게시 소스 `5c00088`](https://github.com/idenflu/idenflu-design-system-studio/commit/5c000886ddb7138e7c102b8c532cd07b9b7f575f) · [게시 결과](https://github.com/idenflu/idenflu-design-system-studio/actions/runs/41684470261)

### 추가

- `DataGrid`의 검색·단일/복수 컬럼 필터·다중 정렬·선택·페이지 이동·열 크기/고정·셀 편집과 가상 스크롤
- CSV·Excel 내보내기, 선택 데이터 내보내기, 저장 경로 선택과 파일명 확인
- DataGrid 상단 도구의 크기·순서·표시 옵션과 사용자 지정 작업·입력 확장 예시
- `TimePicker`의 직접 시간 입력·시/분 선택·범위/분 단위 제한과 명시적 확인·취소
- `IconButton`, 입력/선택기의 `hideLabel`, Popover·DropdownMenu의 `align` API
- Tabs의 세로 배치·닫기·동적 탭과 패널 입력값 유지
- 사이드바형 워크스페이스, 트리·카테고리 메뉴, 현재 경로, 프로젝트·멤버·역할·설정 샘플
- Dialog 구분형, 처리 스피너·진행률·버튼 없는 처리형과 완료·취소·재시작 예시
- Toast의 solid 유형, 상태별 기본 아이콘과 사용자 지정·숨김 옵션
- 자체 제작 소프트웨어의 MIT 라이선스 명시와 패키지 LICENSE·서드파티 고지 포함

### 변경과 수정

- 기본 컨트롤 높이를 36px, SM·MD·LG를 30·36·42px로 조정. 기존 기본 화면 설정은 이관하고 사용자 지정 설정 유지
- **호환성 주의:** 이전 기본 높이에 맞춰 앱의 고정 치수를 지정했다면 새 크기 토큰과 레이아웃을 확인해야 합니다.
- Dialog·Drawer의 배경 스크롤 잠금, 중첩 모달·닫기·언마운트 시 기존 스타일과 위치 복원, 스크롤바 공간 유지
- 모달 안 달력·선택 팝업의 위치·클리핑·중첩 Escape·포커스 복원 보완
- 강조 토스트의 버튼·글자 대비와 사용자 색상 조정 시 대비 보정
- DataGrid의 내장 스크롤바·가상 행 측정·포커스 유지와 빈 상태 높이, 상단 도구 크기·너비·줄바꿈 보완
- 버튼 유형별 비활성 스타일 구분, 프로젝트 목록 예시 120건과 페이지당 50·100건 선택
- 개발 서버의 React·문서·CSS·아이콘 변경 감지와 자동 빌드, 생성 파일의 재빌드 반복 방지
- 품질 CI의 Studio 검사 4개 병렬 작업 분할과 브라우저 회귀 선택자 보완

## 0.3.0 — 2026-11-03

[게시 소스 `fb479f0`](https://github.com/idenflu/idenflu-design-system-studio/commit/fb479f0eaddc49141181aa131d43cf4741e87d70) · [게시 결과](https://github.com/idenflu/idenflu-design-system-studio/actions/runs/41477400037)

기존 날짜 표기를 KST 기준의 실제 게시 완료일에 맞췄습니다.

### 추가와 개선

- 글자 크기·행간·여백 배율·컨트롤 높이·모서리의 실시간 조정, 브라우저별 저장·복원·초기화와 CSS 복사
- 기본·의미 색상 11개와 테마별 저장·개별 초기화, 연결된 상태 색상 내보내기
- 큰 글자의 최소 행간·높이 보정과 조정 패널의 독립 크기, 좁은 화면의 달력 재배치·내부 스크롤
- 버튼의 글자색·hover·pressed 대비 자동 보정과 저대비 안내, 위험 텍스트·버튼 색상 토큰 분리
- 숫자·날짜 필드의 controlled null과 숫자 표시 옵션 변경 시 초안 동기화 보완
- 중첩 팝업의 Escape 처리와 포커스 복원 통합
- Chip의 표시 전용·라운드·Secondary를 포함한 의미 색상 6종, 컴팩트 표시와 선택 대비·흑백 포커스 링
- 테이블의 선 기반 헤더·행·합계 구분, 셀 정렬·의미 클래스와 고정폭 숫자, compact 배지·체크박스 정렬
- Outline 32종·Filled 20종 아이콘 추가, SVG 99종과 기존 별칭 지원, 문서의 검색·유형 필터·상태 전환 예시
- 정식 모노 주소를 React 문서 42개로 전환하고 문서 경로 메타데이터·갤러리·에셋·설정·리다이렉트를 배포 빌드에 통합
- React 컴포넌트 CSS·선택적 전역 초기화·문서 스타일 분리

### 호환성 변경

- 테이블 행 hover 배경은 `interactive`(`data-interactive`)를 지정한 표에서만 표시합니다. 기존 hover가 필요하면 `<Table interactive>` 또는 `<table class="data-table" data-interactive>`로 지정합니다.
- 기존 HTML 소비자용 `IdenfluMono` 런타임·바닐라 어댑터·독립 HTML 예제와 이전 HTML 생성 스크립트를 제거했습니다. React 컴포넌트와 콜백으로 전환해야 합니다. [마이그레이션 안내](docs/guides/consumer-guide.md)를 확인하세요.
- 배포 manifest의 `files.runtime`·`files.styles`를 제거했습니다. React 문서는 `files.docsComponents`의 CSS와 `files.docs` 번들을 사용합니다.

## 0.2.0 — 2026-11-02

### 추가

- 독립 컴포넌트 런타임: 멱등 init, 값 API, 동적 마운트, 다중 인스턴스, destroy와 폼 reset
- 25개 컴포넌트 적용 가이드·HTML 복사·API, 한글/영문 문서 검색과 페이지 목차
- 로딩·실패/재시도·최초 빈 데이터·검색 0건·정상 조회 패턴
- 독립 소비 fixture, 브라우저 회귀 검증과 전체 경로/테마/반응형 CI
- 재현 가능한 해시 빌드, runtime·문서 번들 분리, manifest와 호환성 기준

### 변경

- 밝은/어두운 색과 크기·간격·타입·레이어·모션·그림자를 tokens.css로 통합
- 보조 텍스트와 포커스 대비, forced-colors 및 reduced-motion 처리 보강
- 공통 컴포넌트에서 문서 전용 데이터와 행동을 분리

### 수정

- 드로어 오류 후 재진입 저장 차단과 내부 여백 클릭으로 취소되는 문제
- 날짜 자체 검증과 폼 필수 검증이 ARIA·오류 테두리를 덮어쓰는 문제
- 검색형 멀티 셀렉트 입력의 활성 옵션 전달과 탭 그룹 간 상태 간섭
- sm 태그형 선택기의 한 줄 높이, 툴팁 포인터 이동 유지
- 예산 정수 검증의 부동소수점 반올림 우회

기존 #C6C6CC 보더, 14/22px 본문, md 38px 높이와 사각 모서리를 유지합니다. Tree는 disclosure 목록으로 제공하며 네이티브 dialog와 문서 행동의 앱 연결 범위를 명시했습니다.
