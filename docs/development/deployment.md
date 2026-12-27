# 문서 사이트 배포와 React 패키지 게시

문서 사이트와 재사용 React 패키지는 각각 배포합니다. 변경·버전·호환성 기준은 [CONTRIBUTING.md](../../CONTRIBUTING.md), 검사 명령은 [검사 안내](testing.md)를 따릅니다.

## 정적 문서 빌드

[로컬 개발 안내](local-development.md)에 따라 의존성을 설치한 뒤 저장소 루트에서 실행합니다.

```sh
npm run build
```

`npm run build`는 React 패키지를 빌드한 뒤 `dist/` 루트에 React 문서 사이트를 생성합니다. 폴더 전체를 정적 호스팅에 배포합니다. React 문서·CSS·테마·설정은 내용 기반 해시를 사용하며 `dist/manifest.json`에서 파일명을 확인합니다. 폰트·아이콘과 라이선스도 함께 복사합니다.

컴포넌트 구현·스타일은 `packages/react/src/components/`와 `src/styles/`, 공유 에셋 원본은 `packages/react/assets/`, 문서 코드·스타일·샘플 에셋 원본은 `site/`에 있습니다. 문서 빌드는 공개 패키지의 `dist/assets/`와 `site/assets/`를 합쳐 생성된 공개 `assets/` 경로로 제공합니다. 로컬 `docs-dist/`와 공개 `assets/`는 Git에서 제외하며 원본을 수정한 뒤 다시 빌드합니다.

이전 manifest의 `files.runtime`과 `files.styles`는 제거했으며, 문서용 스타일은 `files.docsComponents`와 `files.docsStyles`를 사용합니다. 앱에서 재사용할 때는 React 패키지를 설치합니다.

## GitHub Pages 배포

저장소의 **Settings → Pages → Build and deployment → Source**를 **GitHub Actions**로 설정합니다. `Deploy from a branch` 방식은 빌드되지 않은 소스만 올리므로 Git에서 제외한 `docs-dist` 파일이 없어 문서가 표시되지 않습니다.

