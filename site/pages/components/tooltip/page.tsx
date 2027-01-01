import { ExampleSource } from "../../../components/ExampleSource";
import { Grid, Button, IconButton, Tooltip } from "@idenflu/idf-ui-react";
import { SettingsIcon } from "@idenflu/idf-ui-react/icons";
import { Section } from "../../../components/Section";
import { APIReference, KeyboardReference } from "./api-reference";

export function TooltipDemos() {
  return (
    <>
      <Section
        title="기본 툴팁"
        description="버튼에 마우스를 올리거나 키보드로 포커스하면 보조 설명을 표시합니다. 버튼을 실행하거나 Escape 키를 누르면 닫힙니다."
      >
        <ExampleSource id="doc-components-tooltip-section-2" code={usage}>
          <Grid
            container
            columns={{ xs: 1, sm: 2 }}
            rowGap={24}
            columnGap={32}
            alignItems="start"
            className="site-field-grid"
          >
            <div className="site-example">
              <h3 className="site-example-title">텍스트 버튼</h3>
              <div className="site-row">
                <Tooltip content="프로젝트를 구분할 수 있는 이름입니다.">
                  <Button variant="outline">프로젝트 이름</Button>
                </Tooltip>
              </div>
            </div>
            <div className="site-example">
              <h3 className="site-example-title">아이콘 버튼</h3>
              <div className="site-row">
                <Tooltip content="화면에 표시할 항목을 설정합니다.">
                  <IconButton
                    type="button"
                    label="표시 설정 도움말"
                  >
                    <SettingsIcon />
                  </IconButton>
                </Tooltip>
              </div>
            </div>
            <div className="site-example">
              <h3 className="site-example-title">표시·숨김 지연</h3>
              <div className="site-row">
                <Tooltip
                  content="잠시 후 표시되고 숨겨집니다."
                  enterDelay={500}
                  leaveDelay={500}
                >
                  <Button variant="outline">지연 툴팁</Button>
                </Tooltip>
              </div>
            </div>
            <div className="site-example">
              <h3 className="site-example-title">배치 방향</h3>
              <div className="site-row">
                {([
                  ["top", "위"],
                  ["bottom", "아래"],
                  ["left", "왼쪽"],
                  ["right", "오른쪽"],
                ] as const).map(([placement, label]) => (
                  <Tooltip key={placement} placement={placement} content={`${label}에 표시되는 툴팁`}>
                    <Button variant="outline">{label}</Button>
                  </Tooltip>
                ))}
              </div>
            </div>
          </Grid>
        </ExampleSource>
        <p className="site-caption">
          필수 설명과 오류 안내는 툴팁 안에만 넣지 않습니다.
        </p>
      </Section>
      <Section
        id="tooltip-usage-guide"
        numbered={false}
        title="사용 기준"
        description="포인터를 올리거나 포커스한 요소를 짧게 보충 설명할 때 Tooltip을 사용합니다. 설명은 트리거의 접근 가능한 설명으로 연결됩니다."
      >
        <ul>
          <li>아이콘만 있는 버튼에는 IconButton의 label로 이름을 지정하고, 값 없이 tooltip을 추가해 같은 이름을 표시합니다.</li>
          <li>버튼, 링크, 입력처럼 조작할 내용이 필요하면 <a className="foundation-token-link" href="#/components/popover">Popover</a>를 사용합니다. Tooltip 내용에는 키보드로 이동할 수 없습니다.</li>
          <li>필수 설명과 오류 안내는 툴팁에만 두지 않고 필드의 helperText나 error로 화면에 표시합니다.</li>
        </ul>
      </Section>
      <APIReference />
      <KeyboardReference />
    </>
  );
}

const usage = `import { Button, IconButton, Tooltip } from '@idenflu/idf-ui-react';
import { SettingsIcon } from '@idenflu/idf-ui-react/icons';

const placements = [['top', '위'], ['bottom', '아래'], ['left', '왼쪽'], ['right', '오른쪽']] as const;

export function TooltipExample() {
  return <>
    <Tooltip content="프로젝트를 구분할 수 있는 이름입니다.">
      <Button variant="outline">프로젝트 이름</Button>
    </Tooltip>
    {/* 아이콘 버튼의 이름은 label로 지정하고, 툴팁은 보조 설명으로 연결합니다. */}
    <Tooltip content="화면에 표시할 항목을 설정합니다.">
      <IconButton type="button" label="표시 설정 도움말"><SettingsIcon /></IconButton>
    </Tooltip>
    <Tooltip content="잠시 후 표시되고 숨겨집니다." enterDelay={500} leaveDelay={500}>
      <Button variant="outline">지연 툴팁</Button>
    </Tooltip>
    {placements.map(([placement, label]) => (
      <Tooltip key={placement} placement={placement} content={\`\${label}에 표시되는 툴팁\`}>
        <Button variant="outline">{label}</Button>
      </Tooltip>
    ))}
  </>;
}`;
