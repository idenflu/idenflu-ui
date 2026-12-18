import { CodeBlock } from "@idenflu/idf-ui-react";
import { Section } from "../../../components/Section";

const registry = "@idenflu:registry=https://npm.pkg.github.com";
const login = "npm login --scope=@idenflu --registry=https://npm.pkg.github.com --auth-type=legacy";
const install = "npm install @idenflu/idf-ui-react";
const entry = `import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import '@idenflu/idf-ui-react/styles.css';
import { App } from './App';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);`;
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
            다크 테마는 문서 루트에 <code>data-theme="dark"</code>를 지정합니다. 패키지 CSS는 <code>color-scheme</code>을 지정하지 않으므로 스크롤바와 기본 폼 컨트롤도 맞추려면 앱 CSS에서 <code>:root[data-theme="dark"]</code>에 <code>color-scheme: dark</code>를 지정합니다. 앱의 재정의 CSS는 패키지 스타일 다음에 불러옵니다.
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
