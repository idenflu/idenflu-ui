import * as React from "react";
import { Button, ColorPicker } from "@idenflu/idf-ui-react";
import { createThemeCss } from "@idenflu/idf-ui-react/theme";
import { ExampleSource } from "../../../components/ExampleSource";
import { ExampleFrame } from "../../../components/ExampleFrame";
import { Section } from "../../../components/Section";
import { APIReference, KeyboardReference } from "./api-reference";

const namedColors = [
  { value: "#1f6feb", label: "파랑" },
  { value: "#0f766e", label: "청록" },
  { value: "#15803d", label: "초록" },
  { value: "#b45309", label: "호박" },
  { value: "#b91c1c", label: "빨강" },
  { value: "#7c3aed", label: "보라" },
];

function BasicDemo() {
  const [color, setColor] = React.useState("#1f6feb");
  return (
    <div className="site-stack" style={{ maxWidth: "20rem" }}>
      <ColorPicker
        label="분류 색"
        value={color}
        onValueChange={setColor}
        palette={namedColors}
        helperText="추천 색을 고르거나 #RRGGBB 코드를 입력합니다."
      />
      <p role="status" className="component-helper">
        확정값: {color || "없음"}
      </p>
    </div>
  );
}

const recentKey = "idf-docs-recent-colors";

function RecentDemo() {
  const [recent, setRecent] = React.useState<string[]>([]);
  React.useEffect(() => {
    try {
      const stored: unknown = JSON.parse(localStorage.getItem(recentKey) ?? "[]");
      if (Array.isArray(stored)) setRecent(stored.filter((item) => typeof item === "string"));
    } catch {
      // 저장소를 쓸 수 없으면 이번 화면에서만 기억합니다.
    }
  }, []);
  const remember = (colors: string[]) => {
    setRecent(colors);
    try {
      localStorage.setItem(recentKey, JSON.stringify(colors));
    } catch {
      // 저장소를 쓸 수 없으면 이번 화면에서만 기억합니다.
    }
  };
  return (
    <div className="site-stack" style={{ maxWidth: "20rem" }}>
      <ColorPicker
        label="차트 계열 색"
        defaultValue="#0f766e"
        palette={namedColors}
        recentColors={recent}
        onRecentColorsChange={remember}
        maxRecentColors={4}
      />
      <Button variant="outline" color="secondary" size="sm" onClick={() => remember([])}>
        최근 색 비우기
      </Button>
    </div>
  );
}

function AlphaDemo() {
  const [color, setColor] = React.useState("#1f6feb80");
  return (
    <div className="site-stack" style={{ maxWidth: "20rem" }}>
      <ColorPicker label="강조 영역 색" alpha value={color} onValueChange={setColor} />
      <p role="status" className="component-helper">
        확정값: {color || "없음"}
      </p>
    </div>
  );
}

function FormDemo() {
  const [submitted, setSubmitted] = React.useState("");
  return (
    <form
      className="site-stack"
      style={{ maxWidth: "20rem" }}
      aria-label="라벨 색 저장"
      onSubmit={(event) => {
        event.preventDefault();
        setSubmitted(String(new FormData(event.currentTarget).get("labelColor")));
      }}
      onReset={() => setSubmitted("")}
    >
      <ColorPicker label="라벨 색" name="labelColor" required defaultValue="#b45309" />
      <div className="site-row">
        <Button type="submit">저장</Button>
        <Button type="reset" variant="outline" color="secondary">
          초기화
        </Button>
      </div>
      <p role="status" className="component-helper">
        {submitted && `제출값: ${submitted}`}
      </p>
    </form>
  );
}

function StateDemo() {
  return (
    <div className="site-stack" style={{ maxWidth: "20rem" }}>
      <ColorPicker label="읽기 전용 색" readOnly defaultValue="#15803d" />
      <ColorPicker label="비활성 색" disabled defaultValue="#475569" />
      <ColorPicker label="외부 오류가 있는 색" defaultValue="#b91c1c" error="다른 분류에서 사용 중인 색입니다." />
    </div>
  );
}

