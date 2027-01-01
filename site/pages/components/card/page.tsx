import { ExampleSource } from "../../../components/ExampleSource";
import { ButtonLink, Grid, Chip, Card, CardTitle, CardDescription, CardLabel, CardFooter } from "@idenflu/idf-ui-react";
import { ArrowRightIcon, GridIcon, CalendarIcon } from "@idenflu/idf-ui-react/icons";
import { ExampleFrame } from "../../../components/ExampleFrame";
import { Section } from "../../../components/Section";
import { APIReference } from "./api-reference";

export function CardDemos() {
  return (
    <>
      <Section
        title="기본 카드와 채움 카드"
        description='화면 조정에서 표면 스타일을 바꿔 보세요. 첫 카드는 선택한 스타일을 따르고, variant="fill"을 지정한 두 번째 카드는 평면형을 유지합니다.'
      >
        <ExampleSource id="doc-components-card-section-4" code={usage}>
          <Grid
            container
            columns={{ xs: 1, sm: 2 }}
            rowGap={24}
            columnGap={32}
            alignItems="start"
            className="site-field-grid"
          >
            <Card>
              <CardLabel>PROJECT</CardLabel>
              <CardTitle>디자인 시스템</CardTitle>
              <CardDescription>
                일관된 제품 경험을 위한 공통 기준을 만듭니다.
              </CardDescription>
              <CardFooter>
                <Chip color="info">진행 중</Chip>
                <span>최근 수정 · 오늘</span>
              </CardFooter>
            </Card>
            <Card variant="fill">
              <CardLabel>GUIDE</CardLabel>
              <CardTitle>브랜드 가이드</CardTitle>
              <CardDescription>
                브랜드의 시각 언어와 사용 원칙을 정리합니다.
              </CardDescription>
              <CardFooter>
                <Chip color="info">검토 중</Chip>
                <span>최근 수정 · 어제</span>
              </CardFooter>
            </Card>
          </Grid>
        </ExampleSource>
      </Section>
      <Section
        id="card-usage"
        numbered={false}
        title="사용 기준"
        description="Card는 제목, 요약, 상태를 하나의 콘텐츠 단위로 묶는 article입니다."
      >
        <ul className="site-stack">
          <li>프로젝트, 문서처럼 같은 형식의 항목을 나란히 비교할 때 사용합니다. 여러 카드의 열 배치는 Grid로 지정합니다.</li>
          <li>요약 정보처럼 가볍게 묶을 때는 <code>variant="fill"</code>을 사용합니다. 주변 배경과 카드 색이 같거나 경계가 뚜렷해야 할 때는 <code>variant="outline"</code>을 사용합니다.</li>
          <li>모서리는 <code>--ids-control-radius</code>를 따릅니다. 카드 하나만 다르게 표시하려면 <code>{"style={{ borderRadius: 8 }}"}</code>처럼 지정합니다.</li>
          <li>제목 없이 배치나 여백만 필요하면 Box를, 여러 열의 값을 비교하는 목록은 Table을 사용합니다.</li>
          <li>Card에는 클릭 동작이 없습니다. 이동이나 실행이 필요하면 이동할 곳을 설명하는 링크나 버튼을 카드 안에 둡니다.</li>
          <li>CardTitle은 기본 h3입니다. 카드가 놓인 문서의 제목 계층에 맞게 as를 지정합니다.</li>
        </ul>
      </Section>
      <Section
        title="동작이 있는 카드"
        description="카드 하단에 이동할 곳을 설명하는 링크를 둡니다."
      >
        <ExampleFrame language="tsx" label="동작이 있는 카드 코드" code={actionCode}>
          <Card className="site-card-sample">
            <CardLabel>RESOURCE</CardLabel>
            <CardTitle>컴포넌트 살펴보기</CardTitle>
            <CardDescription>
              자주 쓰는 UI 요소와 사용 예시를 확인합니다.
            </CardDescription>
            <CardFooter>
              <ButtonLink variant="outline" href="#/components/buttons">
                컴포넌트 보기 <ArrowRightIcon />
              </ButtonLink>
            </CardFooter>
          </Card>
        </ExampleFrame>
      </Section>
      <Section
        title="아이콘이 있는 카드"
        description="아이콘으로 콘텐츠 종류를 보조하고 제목과 설명을 함께 표시합니다."
      >
        <ExampleFrame language="tsx" label="아이콘이 있는 카드 코드" code={iconCode}>
          <Grid
            container
            columns={{ xs: 1, sm: 2 }}
            rowGap={24}
            columnGap={32}
            alignItems="start"
            className="site-field-grid"
          >
            <Card>
              <CardTitle className="site-icon-label">
                <GridIcon />
                컴포넌트
              </CardTitle>
              <CardDescription>
                공통 요소와 사용 예시를 확인합니다.
              </CardDescription>
            </Card>
            <Card>
              <CardTitle className="site-icon-label">
                <CalendarIcon />
                일정
              </CardTitle>
              <CardDescription>프로젝트 일정을 확인합니다.</CardDescription>
            </Card>
          </Grid>
        </ExampleFrame>
      </Section>
      <Section
        id="card-surface"
        title="표면 스타일과 그림자 강도"
        description="앱이나 특정 영역의 data-surface-style에 flat, outline, shadow를 지정합니다. 설정이 없으면 테두리형입니다. 그림자형은 data-shadow-strength로 강도를 정하며 기본값은 medium입니다."
      >
        <ExampleFrame language="tsx" label="표면 스타일 코드" code={surfaceCode}>
          <Grid container columns={{ xs: 1, sm: 2 }} rowGap={24} columnGap={32}
            data-surface-style="shadow" data-shadow-strength="strong">
            <Card>
              <CardTitle>결재 대기</CardTitle>
              <CardDescription>영역에 지정한 강한 그림자를 따릅니다.</CardDescription>
            </Card>
            <Card shadowStrength="weak">
              <CardTitle>결재 완료</CardTitle>
              <CardDescription>이 카드에만 약한 그림자를 적용합니다.</CardDescription>
            </Card>
          </Grid>
        </ExampleFrame>
      </Section>
      <APIReference />
    </>
  );
}

