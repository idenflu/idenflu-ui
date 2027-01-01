import {
  CodeBlock,
  Table,
  TableBody,
  TableCell,
  TableHeader,
  TableHeaderCell,
  TableRow,
} from "@idenflu/idf-ui-react";
import { ExampleFrame } from "../../../components/ExampleFrame";
import { Section } from "../../../components/Section";
import sources from "../../../dist/demo-sources.json";
import { APIReference } from "./api-reference";
import { ExternalLinkExample } from "./external.example";
import { LinkPlaygroundDemos } from "./playground-demo";
import { SentenceLinkExample } from "./sentence.example";
import { TableLinkExample } from "./table.example";

const componentGuide = [
  ["Link", "문장, 표, 목록 안에서 다른 화면이나 문서로 이동", "글자 크기와 굵기를 주변에서 이어받습니다."],
  ["ButtonLink", "화면의 주요 동작이 다른 화면으로 이동", "‘새 프로젝트’처럼 버튼으로 보여야 할 때 사용합니다. 크기와 여백은 Button과 같습니다."],
  ["DropdownMenuLink", "메뉴 항목에서 이동", "DropdownMenu 안에서 사용합니다."],
  ["Button", "저장, 창 열기처럼 현재 화면에서 실행", "주소가 없으면 링크 모양으로 만들지 않습니다."],
] as const;

export function LinkPage() {
  return (
    <>
      <Section
        id="link-basic"
        title="문장 안의 링크"
        description="Link는 놓인 곳의 글자 크기와 굵기, 줄바꿈을 따릅니다. 색만으로 구분하지 않도록 밑줄을 함께 표시합니다. color에 inherit을 지정하면 글자색도 주변을 따릅니다."
      >
        <ExampleFrame language="tsx" label="문장 안의 링크 코드" code={sources["link/sentence"]}>
          <SentenceLinkExample />
        </ExampleFrame>
      </Section>
      <Section
        id="link-usage"
        numbered={false}
        title="사용 기준"
        description="글 사이에서 다른 화면이나 문서로 이동할 때 Link를 사용합니다."
      >
        <Table scrollLabel="링크 컴포넌트 선택 기준" style={{ minWidth: 520 }}>
          <TableHeader>
            <TableRow>
              <TableHeaderCell scope="col">컴포넌트</TableHeaderCell>
              <TableHeaderCell scope="col">사용할 곳</TableHeaderCell>
              <TableHeaderCell scope="col">차이</TableHeaderCell>
            </TableRow>
          </TableHeader>
          <TableBody>
            {componentGuide.map(([name, place, difference]) => (
              <TableRow key={name}>
                <TableHeaderCell scope="row"><code>{name}</code></TableHeaderCell>
                <TableCell>{place}</TableCell>
                <TableCell>{difference}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
        <ul>
          <li>버튼 모양의 링크는 <a className="foundation-token-link" href="#/components/buttons?section=button-link-title">ButtonLink</a>, 메뉴 안의 링크는 <a className="foundation-token-link" href="#/components/dropdown-menu">DropdownMenuLink</a> 문서에서 확인합니다.</li>
          <li>링크 이름만 읽어도 이동할 곳을 알 수 있게 적습니다. ‘여기’나 ‘자세히’만 적지 않습니다.</li>
          <li>표의 이름 열이나 링크 목록처럼 위치로 링크임을 알 수 있을 때만 underline에 hover를 지정합니다.</li>
          <li>링크에는 비활성 상태가 없습니다. 이동할 수 없을 때는 일반 글자로 표시하고 이유를 가까이에 적습니다.</li>
        </ul>
      </Section>
      <LinkPlaygroundDemos />
      <Section
        id="link-table"
        title="표 안의 링크"
        description="행마다 링크가 반복되면 underline에 hover를 지정해 밑줄을 줄입니다. 마우스를 올리거나 키보드로 포커스하면 밑줄이 나타납니다."
      >
        <ExampleFrame language="tsx" maxHeight={480} label="표 안의 링크 코드" code={sources["link/table"]}>
          <TableLinkExample />
        </ExampleFrame>
      </Section>
      <Section
        id="link-external"
        title="새 탭과 외부 링크"
        description="target이 _blank이면 아이콘을 표시하고 스크린 리더에 새 탭에서 열린다고 알립니다. 같은 탭에서 외부 사이트로 이동할 때는 showExternalIcon으로 아이콘만 표시합니다."
      >
        <ExampleFrame language="tsx" label="새 탭과 외부 링크 코드" code={sources["link/external"]}>
          <ExternalLinkExample />
        </ExampleFrame>
        <ul>
          <li>아이콘은 링크의 마지막 글자, 뒤에 붙는 조사와 같은 줄에 놓입니다.</li>
          <li>작성하던 내용을 잃을 수 있거나 두 화면을 비교해야 할 때만 새 탭에서 엽니다.</li>
          <li>브라우저는 _blank로 연 페이지가 원래 창을 조작하지 못하게 막습니다. 이전 주소도 숨겨야 하면 rel에 noreferrer를 지정합니다.</li>
        </ul>
      </Section>
      <Section
        id="link-router"
        title="라우터 링크 연결"
        description="라우터의 링크 요소를 render에 넘기면 페이지를 다시 불러오지 않고 이동합니다. 주소는 라우터 링크에, 내용은 Link에 적습니다. 라우터의 링크도 이름이 Link이므로 다른 이름으로 가져옵니다."
      >
        <CodeBlock
          aria-label="라우터 링크 연결 코드"
          code={`{/* React Router: import { Link as RouterLink } from 'react-router'; */}
<Link render={<RouterLink to="/projects/1" />}>물류 센터 이전</Link>

{/* Next.js: import NextLink from 'next/link'; */}
<Link render={<NextLink href="/projects/1" />}>물류 센터 이전</Link>`}
          language="jsx"
          copy
        />
        <p className="site-caption">
          href와 render 중 하나는 반드시 지정합니다. 주소가 없을 수 있으면 준비됐을 때만 링크로 표시합니다.
        </p>
      </Section>
      <APIReference />
    </>
  );
}
