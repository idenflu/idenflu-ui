import { ExampleSource } from "../../../components/ExampleSource";
import { CodeBlock } from '@idenflu/idf-ui-react';
import { ExampleFrame } from "../../../components/ExampleFrame";
import { Section } from '../../../components/Section';
import { APIReference, KeyboardReference } from "./api-reference";
import { HighlightDemo } from "./highlight-demo";

const payload = '{"targets":{"audit.history.cleanup":{"contextPath":"platform.audit","retentionDays":1,"description":"Remove audit history entries after the configured retention period."}},"id":9007199254740993}';
const longPath = '{"path":"platform.audit.history.cleanup.scheduled.retentionPolicy"}';
const settings = '<settings><audit><retentionDays>1</retentionDays></audit></settings>';

export const codeBlockUsage = `import { CodeBlock } from '@idenflu/idf-ui-react';
import '@idenflu/idf-ui-react/styles.css';

export function CodeBlockExample() {
  return <CodeBlock
    code={${JSON.stringify(payload)}}
    language="json"
    format="pretty"
    indentSize={4}
    copy
    maxHeight={160}
    aria-label="스케줄 Payload JSON"
  />;
}`;

const wrapUsage = `import { CodeBlock } from '@idenflu/idf-ui-react';

const longPath = ${JSON.stringify(longPath)};

export function WrappedJsonExample() {
  return (
    <CodeBlock code={longPath} language="json" format="pretty" wrap
               aria-label="긴 경로 JSON" />
  );
}`;

const xmlUsage = `import { CodeBlock } from '@idenflu/idf-ui-react';

const settings = ${JSON.stringify(settings)};

export function XmlExample() {
  return <CodeBlock code={settings} language="xml" format="pretty" wrap />;
}`;

export function CodeBlockDemos() {
  return <>
    <HighlightDemo />
    <Section id="code-block-usage-guide" numbered={false} title="사용 기준"
      description="사용자가 읽거나 복사할 코드와 구조화된 데이터를 표시할 때 CodeBlock을 사용합니다.">
      <ul>
        <li><code>filename</code>에 파일명을 지정하면 머리글에 표시합니다. 파일명을 생략하면 언어 이름이 표시됩니다.</li>
        <li>문장 안의 짧은 이름이나 값은 <code>code</code> 요소로 표시합니다.</li>
        <li>사용자가 수정할 값은 TextArea로 입력받습니다. CodeBlock은 읽기 전용입니다.</li>
        <li>사용자가 붙여 넣어 쓸 코드에만 <code>copy</code>를 지정합니다.</li>
        <li>긴 본문은 <code>maxHeight</code>로 높이를 제한합니다. 좁은 화면에서 가로 스크롤 없이 읽어야 하면 <code>wrap</code>을 지정합니다.</li>
      </ul>
    </Section>
    <Section title="JSON 포맷팅" description="공백 4칸으로 들여씁니다. 본문 높이가 160px을 넘으면 본문 안에서 스크롤합니다.">
      <ExampleSource id="doc-components-code-block-section-5" code={codeBlockUsage}>
        <CodeBlock code={payload} language="json" format="pretty" indentSize={4} copy maxHeight={160} aria-label="스케줄 Payload JSON" />
      </ExampleSource>
    </Section>
    <Section title="긴 JSON 줄바꿈" description="wrap을 켜면 공백이 없는 긴 문자열도 본문 너비에 맞춰 줄바꿈됩니다.">
      <ExampleFrame code={wrapUsage} language="tsx" label="긴 JSON 줄바꿈 예제 코드">
        <CodeBlock code={longPath} language="json" format="pretty" wrap aria-label="긴 경로 JSON" />
      </ExampleFrame>
    </Section>
    <Section title="XML 포맷팅" description="기본 들여쓰기는 공백 2칸입니다. wrap을 켜면 긴 줄을 본문 너비에 맞춰 표시합니다.">
      <ExampleFrame code={xmlUsage} language="tsx" label="XML 포맷팅 예제 코드">
        <CodeBlock code={settings} language="xml" format="pretty" wrap />
      </ExampleFrame>
    </Section>
    <Section title="포맷팅 동작">
      <ul>
        <li><code>format="none"</code>이 기본값이며 원문을 표시합니다.</li>
        <li><code>format="pretty"</code>는 JSON과 XML을 정리합니다. 지원하지 않는 언어, 잘못된 입력, DOCTYPE이 있는 XML은 원문으로 표시합니다.</li>
        <li><code>indentSize={'{0}'}</code>은 줄바꿈만 적용합니다.</li>
        <li><code>copy</code>를 켜면 오른쪽 상단 버튼으로 화면에 표시된 코드를 복사할 수 있습니다. 기본값은 <code>false</code>입니다.</li>
      </ul>
    </Section>
    <APIReference />
    <KeyboardReference />
  </>;
}
