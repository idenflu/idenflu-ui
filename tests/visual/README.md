# 시각 비교 기준

- 최초 검토 환경: macOS 27.0.1, Apple Silicon, Playwright 1.64.1
- 브라우저: Playwright Chromium revision 1248, headless, DPR 1
- 화면: 1080 × 1000, 라이트·다크, 패키지의 PretendardVariable WOFF2를 400·600 두
  굵기로 고정
- 대상: 제목·설명·보조 작업 헤더, 기본·위험 아웃라인·비활성 버튼, 반전 배지,
  도움말·오류 입력, 선택·숫자·날짜·시간 입력, 데이터그리드

## 구성

- [`components-fixture.tsx`](components-fixture.tsx): 표본 화면입니다.
  `@idenflu/idf-ui-react`의 공개 export만 사용합니다.
- [`tsconfig.json`](tsconfig.json): 표본을 패키지 진입점의 타입으로 검사합니다.
  루트 `npm test`의 `tests/visual-fixture.test.mjs`가 실행하며, 공개 타입에 없는
  props가 남으면 실패합니다.
- [`components.spec.cjs`](components.spec.cjs): 빌드한 `dist/index.js`로 표본을
  번들하고, 공개 `normalize.css`와 권장 진입점 `styles.css`만 불러와 비교합니다.
  표본 전용 CSS는 시트 폭, 제목·섹션 간격과 헤더 배치만 지정합니다.

## 실행

저장소 루트에서 실행합니다. 문서 사이트 빌드는 필요하지 않습니다.

```sh
npm test                                    # 표본 타입 검사 포함
npm --prefix packages/react run build
npm run test:visual
```

## 기준 이미지 검토

1. 실패하면 `test-results/visual/`의 `-actual`, `-expected`, `-diff` 이미지를
   라이트·다크에서 모두 엽니다. 크기가 달라졌다면 어느 영역의 높이가 바뀌었는지
   먼저 확인합니다.
2. 차이를 만든 커밋과 원인을 찾습니다. 컴포넌트 회귀는 코드를 고치고, 표본 변경
   (예: `b01be1c`에서 PageHeader를 일반 `header`로 바꾼 일)은 의도한 변화로
   구분합니다. 허용 오차(`maxDiffPixelRatio`)는 넓히지 않습니다.
3. 의도한 변화만 남았을 때 `npm run test:visual -- --update-snapshots`로
   `baselines/darwin/`을 갱신하고, 새 이미지를 다시 열어 두 테마를 확인합니다.
4. 커밋에 변경 사유와 검토한 환경(OS, Playwright·Chromium 버전)을 남깁니다.

다른 OS·브라우저 버전의 차이를 기존 기준에 자동으로 반영하지 않습니다. Linux
기준과 CI 이미지 비교는 아직 추가하지 않았으며 품질 CI는 표본 타입 검사만
실행합니다.