function ThemeDemo() {
  const [color, setColor] = React.useState("#7c3aed");
  const primary = color || "#7c3aed";
  const { css, warnings } = createThemeCss({
    name: "color-picker-sample",
    common: { "--ids-primary": primary },
  });
  return (
    <div className="site-stack" style={{ maxWidth: "20rem" }}>
      <ColorPicker label="브랜드 색" value={color} onValueChange={setColor} />
      <style>{css}</style>
      <div className="site-row" data-brand="color-picker-sample">
        <Button>미리보기</Button>
        <Button variant="soft">보조 동작</Button>
      </div>
      {warnings.length > 0 && (
        <p className="component-helper">대비가 낮은 조합이 있습니다. 더 어둡거나 밝은 색을 고르세요.</p>
      )}
    </div>
  );
}

export function ColorPickerPage() {
  return (
    <>
      <Section
        id="color-picker-basic"
        title="기본 사용"
        description="코드를 직접 입력하거나 오른쪽 버튼을 눌러 추천 색과 최근 색에서 고릅니다. 두 방법 모두 같은 값과 미리보기를 바꿉니다."
      >
        <ExampleSource id="color-picker-basic-code" code={basicCode}>
          <BasicDemo />
        </ExampleSource>
      </Section>
      <Section
        id="color-picker-usage-guide"
        numbered={false}
        title="사용 기준"
        description="브랜드, 분류, 차트 계열처럼 정확한 색상값을 저장해야 할 때 사용합니다."
      >
        <ul>
          <li>고를 색이 몇 개로 정해져 있고 코드 입력이 필요 없으면 RadioGroup이나 Select를 사용합니다.</li>
          <li>추천 색은 업무에서 의미가 있는 색으로 줄이고 label로 이름을 붙입니다. 색만으로 의미를 전달하지 않습니다.</li>
          <li>투명도가 저장 형식에 필요할 때만 alpha를 켭니다. 켜면 모든 값이 8자리가 됩니다.</li>
          <li>최근 색은 확정한 값만 담습니다. 사용자·프로젝트처럼 어느 범위로 보관할지는 앱에서 정합니다.</li>
          <li>색상 평면이나 화면에서 색 추출은 제공하지 않습니다. 임의의 색은 HEX 코드로 입력합니다.</li>
        </ul>
      </Section>
      <Section
        id="color-picker-recent"
        title="최근 색"
        description="recentColors와 onRecentColorsChange로 최근 색을 앱에 보관합니다. 이 예제는 브라우저에 4개까지 저장합니다."
      >
        <ExampleFrame label="최근 색 코드" language="tsx" code={recentCode}>
          <RecentDemo />
        </ExampleFrame>
      </Section>
      <Section
        id="color-picker-alpha"
        title="투명도"
        description="alpha를 켜면 팝업에 불투명도 조절을 표시합니다. 추천 색을 고르면 현재 불투명도를 유지합니다."
      >
        <ExampleFrame label="투명도 코드" language="tsx" code={alphaCode}>
          <AlphaDemo />
        </ExampleFrame>
      </Section>
      <Section
        id="color-picker-form"
        title="폼 제출과 초기화"
        description="name을 지정하면 확정한 색만 제출합니다. 초기화하면 defaultValue로 돌아가고 최근 색은 남습니다."
      >
        <ExampleFrame label="폼 제출 코드" language="tsx" code={formCode}>
          <FormDemo />
        </ExampleFrame>
      </Section>
      <Section
        id="color-picker-states"
        title="읽기 전용, 비활성과 오류"
        description="읽기 전용 값은 초점을 받고 제출하며, 비활성 값은 제출하지 않습니다. 둘 다 색상 목록을 열 수 없습니다."
      >
        <ExampleFrame label="상태 코드" language="tsx" code={stateCode}>
          <StateDemo />
        </ExampleFrame>
      </Section>
      <Section
        id="color-picker-theme"
        title="테마 색에 적용"
        description="불투명 모드의 값은 createThemeCss와 Theme editor가 받는 #rrggbb 형식이어서 변환 없이 브랜드 색에 사용할 수 있습니다. 투명도 값은 테마 색에 사용할 수 없습니다."
      >
        <ExampleFrame label="테마 색 적용 코드" language="tsx" code={themeCode}>
          <ThemeDemo />
        </ExampleFrame>
      </Section>
      <APIReference />
      <KeyboardReference />
    </>
  );
}