[Pages 워크플로](../../.github/workflows/pages.yml)는 `main` 푸시의 [품질 검사](testing.md#품질-ci)가 성공한 뒤 [workflow_run](https://docs.github.com/en/actions/reference/workflows-and-actions/events-that-trigger-workflows#workflow_run)으로 실행됩니다. 품질 검사가 실패하거나 취소되면 배포하지 않습니다. **Actions → Deploy GitHub Pages → Run workflow**에서 `main`을 선택해 수동으로 실행할 수도 있습니다. 같은 커밋에서 통과한 정적 검사와 타입 검사는 생략합니다. 현재 게시 버전을 반영해 `npm run build`로 만든 `dist/` 전체를 배포합니다.

빌드 전 `source` 작업이 배포할 커밋을 정합니다([`pages-source.mjs`](../../scripts/pages-source.mjs)).

- 품질 검사로 시작한 실행은 검사한 커밋(`head_sha`)이 아직 `main`의 최신 커밋일 때만 그 커밋을 빌드합니다. 그사이 `main`이 바뀌었으면 건너뛰고 새 커밋의 품질 검사 뒤에 배포하므로 문서가 이전 커밋으로 돌아가지 않습니다.
- 수동 실행과 패키지 게시 후 실행은 최신 `main` 커밋의 품질 검사 결과를 조회합니다. 성공했으면 그 커밋을 빌드하고, 진행 중이면 건너뛰어 검사가 끝난 뒤의 실행에 맡깁니다. 실패한 커밋은 배포하지 않고 실행을 실패로 표시합니다.

품질 검사는 `main` 푸시와 `dev`·`main`을 대상으로 한 PR에서 실행합니다. Pages 배포는 `main`의 품질 검사가 성공한 뒤에만 실행합니다. 수동 Pages 배포와 React 패키지 게시는 `main`에서만 작업을 실행합니다.

**Settings → Environments → github-pages → Deployment branches and tags**에서도 `main`만 허용합니다. Pages의 Source는 계속 **GitHub Actions**를 사용합니다.

배포할 변경을 개발 브랜치 `dev`에 커밋·푸시한 뒤 다음과 같이 반영합니다.

```sh
git fetch origin
git switch dev
git pull --ff-only
git switch main
git pull --ff-only
git merge dev
git push origin main
git switch dev
```

`dev`에서 개발하고 검증할 변경을 `main`에 병합합니다. CI 전용 `release`에는 패키지 게시 기록만 누적합니다. 흐름은 `dev` → `main` → `release` 단방향입니다.

- [Idenflu UI 문서](https://idenflu.github.io/idenflu-ui/#/overview)
- [DateTimePicker](https://idenflu.github.io/idenflu-ui/#/components/datetime-picker)

설정을 바꾸고 `main`을 푸시한 뒤, Actions에서 품질 검사에 이어 Pages의 source·build·deploy가 모두 성공했는지 확인합니다. 문서는 저장소 하위 경로에서도 동작하도록 상대 경로와 해시 라우팅을 사용합니다.

## React 패키지 게시

로컬에서 게시 전 설치 검사를 재현하려면 루트와 `packages/react/`의 의존성을 설치한 뒤 다음 명령을 사용합니다. 정식 게시에는 [대상 커밋의 품질 검사](testing.md#품질-ci) 결과를 사용합니다.

```sh
npm run test:package-isolation -- --release
```

빌드 결과에 ESM·CommonJS, TypeScript 선언, 개별 React 아이콘과 참조하는 에셋 및 에셋 라이선스가 포함됩니다. CSS는 `styles.css`와 `normalize.css`만 공개 경로로 제공합니다. 0.18.0에서 제거한 단독 CSS는 [제거한 스타일](deprecated-styles.md)을 확인합니다. 에셋은 `packages/react/assets/`에서 복사합니다.

1. `main`의 게시 대상 커밋에서 **Design system quality** 성공을 확인합니다.
2. [Publish React package](https://github.com/idenflu/idenflu-ui/actions/workflows/publish-react.yml) → **Run workflow**에서 `main`과 **버전 유형**을 선택합니다. 기본값 `auto`는 [커밋으로 정한 최소 유형](#버전과-변경-이력)을 사용합니다. 직전 버전이 `0.16.1`이면 `patch`는 `0.16.2`, `minor`는 `0.17.0`, `major`는 `1.0.0`입니다.
3. 읽기 전용 사전 검사에서 게시 원본의 품질 검사 성공을 확인하고 [공개 API와 스타일의 변경 보고서](release-compatibility.md)를 만듭니다. 게시 단계에서 원본 커밋이 일치해야 합니다. 재시도에는 처음 준비한 원본을 사용합니다. [전체 검사](testing.md#전체-브라우저-검사)는 필요할 때 별도로 실행합니다.
4. 실행 요약에서 패키지, 태그, GitHub Release와 게시 기록을 확인합니다. 이어서 **Deploy GitHub Pages**의 성공과 문서 사이트 하단 버전을 확인합니다.

### 버전과 변경 이력

첫 실행은 이전 저장소에서 `@idenflu/mono-react`로 게시한 0.16.1과 그 [원본 커밋](https://github.com/idenflu/idenflu-design-system-studio/commit/5805713f737394dd259881d8b42775cd84e4e506)을 기준으로 합니다. 이전 패키지는 이 저장소의 권한으로 조회할 수 없으므로 기준은 `scripts/release-plan.mjs`에 고정하고, GitHub Packages에 `@idenflu/idf-ui-react`의 게시 버전이 하나도 없을 때만 진행합니다. `minor`를 선택하면 0.17.0을 게시하며 기준 이후의 커밋을 수집합니다. `CHANGELOG.md`의 0.16.1 이하 기록은 이전 저장소의 누적 이력을 옮긴 것이며, 맨 위에 `## 미배포` 메모가 있으면 첫 게시의 변경 이력에 함께 넣습니다. 별도로 `release`를 만들 필요가 없습니다.

이후에는 `release`의 `release.json`과 직전 태그 `idf-ui-react-vX.Y.Z`, 레지스트리 버전 및 패키지의 SHA-512를 대조합니다. 이전 원본 SHA 이후부터 이번 실행의 `main` SHA까지 일반 커밋 중 `packages/react/`의 파일을 바꾼 커밋만 수집합니다. 문서 사이트·저장소 도구·개발 문서나 `packages/react/tests/`만 바꾼 커밋은 패키지 사용자에게 영향이 없으므로 제외합니다. `feat`, `fix`, `docs` 및 기타 변경을 분류하고 `!` 또는 본문의 `BREAKING CHANGE`를 호환성 변경에 표시합니다.

수집한 커밋으로 최소 버전 유형을 정합니다. 호환성 변경이 있으면 `major`(0.x 기간에는 `minor`), `feat`가 있으면 `minor`, 그 밖에는 `patch`입니다. 선택한 유형이 이보다 낮으면 품질 검사 조회·검증·푸시 전에 필요한 유형과 이유를 표시하고 중단합니다. 더 높은 유형은 허용합니다. `auto`는 최소 유형을 그대로 사용하며 실행 요약에 `자동 선택`으로 표시합니다. 미완료 게시를 복구할 때는 처음 정한 유형을 유지합니다.

임시 작업 디렉터리에서 대상 소스의 의존성을 유지하며 루트와 React 패키지의 `package.json` 및 `package-lock.json`을 갱신합니다. 이전 누적 변경 이력에 새 버전을 추가합니다. `check:changelog`로 변경 이력을 확인합니다. 원본 커밋에서 통과한 타입·단위·브라우저 검사 결과는 재사용합니다.

문서와 예제가 없는 임시 폴더에서 새 버전으로 빌드하고 `npm pack`으로 파일 하나를 만듭니다. 같은 파일을 React 18.3.1과 19.2.0 임시 앱에 각각 설치하고 ESM·CJS·타입·CSS·에셋·SSR·hydration을 검증합니다. 두 앱에서 설치한 버전과 검증 후 파일의 SHA-512를 확인한 뒤에만 게시 단계로 진행합니다.

CI가 원격 브랜치를 재확인한 후 준비 커밋을 `release`에만 올립니다. 검증한 파일을 그대로 게시하고 레지스트리의 버전과 해시를 다시 확인합니다. 태그는 준비 커밋을 가리킵니다. 같은 변경 이력으로 GitHub Release를 만들고, KST 게시일·원본 SHA·게시 커밋·실행 링크를 후속 커밋에 기록합니다. `main`과 `dev`는 변경하지 않습니다.

### 문서 사이트 버전

Pages는 `main` 품질 검사 성공과 수동 실행 외에 패키지 게시 워크플로가 성공했을 때도 실행됩니다. 품질 검사를 통과한 최신 `main`을 빌드하고 GitHub Packages에서 읽은 `latest`를 HTML과 `manifest.json`에 넣습니다. 인증 정보는 브라우저에 전달하지 않습니다. 패키지 게시 실패 시 이전 버전을 유지합니다. 배포 버전을 주입하지 않은 로컬 화면과 아직 패키지를 게시하지 않은 저장소의 Pages에는 ‘개발 빌드’가 표시됩니다.

빌드는 `PUBLISHED_VERSION`에 해당하는 태그와 `DOCS_SOURCE_SHA`에 지정한 문서 커밋 사이에 패키지 소스가 바뀌었는지 확인합니다. 바뀌었으면 문서 제목 아래에 설치되는 버전과 다를 수 있다는 안내와 변경 이력 링크를 표시합니다. 문서, 테스트, 패키지 README나 버전 번호만 바뀌었으면 표시하지 않습니다. 어떤 기능이 아직 게시되지 않았는지는 나열하지 않습니다. 로컬에서 같은 비교를 하려면 태그를 가져온 뒤 `PUBLISHED_VERSION=<게시 버전> DOCS_SOURCE_SHA=$(git rev-parse HEAD) npm run build`를 실행합니다. 게시 버전을 지정했는데 태그를 읽지 못하면 빌드를 중단합니다.

### 권한과 보호 규칙

- 게시 작업의 `GITHUB_TOKEN`에는 `actions: read`(품질 검사), `contents: write`(커밋·태그·Release), `packages: write`(조회·게시)가 필요합니다. [패키지 설정](https://docs.github.com/en/packages/learn-github-packages/configuring-a-packages-access-control-and-visibility)에서 이 저장소의 Actions 접근을 확인합니다.
- Pages의 커밋 확인에는 `actions: read`(품질 검사 조회)와 `contents: read`, 빌드에는 `contents: read`와 `packages: read`, 배포에는 `contents: read`, `pages: write`, `id-token: write`를 허용합니다.
- 저장소 **Settings → Rules → Rulesets**에서 `release`와 `idf-ui-react-v*`에 [생성·갱신·삭제 제한](https://docs.github.com/en/repositories/configuring-branches-and-merges-in-your-repository/managing-rulesets/available-rules-for-rulesets)을 적용합니다. 강제 푸시를 차단하고 게시 주체만 생성·갱신할 수 있게 설정합니다. 보호 규칙은 관리자가 별도로 적용합니다.
- 전용 GitHub App으로 푸시를 제한할 때는 해당 저장소에만 Contents 쓰기 권한을 부여하고 그 App을 예외로 지정합니다. [App 인증](https://github.com/actions/create-github-app-token)에 사용할 변수 `RELEASE_APP_CLIENT_ID`와 비밀값 `RELEASE_APP_PRIVATE_KEY`를 설정합니다. 이 설정이 없으면 기본 `GITHUB_TOKEN`으로 푸시하므로 해당 주체가 보호 규칙에 막히면 게시 전에 중단됩니다.

### 실패 복구

| 확인한 상태 | 대응 |
| --- | --- |
| 품질 검사 실패, 새 변경 없음, 준비 중 원격 변경 | 실행 로그와 최신 SHA를 확인합니다. 변경이 있고 검사가 성공하면 최신 `main`에서 실행합니다. |
| `release.json`이 `ready`이고 패키지 미게시 | 같은 워크플로를 실행합니다. 새 선택값보다 준비된 버전과 커밋이 우선하며 패키지 검증과 해시 비교 후 게시합니다. |
| `ready`이고 해당 버전이 이미 게시됨 | 같은 워크플로가 레지스트리 해시를 확인하고 누락된 태그·Release·기록만 복구합니다. |
| `published`이고 문서 사이트 배포만 실패 | Pages만 `main`에서 다시 실행합니다. |
| 태그·해시·원본이 불일치하거나 수동 변경 발견 | 강제 푸시하거나 태그를 덮어쓰지 않습니다. 관리자와 게시 파일·태그 대상·실행 기록을 대조한 뒤 일치하는 상태를 복원합니다. |

GitHub API 요청은 네트워크 오류, 5xx, 429와 `Retry-After`가 있는 403(보조 속도 제한)일 때 2·4·8초 간격으로 세 번까지 다시 시도합니다. `Retry-After`가 있으면 그 시간(최대 60초)을 기다립니다. 다른 4xx는 바로 중단합니다. 로그에는 `fetch failed`의 원인 코드와 메시지를 함께 남깁니다. GitHub Release 생성 응답을 받지 못했으면 다시 보내기 전에 같은 태그의 Release를 조회해 중복 생성을 막습니다. 재시도 후에도 실패하면 같은 워크플로를 다시 실행해 위 표대로 복구합니다.

동시에 한 건만 진행합니다. 복구가 끝난 뒤 추가 변경을 게시하려면 새 실행을 시작합니다. `npm run test:release`는 임시 로컬 Git 저장소와 모의 레지스트리로 전환·연속 게시·실패·재시도를 검증합니다. 실제 게시 권한은 필요하지 않습니다.

설치·레지스트리 인증은 [패키지 README](../../packages/react/README.md)를 확인합니다.

## Google Chat 알림

저장소의 **Settings → Secrets and variables → Actions**에서 `GOOGLE_CHAT_WEBHOOK_URL`에 알림을 받을 Google Chat 공간의 웹훅 URL 전체를 등록합니다. 세 워크플로가 같은 공간을 사용합니다.

- **품질 검사**가 `main` 푸시나 수동 실행에서 실패하면 Pages 배포가 중단됐음을 알립니다. 코드·동작 검사(`verify`)와 화면 비교(`visual`) 중 실패한 작업을 한 번에 표시합니다. 커밋과 품질 검사 실행 로그에서 원인을 확인할 수 있습니다.
- **GitHub Pages 배포**가 성공하거나 배포 대상 확인·빌드·배포 중 실패하면 결과와 문서 링크를 보냅니다. 배포 대상이 정해졌으면 해당 커밋부터 최근 5개까지 작성자와 제목을 표시합니다. 이 목록에는 이전에 배포한 커밋도 포함될 수 있습니다.
- **React 패키지 게시**는 결정된 버전과 원본 커밋, 변경 이력 최대 5개, 패키지 링크를 보냅니다. 게시 요청 후 결과가 불확실한 경우와 게시 확인 후 기록만 실패한 경우를 구분합니다. 복구할 때는 준비된 버전과 원본 커밋을 사용합니다.

게시 후 문서 배포까지 진행되면 결과가 각각 한 번씩 전달됩니다. PR 검사, 품질 검사 성공, 취소하거나 건너뛴 실행은 알리지 않습니다.

각 워크플로의 읽기 전용 `notify` 작업에서 [전송 스크립트](../../scripts/notify-google-chat.mjs)를 실행합니다. 시크릿이 없으면 Actions에 경고를 남기고 전송을 건너뜁니다. 연결 오류, HTTP 429와 서버 오류는 최대 3회 재시도합니다. 알림이 실패해도 검사·배포·게시 결과는 유지됩니다. 카드의 **실행 로그**에서 해당 워크플로를 열 수 있습니다.

`node --test tests/release-notifications.test.mjs`로 실제 메시지를 보내지 않고 카드 내용과 오류 처리를 검사합니다.
