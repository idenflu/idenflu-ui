# 시각 비교 기준

| 기준 | 환경 | 실행 위치 |
| --- | --- | --- |
| `baselines/linux/` | `mcr.microsoft.com/playwright:v1.64.1-noble`(linux/amd64), Playwright 1.64.1 Chromium | GitHub Actions의 `visual` 작업 |
| `baselines/darwin/` | macOS 27.0.1, Apple Silicon, Playwright 1.64.1 Chromium | 로컬 |

두 기준은 같은 표본과 조건으로 각각 만들고 따로 검토합니다. 글꼴 래스터화가 달라
macOS 이미지를 Linux 기준으로 쓰거나 그 반대로 비교하지 않습니다.

## 고정한 조건

- 화면 1080 × 1000, DPR 1, 라이트·다크, `animations: 'disabled'`, 캐럿 숨김
- 글꼴: 패키지의 PretendardVariable WOFF2를 400·600 두 굵기로 선언하고 표본의
  제목과 설명까지 모두 이 글꼴로 표시합니다. 운영체제 글꼴로 대체되는 글자가
  없어야 합니다.
- 데이터: 표본에 고정한 문자열과 날짜만 사용합니다. 현재 시각이나 난수를 쓰지
  않습니다.
- 허용 오차: `maxDiffPixelRatio: 0.002`

## 구성

- [`components-fixture.tsx`](components-fixture.tsx): 표본 화면입니다.
  `@idenflu/idf-ui-react`의 공개 export만 사용합니다.
- [`tsconfig.json`](tsconfig.json): 표본을 패키지 진입점의 타입으로 검사합니다.
  루트 `npm test`의 `tests/visual-fixture.test.mjs`가 실행하며, 공개 타입에 없는
  props가 남으면 실패합니다.
- [`components.spec.cjs`](components.spec.cjs): 빌드한 `dist/index.js`로 표본을
  번들하고, 공개 `normalize.css`와 권장 진입점 `styles.css`만 불러와 비교합니다.
  표본 전용 CSS는 시트 폭, 글꼴, 제목·섹션 간격과 배치만 지정합니다.

| 이미지 | 내용 |
| --- | --- |
| `components.png` | 제목·설명·보조 작업 헤더, 기본·위험 아웃라인·비활성 버튼, 반전 배지, 도움말·오류 입력, 선택·숫자·날짜·시간 입력, DataGrid |
| `status-cues.png` | 안내·완료·주의·오류 Alert, 의미별 Badge, 선택 행과 선택 작업·도구 모음이 있는 DataGrid(촘촘한 행 간격 토글을 누른 상태) |
| `control-states.png` | 버튼과 입력의 기본·오류 상태 |
| `focus-button.png`, `focus-field.png`, `focus-error-field.png` | 키보드 포커스를 버튼, 입력, 오류 입력에 하나씩 둔 상태 |
| `surfaces.png` | Card와 열린 Popover의 표면 경계 |
| `table-lines.png` | Table과 DataGrid의 기본, 열 구분선만, 좌우 외곽선만, 두 옵션을 모두 켠 조합 |

각 컴포넌트가 지원하는 상태만 포함합니다. 포커스와 팝업은 검사가 직접
조작하며 `:focus-visible`이 적용됐는지 확인한 뒤 촬영합니다.

### 색 이외의 상태 단서

`status cues stay distinguishable in …` 검사는 라이트에서 강제 색상 모드와
색각 이상 시뮬레이션(achromatopsia, protanopia, deuteranopia, tritanopia)을
적용합니다. 기준 이미지와 비교하지 않고 아래 단서를 확인한 뒤 화면을 보고서에
첨부합니다.

- Alert 제목(안내·완료·주의·오류)과 Badge 문구가 서로 다릅니다.
- Alert 아이콘이 표면과 구분되게 그려지고, 아이콘 모양끼리도 다릅니다.
- 선택한 행의 체크박스는 선택되지 않은 행과 다르게 그려지고 접근 가능한
  선택 상태를 유지합니다.
- 눌린 행 간격 토글과 옆의 표시 열 버튼은 내부 픽셀 평균 차이가 60을 넘습니다.
  색 없이도 눌림 상태가 구분되어야 합니다.
- 강제 색상 모드에서 DataGrid 도구 모음의 모든 버튼 가장자리가 그려집니다.

### 기준 이미지가 없는 업무 화면

Gantt, 칸반, 리치 텍스트 편집기는 기준 PNG를 두지 않고 라이트·다크에서 위치와 그려진
픽셀을 검사합니다. 표본의 `#boards` 영역은 이 검사에서만 그려 위 기준 이미지의 크기를
바꾸지 않습니다. 캡처는 보고서에 첨부하므로 직접 열어 확인합니다.

- Gantt: 행이 겹치지 않고 막대가 행 안에 있으며 하루 너비 하나로 시작 위치와 길이가
  맞습니다. 이름 열이 일정 영역을 가리지 않고, 지연·완료 막대의 색이 다릅니다.
- 칸반: 열과 카드가 겹치지 않고 카드가 한 열 안에 있습니다. 긴 제목은 잘리지 않고, 열 표시
  색이 구분되며, 열을 접어도 나머지와 겹치지 않습니다.
- 리치 편집기: 도구 모음 버튼과 본문 블록이 겹치지 않고 모든 버튼이 그려집니다. 제목·본문·
  링크가 구분되고 누른 서식 버튼이 달라집니다.

