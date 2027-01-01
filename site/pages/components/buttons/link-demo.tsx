import { Box, ButtonLink, CodeBlock } from "@idenflu/idf-ui-react";
import { ExternalLinkIcon, PlusIcon } from "@idenflu/idf-ui-react/icons";
import { ExampleFrame } from "../../../components/ExampleFrame";
import { Section } from "../../../components/Section";

export const ButtonLinkDemos = () => {
  return (
    <Section
      id="button-link"
      numbered={false}
      title="링크 버튼"
      description="다른 화면으로 이동할 때는 ButtonLink를 사용합니다. Button과 모양은 같지만 링크로 동작하므로 새 탭에서 열거나 주소를 복사할 수 있습니다."
    >
      <Box display="grid" gap={16} minWidth={0} data-button-link="anchor">
        <h3 className="site-example-title">주소로 이동</h3>
        <ExampleFrame
          layout="center"
          label="링크 버튼 코드"
          language="jsx"
          code={`<ButtonLink href="/projects/new">
  <PlusIcon />
  새 프로젝트
</ButtonLink>
<ButtonLink variant="outline" color="secondary" href="/projects/1">
  상세 보기
</ButtonLink>
<ButtonLink variant="ghost" href="/overview" target="_blank" aria-label="문서 처음 화면 (새 탭)">
  문서 처음 화면
  <ExternalLinkIcon />
</ButtonLink>`}
        >
          <Box display="flex" flexWrap="wrap" alignItems="center" gap={12}>
            <ButtonLink href="#/patterns/form/project">
              <PlusIcon />
              새 프로젝트
            </ButtonLink>
            <ButtonLink variant="outline" color="secondary" href="#/patterns/project-list">
              상세 보기
            </ButtonLink>
            <ButtonLink
              variant="ghost"
              href="#/overview"
              target="_blank"
              aria-label="문서 처음 화면 (새 탭)"
            >
              문서 처음 화면
              <ExternalLinkIcon />
            </ButtonLink>
          </Box>
        </ExampleFrame>
      </Box>
      <Box display="grid" gap={16} minWidth={0}>
        <h3 className="site-example-title">라우터 링크 연결</h3>
        <p className="site-caption">
          라우터의 링크 요소를 render에 넘기면 페이지를 다시 불러오지 않고
          이동합니다. 주소는 라우터 링크에, 내용은 ButtonLink에 적습니다.
        </p>
        <CodeBlock
          aria-label="라우터 링크 연결 코드"
          code={`{/* React Router */}
<ButtonLink render={<Link to="/projects/new" />}>새 프로젝트</ButtonLink>

{/* Next.js */}
<ButtonLink render={<Link href="/projects/new" />}>새 프로젝트</ButtonLink>`}
          language="jsx"
          copy
        />
      </Box>
      <Box display="grid" gap={16} minWidth={0}>
        <h3 className="site-example-title">이동할 곳 지정</h3>
        <p className="site-caption">
          href와 render 중 하나는 반드시 지정합니다. 둘 다 없으면 링크 역할과
          키보드 포커스가 없는 요소가 되므로 타입 검사에서 오류로 알립니다.
          기존 코드에서 오류가 나면 주소가 준비됐을 때만 링크를 표시하거나,
          이동하지 않는 동작을 Button으로 바꿉니다.
        </p>
        <CodeBlock
          aria-label="이동할 곳 지정 코드"
          code={`{/* 주소가 준비됐을 때만 링크를 표시합니다. */}
{projectUrl && <ButtonLink href={projectUrl}>프로젝트 보기</ButtonLink>}

{/* 이동하지 않고 작업을 실행하면 Button을 사용합니다. */}
<Button onClick={openProject}>프로젝트 열기</Button>`}
          language="jsx"
          copy
        />
      </Box>
      <ul>
        <li>저장, 삭제, 창 열기처럼 현재 화면에서 실행하는 동작에는 Button을 사용합니다.</li>
        <li>문장, 표, 목록 안의 글자 링크에는 <a className="foundation-token-link" href="#/components/link">Link</a>를 사용합니다. 버튼 모양의 ButtonLink는 크기와 여백을 유지하므로 글 사이에 넣지 않습니다.</li>
        <li>링크에는 disabled와 loading이 없습니다. 아직 이동할 수 없다면 Button의 disabled를 사용하고 이유를 가까이에 적습니다.</li>
        <li>아이콘만 표시하려면 iconOnly와 aria-label을 지정합니다. 이름을 툴팁으로도 보여 주려면 Tooltip으로 감쌉니다.</li>
        <li>새 탭에서 열리는 링크는 아이콘과 이름으로 미리 알립니다.</li>
      </ul>
    </Section>
  );
};
