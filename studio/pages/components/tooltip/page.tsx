import { ExampleSource } from "../../../components/ExampleSource";
import { Grid, Button, Icon, IconButton, Tooltip } from "@idenflu/idf-ui-react";
import { Section } from "../../../components/Section";
import { APIReference } from "./api-reference";

export function TooltipDemos() {
  return (
    <>
      <Section
        title="기본 툴팁"
        description="버튼에 마우스를 올리거나 키보드로 포커스하면 보조 설명을 표시합니다. 버튼을 실행하거나 Escape 키를 누르면 닫힙니다."
      >
        <Grid
          columns={{ base: 1, sm: 2 }}
          rowGap={6}
          columnGap={8}
          alignItems="start"
          className="react-studio-field-grid"
        >
          <div className="react-studio-example">
            <h3 className="react-studio-example-title">텍스트 버튼</h3>
            <div className="react-studio-row">
              <Tooltip content="프로젝트를 구분할 수 있는 이름입니다.">
                <Button variant="outline">프로젝트 이름</Button>
              </Tooltip>
            </div>
          </div>
          <div className="react-studio-example">
            <h3 className="react-studio-example-title">아이콘 버튼</h3>
            <div className="react-studio-row">
              <Tooltip content="화면에 표시할 항목을 설정합니다.">
                <IconButton
                  type="button"
                  label="표시 설정 도움말"
                >
                  <Icon name="settings" />
                </IconButton>
              </Tooltip>
            </div>
          </div>
          <div className="react-studio-example">
            <h3 className="react-studio-example-title">표시·숨김 지연</h3>
            <div className="react-studio-row">
              <Tooltip
                content="잠시 후 표시되고 숨겨집니다."
                enterDelay={500}
                leaveDelay={500}
              >
                <Button variant="outline">지연 툴팁</Button>
              </Tooltip>
            </div>
          </div>
          <div className="react-studio-example">
            <h3 className="react-studio-example-title">배치 방향</h3>
            <div className="react-studio-row">
              {([
                ["top", "위"],
                ["bottom", "아래"],
                ["left", "왼쪽"],
                ["right", "오른쪽"],
              ] as const).map(([position, label]) => (
                <Tooltip key={position} position={position} content={`${label}에 표시되는 툴팁`}>
                  <Button variant="outline">{label}</Button>
                </Tooltip>
              ))}
            </div>
          </div>
        </Grid>
        <p className="react-studio-caption">
          필수 설명과 오류 안내는 툴팁 안에만 넣지 않습니다.
        </p>
        <ExampleSource id="doc-components-tooltip-section-2" code={usage} />
      </Section>
      <APIReference />
    </>
  );
}

const usage = `<Tooltip content="프로젝트를 구분할 수 있는 이름입니다.">
  <Button variant="outline">프로젝트 이름</Button>
</Tooltip>`;