const basicCode = `import { useState } from 'react';
import { ColorPicker } from '@idenflu/idf-ui-react';
import '@idenflu/idf-ui-react/styles.css';

const colors = [
  { value: '#1f6feb', label: '파랑' },
  { value: '#0f766e', label: '청록' },
  { value: '#b91c1c', label: '빨강' },
];

export function CategoryColor() {
  const [color, setColor] = useState('#1f6feb');
  return (
    <ColorPicker
      label="분류 색"
      value={color}
      onValueChange={setColor}
      palette={colors}
      helperText="추천 색을 고르거나 #RRGGBB 코드를 입력합니다."
    />
  );
}`;

const recentCode = `import { ColorPicker } from '@idenflu/idf-ui-react';
import '@idenflu/idf-ui-react/styles.css';

export function SeriesColor({ recent, saveRecent }: {
  recent: string[];
  saveRecent: (colors: string[]) => void;
}) {
  return (
    <ColorPicker
      label="차트 계열 색"
      defaultValue="#0f766e"
      recentColors={recent}
      onRecentColorsChange={saveRecent}
      maxRecentColors={4}
    />
  );
}`;

const alphaCode = `import { useState } from 'react';
import { ColorPicker } from '@idenflu/idf-ui-react';
import '@idenflu/idf-ui-react/styles.css';

export function HighlightColor() {
  const [color, setColor] = useState('#1f6feb80');
  return <ColorPicker label="강조 영역 색" alpha value={color} onValueChange={setColor} />;
}`;

const formCode = `import { Button, ColorPicker } from '@idenflu/idf-ui-react';
import '@idenflu/idf-ui-react/styles.css';

export function LabelColorForm({ save }: { save: (color: string) => void }) {
  return (
    <form onSubmit={event => {
      event.preventDefault();
      save(String(new FormData(event.currentTarget).get('labelColor')));
    }}>
      <ColorPicker label="라벨 색" name="labelColor" required defaultValue="#b45309" />
      <Button type="submit">저장</Button>
      <Button type="reset" variant="outline" color="secondary">초기화</Button>
    </form>
  );
}`;

const stateCode = `import { ColorPicker } from '@idenflu/idf-ui-react';
import '@idenflu/idf-ui-react/styles.css';

export function ColorStates() {
  return <>
    <ColorPicker label="읽기 전용 색" readOnly defaultValue="#15803d" />
    <ColorPicker label="비활성 색" disabled defaultValue="#475569" />
    <ColorPicker label="분류 색" defaultValue="#b91c1c" error="다른 분류에서 사용 중인 색입니다." />
  </>;
}`;

const themeCode = `import { useState } from 'react';
import { Button, ColorPicker } from '@idenflu/idf-ui-react';
import { createThemeCss } from '@idenflu/idf-ui-react/theme';
import '@idenflu/idf-ui-react/styles.css';

export function BrandColor() {
  const [color, setColor] = useState('#7c3aed');
  // 값을 비운 동안에는 마지막에 쓰던 기본색을 적용합니다.
  const { css, warnings } = createThemeCss({ name: 'sample', common: { '--ids-primary': color || '#7c3aed' } });
  return <>
    <ColorPicker label="브랜드 색" value={color} onValueChange={setColor} />
    <style>{css}</style>
    <div data-brand="sample"><Button>미리보기</Button></div>
    {warnings.length > 0 && <p>대비가 낮은 조합이 있습니다.</p>}
  </>;
}`;