같은 세 컴포넌트의 키보드·접기·입력 동작은
[`work-boards.spec.js`](../work-boards.spec.js)가 `playwright.compat.config.cjs`의
Chromium·Firefox·WebKit에서 확인합니다.

## 실행

로컬에서는 macOS의 Chromium으로 `baselines/darwin/`과 비교합니다. 저장소 루트에서 실행하며 문서 사이트 빌드는 필요하지 않습니다.

```sh
npm test                                    # 표본 타입 검사 포함
npm --prefix packages/react run build
npm run test:visual
```

Linux 화면 비교는 [Design system quality](../../.github/workflows/quality.yml)의
`visual` 작업에서만 실행합니다. 로컬 Linux와 Docker에서는 시각 검사를 건너뜁니다.
PR을 열기 전에 확인하려면 GitHub Actions에서 **Design system quality → Run workflow**를
열고 검사할 브랜치를 선택합니다. 로컬에서 Linux 기준을 만들거나 갱신할 필요는 없습니다.

## 기준 이미지 검토

1. 실패하면 `test-results/visual/`의 `-actual`, `-expected`, `-diff` 이미지를
   라이트·다크에서 모두 엽니다. CI에서는 `visual-diff` 아티팩트(7일 보관)에 같은
   파일이 있습니다. 크기가 달라졌다면 어느 영역의 높이가 바뀌었는지 먼저
   확인합니다.
2. 차이를 만든 커밋과 원인을 찾습니다. 컴포넌트 회귀는 코드를 고치고, 표본 변경
   (예: `b01be1c`에서 PageHeader를 일반 `header`로 바꾼 일)은 의도한 변화로
   구분합니다. 허용 오차(`maxDiffPixelRatio`)는 넓히지 않습니다.
3. macOS에서 의도한 변화만 남았을 때 `npm run test:visual -- --update-snapshots=all`로
   `baselines/darwin/`을 갱신합니다. 두 테마의 변경 내역을 검토하고
   `npm run test:visual`을 다시 실행합니다.
4. Linux 기준을 바꿔야 한다면 해당 커밋의 GitHub Actions에서 `visual-diff`를
   내려받습니다. 테마별 차이를 검토하고 의도한 변경에 한해 `-actual.png` 파일을
   원래 기준 파일 이름으로 `baselines/linux/light/` 또는 `baselines/linux/dark/`에
   반영합니다. 예를 들어 라이트의 `components-actual.png`는
   `baselines/linux/light/components.png`에 대응합니다. 새 기준은 CI를 다시 실행해 확인합니다.
5. 커밋에 변경 사유와 검토한 환경을 남깁니다. Linux 기준은 해당 CI 실행 링크도 기록합니다.

새 표본도 각 환경에서 촬영한 이미지를 검토합니다. 기준이 없는 이미지는 자동으로 승인하지 않습니다.

## 검증 기록

2026-12-19, Apple Silicon의 Docker Desktop에서 `linux/amd64` 이미지를 실행했습니다.

- 새 컨테이너 두 개에서 각각 의존성 설치와 패키지 빌드 후 3회씩 반복해 모두
  통과했습니다(실행당 검사 9개 통과, 다크 전용 제외 5개 건너뜀). 기준을 만든
  실행까지 합쳐 7회입니다.
- 소요 시간은 의존성 설치 7~8초, 패키지 빌드 7초, 시각 검사 약 20초(실행 전체
  21~22초)입니다. amd64 에뮬레이션 기준이며 CI에서는 이미지 내려받기 시간이
  더해집니다.
- 빌드한 `styles.css`의 `--ids-color-blue-500`만 `#7a3df0`으로 바꾸면 라이트의
  `components.png`(3,463픽셀)와 `status-cues.png`(3,037픽셀)가 실패했습니다.
  차이 이미지에서 안내 아이콘, primary Badge, 기본·아웃라인 버튼, 체크박스와
  선택 행 표시만 표시되었습니다. 다크의 Primary는 `--ids-color-brand-300`을 써서
  영향이 없습니다.
- macOS에서는 2회 연속 통과를 확인했습니다.
- GitHub Actions(`ubuntu-latest`)의 첫 실행([run 50453077412](https://github.com/idenflu/idenflu-ui/actions/runs/50453077412), `dca01fc`)에서 `visual` 작업이 통과했습니다. 작업 전체 1분 13초, 시각 검사 9.9초입니다.
- #20의 색상 변경에 맞춰 두 기준의 `components`, `status-cues`,
  `control-states`, `focus-*` 이미지를 갱신했습니다. `surfaces.png`는 바뀌지
  않았습니다. Linux 기준은 갱신 후 같은 컨테이너에서 2회 연속 통과했습니다.

### 확대 순서

1. 색상 변경의 영향이 큰 선택 컨트롤(Checkbox, Radio, Switch, Segmented,
   Chip)과 Tabs, Pagination
2. 팝업 계열(Select 목록, DatePicker, DropdownMenu, Tooltip, Dialog)의 열린 상태
3. Toast, Progress, Stepper 등 상태 표시

강제 색상 모드에서 Badge와 Alert는 배경과 테두리가 사라지고 아이콘과 문구만
남습니다. 문구로 의미는 전달되지만 Badge의 모양 구분이 필요한지는 후속으로
검토합니다.
