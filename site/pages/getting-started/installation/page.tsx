import { CodeBlock } from "@idenflu/idf-ui-react";
import { Section } from "../../../components/Section";
import { changelogUrl } from "../../../published-version";
import { InstallableVersionNote } from "../../../published-version-notice";

const registry = "@idenflu:registry=https://npm.pkg.github.com";
const login = "npm login --scope=@idenflu --registry=https://npm.pkg.github.com --auth-type=legacy";
const install = "npm install @idenflu/idf-ui-react";
const ciNpmrc = `@idenflu:registry=https://npm.pkg.github.com
//npm.pkg.github.com/:_authToken=\${NODE_AUTH_TOKEN}`;
const actions = `permissions:
  contents: read
  packages: read

steps:
  - uses: actions/checkout@v6
  - uses: actions/setup-node@v6
    with:
      node-version: 22
      registry-url: https://npm.pkg.github.com
      scope: '@idenflu'
  - run: npm ci
    env:
      NODE_AUTH_TOKEN: \${{ secrets.GITHUB_TOKEN }}`;
const docker = `# syntax=docker/dockerfile:1
COPY package.json package-lock.json .npmrc ./
RUN --mount=type=secret,id=npm_token,env=NODE_AUTH_TOKEN npm ci`;
const dockerBuild = "NODE_AUTH_TOKEN=<토큰> docker build --secret id=npm_token,env=NODE_AUTH_TOKEN .";
const entry = `import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import '@idenflu/idf-ui-react/styles.css';
import { App } from './App';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);`;
const nextLayout = `// app/layout.tsx
import '@idenflu/idf-ui-react/styles.css';
import { Providers } from './providers';

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ko" data-theme="light">
      <body>
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}`;
const providers = `'use client';
import { LocaleProvider, ToastProvider } from '@idenflu/idf-ui-react';

export function Providers({ children }: { children: React.ReactNode }) {
  return (
    <LocaleProvider locale="ko">
      <ToastProvider>{children}</ToastProvider>
    </LocaleProvider>
  );
}`;
const colorScheme = `/* app.css: styles.css 다음에 불러옵니다. */
:root {
  color-scheme: light;
}

[data-theme="dark"] {
  color-scheme: dark;
}`;
const themeScript = `<script>
  (() => {
    let theme = null;
    try { theme = localStorage.getItem('theme'); } catch {}
    if (theme !== 'light' && theme !== 'dark') {
      theme = matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
    }
    document.documentElement.dataset.theme = theme;
    document.documentElement.style.colorScheme = theme;
  })();
</script>`;
const themeSwitch = `export function applyTheme(theme: 'light' | 'dark') {
  const root = document.documentElement;
  root.dataset.theme = theme;
  root.style.colorScheme = theme;
  try { localStorage.setItem('theme', theme); } catch {}
}

const system = matchMedia('(prefers-color-scheme: dark)');
system.addEventListener('change', event => {
  let saved = null;
  try { saved = localStorage.getItem('theme'); } catch {}
  if (saved === 'light' || saved === 'dark') return;
  const theme = event.matches ? 'dark' : 'light';
  document.documentElement.dataset.theme = theme;
  document.documentElement.style.colorScheme = theme;
});`;
const tokenLegend = `import tokens from '@idenflu/idf-ui-react/tokens.json' with { type: 'json' };

type Theme = keyof typeof tokens.themes;
type ColorToken = keyof typeof tokens.color;

const series: { label: string; color: ColorToken }[] = [
  { label: '완료', color: '--ids-success' },
  { label: '검토 필요', color: '--ids-warning' },
  { label: '오류', color: '--ids-danger' },
];

export function drawLegend(canvas: HTMLCanvasElement) {
  const context = canvas.getContext('2d');
  if (!context) return;
  const theme: Theme = canvas.closest('[data-theme="dark"]') ? 'dark' : 'light';
  const color = (name: ColorToken) => tokens.color[name][theme].value;
  const gap = tokens.space['--ids-space-02'][theme].value;
  const size = tokens.typography['--ids-font-size-caption'][theme].value;
  const family = tokens.typography['--ids-font-family-body'][theme].value;

  context.clearRect(0, 0, canvas.width, canvas.height);
  context.font = \`\${size}px \${family}\`;
  context.textBaseline = 'middle';
  let x = 0;
  for (const item of series) {
    context.fillStyle = color(item.color);
    context.fillRect(x, (canvas.height - size) / 2, size, size);
    x += size + gap;
    context.fillStyle = color('--ids-text');
    context.fillText(item.label, x, canvas.height / 2);
    x += context.measureText(item.label).width + gap * 2;
  }
}`;
const tokenRedraw = `const canvas = document.querySelector<HTMLCanvasElement>('#status-legend')!;
drawLegend(canvas);

// 테마를 바꾸면 범례를 다시 그립니다.
new MutationObserver(() => drawLegend(canvas)).observe(document.documentElement, {
  attributes: true,
  attributeFilter: ['data-theme'],
});`;
const consumerGuide = "https://github.com/idenflu/idenflu-ui/blob/main/docs/guides/consumer-guide.md";
const firstScreen = `import { Button, TextField } from '@idenflu/idf-ui-react';

export function App() {
  return (
    <form>
      <TextField label="프로젝트 이름" defaultValue="idenflu" />
      <Button type="submit">저장</Button>
    </form>
  );
}`;

