import { ExampleSource } from "../../../components/ExampleSource";
import { Grid, Badge, Card, CardTitle, CardDescription, CardLabel, CardFooter, Icon } from "@idenflu/idf-ui-react";
import { Section } from "../../../components/Section";
import { ButtonLink } from "../../../components/ButtonLink";
import { APIReference } from "./api-reference";

export function CardDemos() {
  return (
    <>
      <Section
        title="기본 카드"
        description="제목, 요약, 상태와 보조 정보를 같은 순서로 배치합니다."
      >
        <Grid
          columns={{ base: 1, sm: 2 }}
          rowGap={6}
          columnGap={8}
          alignItems="start"
          className="react-studio-field-grid"
        >
          <Card>
            <CardLabel>PROJECT</CardLabel>
            <CardTitle>디자인 시스템</CardTitle>
            <CardDescription>
              일관된 제품 경험을 위한 공통 기준을 만듭니다.
            </CardDescription>
            <CardFooter>
              <Badge color="primary">진행 중</Badge>
              <span>최근 수정 · 오늘</span>
            </CardFooter>
          </Card>
          <Card>
            <CardLabel>GUIDE</CardLabel>
            <CardTitle>브랜드 가이드</CardTitle>
            <CardDescription>
              브랜드의 시각 언어와 사용 원칙을 정리합니다.
            </CardDescription>
            <CardFooter>
              <Badge>검토 중</Badge>
              <span>최근 수정 · 어제</span>
            </CardFooter>
          </Card>
        </Grid>
        <ExampleSource id="doc-components-card-section-4" code={usage} />
      </Section>
      <Section
        title="동작이 있는 카드"
        description="radius={8}로 모서리를 조절하고 이동할 곳을 설명하는 링크를 제공합니다."
      >
        <Card radius={8} className="react-studio-card-sample">
          <CardLabel>RESOURCE</CardLabel>
          <CardTitle>컴포넌트 살펴보기</CardTitle>
          <CardDescription>
            자주 쓰는 UI 요소와 사용 예시를 확인합니다.
          </CardDescription>
          <CardFooter>
            <ButtonLink variant="outline" href="#/components/buttons">
              컴포넌트 보기 <Icon name="arrow-right" />
            </ButtonLink>
          </CardFooter>
        </Card>
      </Section>
      <Section
        title="아이콘이 있는 카드"
        description="아이콘으로 콘텐츠 종류를 보조하고 제목과 설명을 함께 표시합니다."
      >
        <Grid
          columns={{ base: 1, sm: 2 }}
          rowGap={6}
          columnGap={8}
          alignItems="start"
          className="react-studio-field-grid"
        >
          <Card>
            <CardTitle className="react-studio-icon-label">
              <Icon name="grid" />
              컴포넌트
            </CardTitle>
            <CardDescription>
              공통 요소와 사용 예시를 확인합니다.
            </CardDescription>
          </Card>
          <Card>
            <CardTitle className="react-studio-icon-label">
              <Icon name="calendar" />
              일정
            </CardTitle>
            <CardDescription>프로젝트 일정을 확인합니다.</CardDescription>
          </Card>
        </Grid>
      </Section>
      <APIReference />
    </>
  );
}

export const usage = "<Card radius={8}><CardTitle>프로젝트</CardTitle><CardDescription>상세 내용</CardDescription></Card>";
