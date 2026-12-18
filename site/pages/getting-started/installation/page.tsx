import { CodeBlock } from "@idenflu/idf-ui-react";
import { Section } from "../../../components/Section";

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
const themeScript = `<script>
  try {
    const theme = localStorage.getItem('theme');
    if (theme === 'light' || theme === 'dark') document.documentElement.dataset.theme = theme;
  } catch {}
</script>`;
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
  { href: "#/foundations/colors", title: "Colors", text: "색상 토큰과 라이트·다크 테마" },
  { href: "#/components/buttons", title: "Buttons", text: "실행 예제와 속성으로 보는 첫 컴포넌트" },
  { href: "#/patterns/layout", title: "Layout", text: "사이드바와 페이지 헤더로 화면 구성" },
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
            다크 테마는 문서 루트나 다크로 표시할 영역에 <code>data-theme="dark"</code>를 지정합니다. 패키지 CSS는 <code>color-scheme</code>을 지정하지 않으므로 스크롤바와 기본 폼 컨트롤도 맞추려면 앱 CSS에서 <code>[data-theme="dark"]</code>에 <code>color-scheme: dark</code>를 지정합니다. 앱의 재정의 CSS는 패키지 스타일 다음에 불러옵니다.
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
            테마는 서버 HTML의 <code>&lt;html data-theme&gt;</code>에 바로 지정해야 첫 화면이 다른 테마로 깜빡이지 않습니다. 사용자가 고른 테마를 브라우저에만 저장한다면 <code>&lt;head&gt;</code>의 인라인 스크립트로 그리기 전에 지정하고 <code>&lt;html&gt;</code>에 <code>suppressHydrationWarning</code>을 둡니다.
          </li>
        </ul>
        <CodeBlock code={themeScript} language="html" copy aria-label="테마 초기화 스크립트" />
      </Section>
      <Section
        id="installation-providers"
        title="Provider 설정"
        description="LocaleProvider는 컴포넌트 내장 문구와 날짜 표시 언어를, ToastProvider는 useToast로 띄우는 알림 영역을 제공합니다. 둘 다 필요한 범위에만 두면 되며 생략하면 한국어 문구를 사용합니다."
      >
        <CodeBlock code={providers} language="tsx" copy aria-label="Provider 설정 코드" />
        <ul className="site-install-notes">
          <li>
            바꿀 문구만 <code>messages</code>로 전달할 수 있습니다. 문구 그룹과 우선순위는 <a href="#/components/date-picker">Date picker 문서의 언어 설정</a>을 참고합니다.
          </li>
        </ul>
      </Section>
      <Section
        id="installation-migration"
        title="@idenflu/mono-react에서 전환"
        description="0.16.1까지 @idenflu/mono-react로 게시한 패키지는 0.17.0부터 @idenflu/idf-ui-react로 게시합니다. import와 CSS 경로의 패키지 이름만 바꿉니다."
      >
        <ul className="site-install-notes">
          <li>
            전환 명령과 변경 예시는 <a href="https://github.com/idenflu/idenflu-ui/tree/main/packages/react#idenflumono-react에서-전환">패키지 README의 전환 안내</a>에 있습니다.
          </li>
          <li>
            버전별 변경 내용은 <a href="https://github.com/idenflu/idenflu-ui/blob/main/CHANGELOG.md">변경 이력</a>과 <a href="https://github.com/idenflu/idenflu-ui/releases">Releases</a>에서 확인합니다.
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