const nextSteps = [
  { href: "#/customization", title: "Customization", text: "앱, 영역, 컴포넌트와 내부 요소의 스타일 재정의" },
  { href: "#/foundations/colors", title: "Colors", text: "색상 토큰과 라이트·다크 테마" },
  { href: "#/components/buttons", title: "Button", text: "실행 예제와 속성으로 보는 첫 컴포넌트" },
  { href: "#/patterns/layout", title: "앱 레이아웃", text: "사이드바와 페이지 헤더로 화면 구성" },
  { href: "#/patterns/form/basic", title: "Form", text: "검증과 제출을 포함한 입력 폼" },
];

export function InstallationPage() {
  return (
    <>
      <Section
        id="installation-requirements"
        title="요구 사항"
        description="React 구현은 React 18.3.1 이상 또는 React 19 앱에서 사용합니다."
      >
        <ul className="site-install-notes">
          <li>
            <code>react</code>와 <code>react-dom</code>은 앱에서 설치합니다. 패키지는 두 라이브러리를 peer dependency로 요구합니다.
          </li>
          <li>ESM과 CommonJS를 모두 제공하며 TypeScript 선언이 포함되어 있습니다.</li>
        </ul>
      </Section>
      <Section
        id="installation-registry"
        title="레지스트리 설정"
        description="패키지는 GitHub Packages에 게시합니다. 프로젝트 루트의 .npmrc에 @idenflu 범위의 레지스트리를 지정합니다."
      >
        <CodeBlock code={registry} language="ini" copy aria-label=".npmrc 설정 코드" />
      </Section>
      <Section
        id="installation-auth"
        title="인증"
        description="공개 패키지도 GitHub Packages 인증이 필요합니다. read:packages 권한이 있는 개인 액세스 토큰(classic)으로 로그인합니다."
      >
        <CodeBlock code={login} language="sh" copy aria-label="GitHub Packages 로그인 명령" />
        <ul className="site-install-notes">
          <li>
            Username에는 GitHub 계정명, Password에는 토큰을 입력합니다. Fine-grained 토큰은 이 레지스트리 인증에 사용할 수 없습니다.
          </li>
          <li>
            인증 정보는 개인 <code>~/.npmrc</code>에 저장됩니다. 프로젝트에 공유하는 <code>.npmrc</code>에는 레지스트리 범위만 둡니다.
          </li>
          <li>CI에서는 토큰을 저장소 시크릿에 보관하고 환경 변수로 전달합니다.</li>
          <li>
            토큰과 로그인 방식은 <a href="https://docs.github.com/en/packages/working-with-a-github-packages-registry/working-with-the-npm-registry">GitHub Packages의 npm 레지스트리 안내</a>를 참고합니다.
          </li>
        </ul>
      </Section>
      <Section
        id="installation-ci"
        title="CI와 Docker 인증"
        description="대화형 로그인을 쓸 수 없는 환경에서는 .npmrc가 환경 변수의 토큰을 읽게 합니다. 토큰 값은 파일이나 이미지에 남기지 않습니다."
      >
        <CodeBlock code={ciNpmrc} language="ini" copy aria-label="CI용 .npmrc 설정 코드" />
        <ul className="site-install-notes">
          <li>
            GitHub Actions는 <code>packages: read</code> 권한과 <code>GITHUB_TOKEN</code>으로 설치합니다. 패키지 설정의 Manage Actions access에 저장소를 추가해야 합니다. 다른 조직의 저장소라면 <code>read:packages</code> 토큰을 시크릿으로 전달합니다.
          </li>
        </ul>
        <CodeBlock code={actions} language="yaml" copy aria-label="GitHub Actions 설치 단계" />
        <ul className="site-install-notes">
          <li>
            Docker는 BuildKit 비밀 값으로 토큰을 전달해 이미지 레이어에 남지 않게 합니다. <code>ARG</code>나 <code>ENV</code>로 토큰을 넘기지 않습니다.
          </li>
        </ul>
        <CodeBlock code={docker} language="dockerfile" copy aria-label="Dockerfile 설치 단계" />
        <CodeBlock code={dockerBuild} language="sh" copy aria-label="Docker 빌드 명령" />
      </Section>
      <Section
        id="installation-package"
        title="패키지 설치"
        description="React 구현 패키지를 설치합니다. 아이콘은 같은 패키지의 @idenflu/idf-ui-react/icons 경로에서 가져옵니다."
      >
        <CodeBlock code={install} language="sh" copy aria-label="패키지 설치 명령" />
        <ul className="site-install-notes">
          <li>
            <InstallableVersionNote />
          </li>
        </ul>
      </Section>
      <Section
        id="installation-styles"
        title="스타일 불러오기"
        description="앱 진입점에서 styles.css를 한 번 불러옵니다. 컴포넌트 스타일, 색상·간격 변수, 폰트가 함께 들어 있습니다."
      >
        <CodeBlock code={entry} language="tsx" copy aria-label="앱 진입점 코드" />
        <ul className="site-install-notes">
          <li>
            브라우저 기본 스타일을 정규화하려면 <code>@idenflu/idf-ui-react/normalize.css</code>를 <code>styles.css</code>보다 먼저 불러옵니다. 선택 사항입니다.
          </li>
          <li>
            패키지가 공개하는 CSS는 <code>styles.css</code>와 <code>normalize.css</code>뿐입니다. <code>SearchIcon</code> 같은 개별 아이콘 컴포넌트는 <code>@idenflu/idf-ui-react/icons</code>에서 가져옵니다. 실행 중 이름을 고를 때는 <code>/icons/dynamic</code>의 <code>Icon</code>을, 이름 목록과 타입은 <code>/icons/names</code>에서 가져옵니다.
          </li>
          <li>
            styles.css는 함께 배포하는 폰트 파일을 상대 경로로 참조합니다. Pretendard Variable 글꼴은 패키지 컴포넌트에 적용하며, 앱의 본문 글꼴은 바꾸지 않으므로 앱 텍스트에도 쓰려면 앱 CSS의 <code>body</code>에 <code>font-family: var(--ids-font-family-body)</code>를 지정합니다.
          </li>
          <li>
            앱의 재정의 CSS는 패키지 스타일 다음에 불러옵니다. 공개 CSS 변수와 <code>classNames</code>로 조정하는 방법은 <a href={`${consumerGuide}#테마와-스타일-조정`}>프로젝트 적용 가이드</a>를 참고합니다.
          </li>
        </ul>
      </Section>
      <Section
        id="installation-theme"
        title="테마"
        description='styles.css는 라이트와 다크 테마를 제공합니다. data-theme="dark"를 지정한 요소와 그 하위 요소에 다크 색상을 사용합니다.'
      >
        <ul className="site-install-notes">
          <li>
            <code>&lt;html&gt;</code>에 지정하면 화면 전체, 패널이나 미리보기 영역에 지정하면 그 영역만 다크가 됩니다. 속성이 없거나 다른 값이면 라이트 색상을 사용합니다. 다크 영역 안에 <code>data-theme="light"</code>로 라이트 영역을 다시 두거나 그 반대로 겹치면, 각 컴포넌트는 가장 가까운 <code>data-theme</code>의 색상을 사용합니다.
          </li>
          <li>
            패키지 CSS는 운영체제 설정(<code>prefers-color-scheme</code>)을 직접 따르지 않고 <code>color-scheme</code>도 지정하지 않습니다. 스크롤바와 기본 폼 컨트롤 같은 브라우저 UI가 테마와 맞도록 앱 CSS에서 같은 조건으로 <code>color-scheme</code>을 지정합니다.
          </li>
        </ul>
        <CodeBlock code={colorScheme} language="css" copy aria-label="color-scheme 설정 코드" />
        <ul className="site-install-notes">
          <li>
            첫 화면부터 저장한 테마를 표시하려면 <code>&lt;head&gt;</code>에서 스타일보다 먼저 속성을 지정합니다. React가 렌더링한 뒤 지정하면 라이트 화면이 잠깐 보입니다. 저장한 선택이 없으면 운영체제 설정을 기본값으로 사용하고, <code>colorScheme</code>도 함께 지정해 CSS를 불러오기 전의 빈 화면도 테마 배경을 따르게 합니다.
          </li>
        </ul>
        <CodeBlock code={themeScript} language="html" copy aria-label="테마 초기화 스크립트" />
        <ul className="site-install-notes">
          <li>
            테마를 바꿀 때도 같은 두 값을 갱신하고 선택을 저장합니다. 저장한 선택이 없는 동안 운영체제 설정이 바뀌는 것도 따르려면 <code>matchMedia</code>의 변경을 구독합니다.
          </li>
        </ul>
        <CodeBlock code={themeSwitch} language="ts" copy aria-label="테마 전환 코드" />
        <ul className="site-install-notes">
          <li>
            테마마다 다른 변수 값은 <code>[data-theme="dark"]</code>에 지정합니다. 다크 영역에서 다시 선언해야 하는 변수는 <a href={`${consumerGuide}#다크-영역의-변수`}>프로젝트 적용 가이드의 다크 영역의 변수</a>를 확인합니다.
          </li>
        </ul>
      </Section>
      <Section
        id="installation-tokens"
        title="캔버스와 차트의 토큰"
        description="캔버스나 차트처럼 CSS 변수를 바로 읽기 어려운 코드는 tokens.json에서 styles.css와 같은 색상, 간격, 글자 기본값을 테마별로 읽습니다."
      >
        <ul className="site-install-notes">
          <li>
            <code>@idenflu/idf-ui-react/tokens.json</code>은 토큰을 CSS 변수 이름으로 찾고, 각 토큰의 <code>light</code>와 <code>dark</code>에 테마별 값을 둡니다. 아래 범례는 캔버스가 놓인 영역의 <code>data-theme</code>에 맞는 상태 색과 글자 크기로 그립니다.
          </li>
        </ul>
        <CodeBlock code={tokenLegend} language="tsx" copy aria-label="캔버스 범례 코드" />
        <ul className="site-install-notes">
          <li>
            테마를 바꾸는 코드가 <code>data-theme</code>를 갱신하면 범례도 다시 그립니다.
          </li>
        </ul>
        <CodeBlock code={tokenRedraw} language="ts" copy aria-label="테마 변경 시 다시 그리는 코드" />
        <ul className="site-install-notes">
          <li>
            색상은 <code>#RRGGBB</code> 또는 <code>rgba()</code>, 간격과 글자 크기는 px 숫자, 행간 비율과 굵기는 단위 없는 숫자, 글꼴은 CSS 글꼴 목록입니다. rem 값은 브라우저 기본 글자 크기 16px로 계산합니다.
          </li>
          <li>
            값은 styles.css의 기본값입니다. 앱에서 토큰이나 그 토큰의 <code>references</code>에 있는 토큰을 재정의했다면 그리는 코드에도 같은 값을 적용합니다.
          </li>
          <li>
            Node의 ESM에서는 <code>with {"{ type: 'json' }"}</code>를 붙이고, TypeScript는 <code>resolveJsonModule</code>을 켭니다. JSON은 이 파일을 불러온 코드의 번들에만 포함되고 컴포넌트만 사용하는 앱에는 들어가지 않습니다.
          </li>
          <li>
            파일 구조, 단위와 계산식 표현은 <a href={`${consumerGuide}#캔버스와-차트에서-토큰-읽기`}>프로젝트 적용 가이드의 캔버스와 차트에서 토큰 읽기</a>에 있습니다.
          </li>
        </ul>
      </Section>
      <Section
        id="installation-frameworks"
        title="Next.js와 서버 렌더링"
        description="컴포넌트는 서버에서 렌더링한 뒤 브라우저에서 hydrate할 수 있습니다. 패키지 진입점에 'use client'가 있어 App Router의 서버 컴포넌트에서도 가져올 수 있습니다."
      >
        <CodeBlock code={nextLayout} language="tsx" copy aria-label="Next.js 루트 레이아웃 코드" />
        <ul className="site-install-notes">
          <li>
            <code>styles.css</code>는 루트 레이아웃에서 한 번만 불러옵니다. Vite는 위 진입점 예제처럼 <code>main.tsx</code>에서 불러옵니다.
          </li>
          <li>
            테마는 서버 HTML의 <code>&lt;html data-theme&gt;</code>에 바로 지정해야 첫 화면이 다른 테마로 깜빡이지 않습니다. 사용자가 고른 테마를 브라우저에만 저장한다면 <a href="#/installation?section=installation-theme-title">테마</a>의 초기화 스크립트를 <code>&lt;head&gt;</code>에 두고 <code>&lt;html&gt;</code>에 <code>suppressHydrationWarning</code>을 둡니다.
          </li>
        </ul>
      </Section>
      <Section
        id="installation-providers"
        title="Provider 설정"
        description="LocaleProvider는 컴포넌트 내장 문구와 날짜 표시 언어를, ToastProvider는 useToast로 띄우는 알림 영역을 제공합니다. LocaleProvider를 생략하면 한국어 문구를 사용합니다. useToast는 ToastProvider 안에서만 호출할 수 있으므로 알림을 띄우는 범위를 감쌉니다."
      >
        <CodeBlock code={providers} language="tsx" copy aria-label="Provider 설정 코드" />
        <ul className="site-install-notes">
          <li>
            바꿀 문구만 <code>messages</code>로 전달할 수 있습니다. 문구 그룹과 우선순위는 <a href="#/components/date-picker">DatePicker 문서의 언어 설정</a>을 참고합니다.
          </li>
        </ul>
      </Section>
      <Section
        id="installation-migration"
        title="버전 업데이트와 @idenflu/mono-react 전환"
        description="업데이트하기 전에 변경 이력에서 현재 버전 이후의 호환성 변경을 확인합니다."
      >
        <ul className="site-install-notes">
          <li>
            버전별 추가·수정과 호환성 변경은 <a href={changelogUrl}>변경 이력</a>과 <a href="https://github.com/idenflu/idenflu-ui/releases">Releases</a>에 있습니다. 호환성 변경 항목에는 앱에서 할 일이 함께 적혀 있습니다.
          </li>
          <li>
            GridItem을 쓰는 화면은 <a href="https://github.com/idenflu/idenflu-ui/blob/main/docs/migrations/grid.md">단일 Grid API로 전환하기</a>, 이전 CSS 변수 이름은 <a href="https://github.com/idenflu/idenflu-ui/blob/main/docs/migrations/css-variables.md">CSS 변수 전환</a>을 참고합니다.
          </li>
          <li>
            0.16.1까지 <code>@idenflu/mono-react</code>로 게시한 패키지는 0.17.0부터 <code>@idenflu/idf-ui-react</code>로 게시합니다. import와 CSS 경로의 패키지 이름만 바꾸며, 전환 명령은 <a href="https://github.com/idenflu/idenflu-ui/tree/main/packages/react#idenflumono-react에서-전환">패키지 README</a>에 있습니다.
          </li>
        </ul>
      </Section>
      <Section
        id="installation-first-screen"
        title="첫 화면 만들기"
        description="공개 경로에서 컴포넌트를 가져와 렌더링합니다."
      >
        <CodeBlock code={firstScreen} language="tsx" copy aria-label="첫 화면 코드" />
      </Section>
      <Section
        id="installation-next"
        title="다음 단계"
        description="기초 스타일과 컴포넌트, 화면 패턴 순서로 살펴보세요."
      >
        <ul className="site-install-next">
          {nextSteps.map((item) => (
            <li key={item.href}>
              <a href={item.href}>{item.title}</a>
              <span>{item.text}</span>
            </li>
          ))}
        </ul>
      </Section>
    </>
  );
}
