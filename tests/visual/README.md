# 시각 비교 기준

| 기준 | 환경 | 실행 위치 |
| --- | --- | --- |
| `baselines/linux/` | `mcr.microsoft.com/playwright:v1.64.1-noble`(linux/amd64), Playwright 1.64.1 Chromium | 품질 CI, 로컬 Docker |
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

## 실행

저장소 루트에서 실행합니다. 문서 사이트 빌드는 필요하지 않습니다.

```sh
npm test                                    # 표본 타입 검사 포함
npm --prefix packages/react run build
npm run test:visual                         # macOS: baselines/darwin과 비교
```

Linux 기준은 품질 CI와 같은 이미지에서 비교합니다. 호스트의 `node_modules`를
덮어쓰지 않도록 소스를 컨테이너 안에 복사하고, CI와 같은 정적 서버를 쓰도록
`CI=1`을 지정합니다. Apple Silicon에서는 `--platform linux/amd64`로 CI 러너와
같은 아키텍처를 사용합니다.

```sh
docker run --rm --platform linux/amd64 --ipc=host -e CI=1 -v "$PWD":/src:ro \
  mcr.microsoft.com/playwright:v1.64.1-noble bash -c '
  mkdir /work && tar -C /src --exclude=node_modules --exclude=.git -cf - . | tar -C /work -xf - && cd /work &&
  npm ci && npm --prefix packages/react ci && npm --prefix packages/react run build && npm run test:visual'
```

`CI` 없이 실행하면 Vite 개발 서버가 표본 페이지에 클라이언트를 주입합니다.
컨테이너의 첫 실행에서 의존성 최적화 후 페이지를 다시 불러와 첫 검사가
실패할 수 있으므로 Linux 확인에는 `CI=1`을 사용합니다.

## 기준 이미지 검토

1. 실패하면 `test-results/visual/`의 `-actual`, `-expected`, `-diff` 이미지를
   라이트·다크에서 모두 엽니다. CI에서는 `visual-diff` 아티팩트(7일 보관)에 같은
   파일이 있습니다. 크기가 달라졌다면 어느 영역의 높이가 바뀌었는지 먼저
   확인합니다.
2. 차이를 만든 커밋과 원인을 찾습니다. 컴포넌트 회귀는 코드를 고치고, 표본 변경
   (예: `b01be1c`에서 PageHeader를 일반 `header`로 바꾼 일)은 의도한 변화로
   구분합니다. 허용 오차(`maxDiffPixelRatio`)는 넓히지 않습니다.
3. 의도한 변화만 남았을 때 macOS에서는
   `npm run test:visual -- --update-snapshots=all`로 `baselines/darwin/`을, 위
   Docker 명령의 마지막을 `npm run test:visual -- --update-snapshots=all`로
   바꿔 `baselines/linux/`를 갱신합니다. 값 없는 `--update-snapshots`는 실패한
   이미지만 다시 쓰므로, 허용 오차 안에 든 작은 색 변화가 이전 기준에 남습니다. 컨테이너에서 만든 이미지는
   `docker cp`나 쓰기 가능한 볼륨으로 꺼냅니다. 두 기준의 새 이미지를 다시
   열어 두 테마를 확인합니다.
4. 커밋에 변경 사유와 검토한 환경(OS, 아키텍처, Playwright·Chromium 버전)을
   남깁니다.

다른 OS·브라우저 버전의 차이를 기존 기준에 자동으로 반영하지 않습니다. 기준이
없는 이미지는 실패로 보고되므로 새 이미지를 추가할 때 두 기준을 함께 만듭니다.

## 검증 기록

2026-12-19, Apple Silicon의 Docker Desktop에서 `linux/amd64` 이미지를 실행했습니다.

- 새 컨테이너 두 개에서 각각 의존성 설치와 패키지 빌드 후 3회씩 반복해 모두
  통과했습니다(실행당 검사 9개 통과, 다크 전용 제외 5개 건너뜀). 기준을 만든
  실행까지 합쳐 7회입니다.
- 소요 시간은 의존성 설치 7~8초, 패키지 빌드 7초, 시각 검사 약 20초(실행 전체
  21~22초)입니다. amd64 에뮬레이션 기준이며 CI에서는 이미지 내려받기 시간이
  더해집니다.
- 빌드한 `styles.css`의 `--color-blue-500`만 `#7a3df0`으로 바꾸면 라이트의
  `components.png`(3,463픽셀)와 `status-cues.png`(3,037픽셀)가 실패했습니다.
  차이 이미지에서 안내 아이콘, primary Badge, 기본·아웃라인 버튼, 체크박스와
  선택 행 표시만 표시되었습니다. 다크의 Primary는 `--color-brand-300`을 써서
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