export const usage = `import { Chip, Card, CardDescription, CardFooter, CardLabel, CardTitle, Grid } from "@idenflu/idf-ui-react";

<Grid container columns={{ xs: 1, sm: 2 }} rowGap={24} columnGap={32} alignItems="start">
  <Card>
    <CardLabel>PROJECT</CardLabel>
    <CardTitle>디자인 시스템</CardTitle>
    <CardDescription>일관된 제품 경험을 위한 공통 기준을 만듭니다.</CardDescription>
    <CardFooter>
      <Chip color="info">진행 중</Chip>
      <span>최근 수정 · 오늘</span>
    </CardFooter>
  </Card>
  <Card variant="fill">
    <CardLabel>GUIDE</CardLabel>
    <CardTitle>브랜드 가이드</CardTitle>
    <CardDescription>브랜드의 시각 언어와 사용 원칙을 정리합니다.</CardDescription>
    <CardFooter>
      <Chip color="info">검토 중</Chip>
      <span>최근 수정 · 어제</span>
    </CardFooter>
  </Card>
</Grid>`;

const actionCode = `import { ButtonLink, Card, CardDescription, CardFooter, CardLabel, CardTitle } from "@idenflu/idf-ui-react";
import { ArrowRightIcon } from "@idenflu/idf-ui-react/icons";

<Card>
  <CardLabel>RESOURCE</CardLabel>
  <CardTitle>컴포넌트 살펴보기</CardTitle>
  <CardDescription>자주 쓰는 UI 요소와 사용 예시를 확인합니다.</CardDescription>
  <CardFooter>
    <ButtonLink variant="outline" href="/components/buttons">
      컴포넌트 보기 <ArrowRightIcon />
    </ButtonLink>
  </CardFooter>
</Card>`;

const iconCode = `import { Box, Card, CardDescription, CardTitle } from "@idenflu/idf-ui-react";
import { GridIcon, CalendarIcon } from "@idenflu/idf-ui-react/icons";

<Card>
  <CardTitle>
    <Box as="span" display="inline-flex" alignItems="center" gap="var(--ids-space-02)">
      <GridIcon />
      컴포넌트
    </Box>
  </CardTitle>
  <CardDescription>공통 요소와 사용 예시를 확인합니다.</CardDescription>
</Card>
<Card>
  <CardTitle>
    <Box as="span" display="inline-flex" alignItems="center" gap="var(--ids-space-02)">
      <CalendarIcon />
      일정
    </Box>
  </CardTitle>
  <CardDescription>프로젝트 일정을 확인합니다.</CardDescription>
</Card>`;

const surfaceCode = `import { Card, CardTitle, CardDescription, Grid } from "@idenflu/idf-ui-react";

<Grid container columns={{ xs: 1, sm: 2 }} rowGap={24} columnGap={32}
  data-surface-style="shadow" data-shadow-strength="strong">
  <Card>
    <CardTitle>결재 대기</CardTitle>
    <CardDescription>영역에 지정한 강한 그림자를 따릅니다.</CardDescription>
  </Card>
  <Card shadowStrength="weak">
    <CardTitle>결재 완료</CardTitle>
    <CardDescription>이 카드에만 약한 그림자를 적용합니다.</CardDescription>
  </Card>
</Grid>`;
