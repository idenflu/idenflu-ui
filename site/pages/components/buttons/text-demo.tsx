import { Box, Button } from "@idenflu/idf-ui-react";
import { ExampleFrame } from "../../../components/ExampleFrame";
import { Section } from "../../../components/Section";

export const ButtonTextDemos = () => {
  return (
    <Section
      id="button-text"
      numbered={false}
      title="글자 버튼"
      description="문장이나 목록 안에서 짧은 동작을 실행할 때 variant=&quot;text&quot;를 사용합니다. ghost와 달리 좌우 여백과 배경이 없고, 호버하면 밑줄을 표시합니다."
    >
      <ExampleFrame
        layout="center"
        label="글자 버튼 코드"
        language="tsx"
        code={`<p>
  목록을 불러오지 못했습니다. <Button variant="text" onClick={reload}>다시 시도</Button>
</p>
<ul>
  <li>
    설계 검토.pdf <Button variant="text" color="danger" onClick={remove}>삭제</Button>
  </li>
</ul>`}
      >
        <Box display="grid" gap={12} data-button-text="sentence">
          <p>
            목록을 불러오지 못했습니다.{" "}
            <Button variant="text" onClick={() => console.log("다시 불러옵니다.")}>
              다시 시도
            </Button>
          </p>
          <ul>
            <li>
              설계 검토.pdf{" "}
              <Button variant="text" color="danger" onClick={() => console.log("첨부를 삭제합니다.")}>
                삭제
              </Button>
            </li>
            <li>
              회의록.docx{" "}
              <Button variant="text" color="danger" disabled>
                삭제
              </Button>
            </li>
          </ul>
        </Box>
      </ExampleFrame>
      <ul>
        <li>글자 크기와 줄 높이는 주변 글을 따르며 size는 영향을 주지 않습니다. 누를 수 있는 영역은 줄 높이를 늘리지 않고 24px를 유지하므로 글자 버튼끼리 위아래로 바짝 붙이지 않습니다.</li>
        <li>문장 안에서는 주변 글과 구별되는 primary나 danger를 사용합니다. secondary는 본문과 같은 색이라 호버하기 전에는 버튼으로 보이지 않습니다.</li>
        <li>다른 화면으로 이동할 때는 <a className="foundation-token-link" href="#/components/link">Link</a>를 사용합니다. 버튼처럼 처리 중 상태가 필요 없는 이동에 Button을 쓰지 않습니다.</li>
        <li>아이콘 전용 버튼과 ButtonGroup 안에서는 ghost로 표시합니다.</li>
      </ul>
    </Section>
  );
};
