import * as React from "react";
import { Button, CodeBlock, CodeBlockHighlightContext, Grid, Select, type CodeBlockHighlight } from "@idenflu/idf-ui-react";
import { CodeHighlightSelect } from "../../../components/CodeHighlightSelect";
import { ExampleFrame } from "../../../components/ExampleFrame";
import { Section } from "../../../components/Section";
import { languageExamples } from "./language-examples";

export function HighlightDemo() {
  const [language, setLanguage] = React.useState("tsx");
  const [override, setOverride] = React.useState<CodeBlockHighlight>();
  const inherited = React.useContext(CodeBlockHighlightContext);
  const highlight = override ?? inherited;
  const example = languageExamples.find(item => item.value === language)!;
  const prop = highlight === false ? "{false}" : `"${highlight}"`;
  const usage = `<CodeBlock language="${example.label}" filename="${example.filename}" highlight=${prop} code={source} copy wrap />`;

  return (
    <Section id="code-block-highlight" numbered={false} title="구문 강조"
      description="27개 언어와 형식에서 키워드, 문자열, 숫자, 주석을 구분합니다. 문서 전체의 스타일은 화면 조정에서 변경할 수 있습니다.">
      <ExampleFrame
        language="tsx"
        label="구문 강조 사용 코드"
        code={`import { CodeBlock } from '@idenflu/idf-ui-react';

// source에 표시할 코드 문자열을 넣습니다.
${usage}`}
      >
        <Grid container columns={{ xs: 1, sm: 2 }} gap={12}>
          <Select label="예제 언어" options={languageExamples} value={language} onValueChange={setLanguage} />
          <CodeHighlightSelect label="예제 스타일" value={highlight} onChange={setOverride} />
        </Grid>
        <div className="site-row">
          <code>{usage}</code>
          {override !== undefined && (
            <Button variant="ghost" color="secondary" size="sm" onClick={() => setOverride(undefined)}>
              문서 설정 따르기
            </Button>
          )}
        </div>
        <CodeBlock language={example.label} filename={example.filename} highlight={highlight} code={example.code} copy wrap aria-label="구문 강조 예제" />
      </ExampleFrame>
      <p className="site-caption">
        Default는 키워드를 파란색, 함수와 태그 이름을 보라색, 문자열을 초록색, 주석을 회색 기울임꼴로 표시합니다.
        Subtle은 채도를 낮추고, Vivid는 키워드와 함수 이름을 굵고 선명하게 표시합니다.
        끄기를 선택하거나 지원하지 않는 언어를 지정하면 단색으로 표시합니다.
      </p>
    </Section>
  );
}
