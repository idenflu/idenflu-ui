import { Box, Button, ButtonGroup, CodeBlock, Icon } from "@idenflu/idf-ui-react";
import { Section } from "../../../components/Section";
import { APIReference, KeyboardReference } from "./api-reference";

const sizes = ["sm", "md", "lg"] as const;

export const ButtonGroupDemos = () => {
  return (
    <>
      <Section
        title="색상과 상태"
        description="각 버튼의 color는 텍스트와 아이콘에 함께 적용됩니다. 테두리와 구분선, hover·pressed·focus 스타일은 그룹에서 공통으로 사용합니다."
      >
        <p>
          <a className="foundation-token-link" href="#/foundations/states?section=states-compare">상태 비교</a>에서
          ButtonGroup과 테마를 선택하면 두 테마의 눌림 상태를 함께 볼 수 있습니다.
          화면 조정에서 색상별 대비를 확인하세요.
        </p>
        {/* At large text sizes a group wider than the column scrolls here; the page and the labels keep their width. */}
        <Box overflowX="auto">
          <ButtonGroup aria-label="파일 작업">
            <Button onClick={() => console.log("복사를 선택했습니다.")}>
              <Icon name="copy" />
              복사
            </Button>
            <Button
              color="secondary"
              onClick={() => console.log("내보내기를 선택했습니다.")}
            >
              <Icon name="download" />
              내보내기
            </Button>
            <Button
              color="danger"
              onClick={() => console.log("삭제를 선택했습니다.")}
            >
              <Icon name="trash" />
              삭제
            </Button>
            <Button color="danger" disabled>
              <Icon name="undo" />
              복원
            </Button>
          </ButtonGroup>
        </Box>
        <CodeBlock aria-label="색상과 상태 코드"
          code={`import { Button, ButtonGroup, Icon } from '@idenflu/idf-ui-react';

<ButtonGroup aria-label="파일 작업">
  <Button><Icon name="copy" />복사</Button>
  <Button color="secondary"><Icon name="download" />내보내기</Button>
  <Button color="danger"><Icon name="trash" />삭제</Button>
  <Button color="danger" disabled><Icon name="undo" />복원</Button>
</ButtonGroup>`}
          language="tsx"
          copy
          maxHeight={480}
        />
      </Section>
      <Section
        title="크기"
        description="ButtonGroup의 size로 버튼 높이, 좌우 여백, 아이콘 크기를 함께 조정합니다. 그룹에 지정한 크기가 개별 버튼의 size보다 우선합니다."
      >
        {/* Wrap sizes onto the next line on narrow screens; each group keeps its own width so labels stay on one line. */}
        <Box display="flex" flexWrap="wrap" rowGap={16} columnGap={12}>
          {sizes.map((size) => (
            <Box
              display="flex"
              flexDirection="column"
              justifyContent="center"
              flexShrink={0}
              gap={8}
              key={size}
            >
              <span className="site-caption">{size}</span>
              <ButtonGroup aria-label={`${size} 파일 작업`} size={size}>
                <Button
                  size="sm"
                  onClick={() => console.log("복사를 선택했습니다.")}
                >
                  <Icon name="copy" />
                  복사
                </Button>
                <Button
                  size="lg"
                  color="secondary"
                  onClick={() => console.log("내보내기를 선택했습니다.")}
                >
                  <Icon name="download" />
                  내보내기
                </Button>
              </ButtonGroup>
            </Box>
          ))}
        </Box>
        <CodeBlock aria-label="크기 코드"
          code={`import { Button, ButtonGroup, Icon } from '@idenflu/idf-ui-react';

<ButtonGroup aria-label="sm 파일 작업" size="sm">
  <Button size="sm"><Icon name="copy" />복사</Button>
  <Button size="lg" color="secondary"><Icon name="download" />내보내기</Button>
</ButtonGroup>
<ButtonGroup aria-label="md 파일 작업" size="md">
  <Button size="sm"><Icon name="copy" />복사</Button>
  <Button size="lg" color="secondary"><Icon name="download" />내보내기</Button>
</ButtonGroup>
<ButtonGroup aria-label="lg 파일 작업" size="lg">
  <Button size="sm"><Icon name="copy" />복사</Button>
  <Button size="lg" color="secondary"><Icon name="download" />내보내기</Button>
</ButtonGroup>`}
          language="tsx"
          copy
          maxHeight={480}
        />
      </Section>
      <Section
        title="로딩과 아이콘 전용"
        description="일반 버튼의 아이콘과 텍스트 정렬, 로딩 버튼의 스피너 위치, 아이콘 전용 버튼의 좌우 여백을 비교할 수 있습니다."
      >
        <ButtonGroup aria-label="로딩과 아이콘 전용 버튼 비교" size="md">
          <Button onClick={() => console.log("복사를 선택했습니다.")}>
            <Icon name="copy" />
            복사
          </Button>
          <Button color="secondary" loading>
            내보내기
          </Button>
          <Button
            color="secondary"
            iconOnly
            aria-label="복원"
            onClick={() => console.log("복원을 선택했습니다.")}
          >
            <Icon name="undo" />
          </Button>
        </ButtonGroup>
        <CodeBlock aria-label="로딩과 아이콘 전용 코드"
          code={`import { Button, ButtonGroup, Icon } from '@idenflu/idf-ui-react';

<ButtonGroup aria-label="로딩과 아이콘 전용 버튼 비교" size="md">
  <Button><Icon name="copy" />복사</Button>
  <Button color="secondary" loading>내보내기</Button>
  <Button color="secondary" iconOnly aria-label="복원"><Icon name="undo" /></Button>
</ButtonGroup>`}
          language="tsx"
          copy
          maxHeight={480}
        />
      </Section>
      <Section
        id="button-group-usage-guide"
        numbered={false}
        title="사용 기준"
        description="같은 대상에 대한 관련 동작 버튼을 한 줄로 묶을 때 ButtonGroup을 사용합니다."
      >
        <ul>
          <li>
            각 버튼은 서로 다른 동작을 실행합니다. 하나의 값을 고르는 선택
            그룹은 Segmented를 사용합니다.
          </li>
          <li>
            동작이 많거나 자주 쓰지 않는 동작은 DropdownMenu로 옮깁니다.
          </li>
          <li>
            그룹의 용도는 aria-label이나 aria-labelledby로 지정합니다. 아이콘만
            있는 버튼에는 aria-label을 지정합니다.
          </li>
        </ul>
      </Section>
      <APIReference />
      <KeyboardReference />
    </>
  );
};
