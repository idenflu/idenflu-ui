import * as React from "react";
import { Chip } from "@idenflu/idf-ui-react";
import { usePreferences } from "../../../controls";
import { documentHref } from "../../../document-routes";
import { packageVersionLabel } from "../../../published-version";
import { templates } from "../../../templates/catalog";
import overview from "../../../dist/design-principles.json";
import { InterfaceLayers, PrincipleMark } from "./illustrations";
import { LiveScreen } from "./live-screen";

const frameworks = [
  { name: "React", package: "@idenflu/idf-ui-react" },
  { name: "Vue" },
];

export function OverviewPage() {
  const values = usePreferences();
  const [primary, setPrimary] = React.useState("");
  React.useEffect(() => {
    const root = document.documentElement;
    const update = () =>
      setPrimary(
        getComputedStyle(root)
          .getPropertyValue("--ids-primary")
          .trim()
          .toUpperCase()
      );
    const observer = new MutationObserver(update);
    observer.observe(root, {
      attributes: true,
      attributeFilter: ["data-theme", "style"],
    });
    update();
    return () => observer.disconnect();
  }, []);
  const settings: Record<string, React.ReactNode> = {
    Primary: <><span className="inline-color" aria-hidden="true" />{primary}</>,
    Typography: `${values.fontSize}px / ${values.lineHeight}px`,
    "Control height": `${values.controlHeight}px`,
    "Corner radius": `${values.radius}px`,
  };

  return (
    <>
      <section className="hero" aria-labelledby="page-title">
        <div>
          <p className="eyebrow" lang="en">Design philosophy</p>
          <h1 id="page-title" tabIndex={-1} lang="en">{overview.title}</h1>
          <p className="hero-motto">{overview.motto}</p>
          <p className="hero-description">{overview.description}</p>
        </div>
        <InterfaceLayers />
      </section>

      <LiveScreen />

      <section className="overview-principles" aria-labelledby="overview-principles-title">
        <h2 id="overview-principles-title">{overview.principles.title}</h2>
        <ul>
          {overview.principles.items.map(({ name, term, body }) => (
            <li key={term}>
              <PrincipleMark term={term} />
              <h3>{name} <span lang="en">{term}</span></h3>
              <p>{body}</p>
            </li>
          ))}
        </ul>
      </section>

      <section className="overview-foundations" aria-labelledby="overview-foundations-title">
        <h2 id="overview-foundations-title">{overview.foundations.title}</h2>
        <dl className="overview-facts">
          {overview.foundations.items.map(({ name, term, body }) => (
            <div key={term}>
              <dt>{name}</dt>
              <dd>{body}</dd>
              <dd className="overview-value">
                <span>현재 설정</span>
                <strong>{settings[term]}</strong>
              </dd>
            </div>
          ))}
        </dl>
      </section>

      <section className="overview-start" aria-labelledby="overview-start-title">
        <h2 id="overview-start-title">문서 둘러보기</h2>
        <div className="overview-links">
          <a href="#/foundations/colors">
            <span>01 / Foundations</span>
            <h3>기초 스타일</h3>
            <p>색상, 타이포그래피와 인터랙션의 기본 규칙.</p>
          </a>
          <a href="#/components/buttons">
            <span>02 / Components</span>
            <h3>컴포넌트</h3>
            <p>버튼부터 테이블까지, 직접 사용해보는 기본 요소.</p>
          </a>
          <a href="#/patterns/overview">
            <span>03 / Patterns</span>
            <h3>패턴</h3>
            <p>조회와 수정, 일괄 처리, 등록과 저장 등 업무별 화면 예제.</p>
          </a>
          <a href="#/templates">
            <span>04 / Templates</span>
            <h3>템플릿</h3>
            <p>실행해 보고 프로젝트로 내려받는 업무 화면 {templates.length}종.</p>
          </a>
        </div>
      </section>
      <section
        className="overview-frameworks"
        aria-labelledby="overview-frameworks-title"
      >
        <h2 id="overview-frameworks-title">프레임워크별 구현</h2>
        <p>
          같은 디자인 기준을 프레임워크마다 별도 패키지로 제공합니다. 이 문서의
          예제와 API는 React 구현을 기준으로 합니다.
        </p>
        <ul className="overview-framework-list">
          {frameworks.map((framework) => (
            <li key={framework.name}>
              <strong>{framework.name}</strong>
              <span className="overview-framework-package">
                {framework.package && <code>{framework.package}</code>}
              </span>
              <span className="overview-framework-status">
                {framework.package ? (
                  <>
                    <Chip color="success">사용 가능</Chip>
                    <span>{packageVersionLabel}</span>
                  </>
                ) : (
                  <Chip>준비 중</Chip>
                )}
              </span>
              {framework.package && (
                <a className="overview-framework-link" href={documentHref("installation")}>
                  설치 안내
                </a>
              )}
            </li>
          ))}
        </ul>
      </section>
    </>
  );
}
