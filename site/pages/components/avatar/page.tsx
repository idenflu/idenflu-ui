import { ExampleSource } from "../../../components/ExampleSource";
import { Grid, Avatar } from "@idenflu/idf-ui-react";
import { UserIcon } from "@idenflu/idf-ui-react/icons";
import { ExampleFrame } from "../../../components/ExampleFrame";
import { Section } from "../../../components/Section";
import { sizes } from "../control-sizes";
import { APIReference } from "./api-reference";

const people = [
  { name: "김민수", initial: "김" },
  { name: "이서연", initial: "이" },
  { name: "박지훈", initial: "박" },
];

const avatarDimensions = { sm: "32px", md: "38px", lg: "44px" };

function AvatarExamples({ shape }: { shape?: "square" | "circle" }) {
  return (
    <div className="avatar-examples">
      {sizes.map((size, index) => (
        <div className="avatar-example" key={size}>
          <Avatar
            size={size}
            shape={shape}
            role="img"
            aria-label={people[index].name}
          >
            {people[index].initial}
          </Avatar>
          <span>
            {size.toUpperCase()} · {avatarDimensions[size]}
          </span>
        </div>
      ))}
      <div className="avatar-example">
        <Avatar
          size="lg"
          shape={shape}
          color="neutral"
          role="img"
          aria-label="사용자"
        >
          <UserIcon />
        </Avatar>
        <span>기본 아이콘</span>
      </div>
    </div>
  );
}

export function AvatarDemos() {
  return (
    <>
      <Section
        title="원형 아바타"
        description="기본 모양입니다. 크기별 이니셜과 사용자를 지정하지 않은 기본 아이콘을 비교합니다."
      >
        <ExampleSource id="doc-components-avatar-section-4" code={usage}>
          <AvatarExamples />
        </ExampleSource>
      </Section>
      <Section
        id="avatar-usage"
        numbered={false}
        title="사용 기준"
        description="Avatar는 사람이나 팀을 이니셜이나 아이콘으로 구분해 표시합니다."
      >
        <ul className="site-stack">
          <li>Avatar는 클릭 동작이 없는 span입니다. 프로필을 열려면 버튼이나 링크 안에 배치합니다.</li>
          <li>사람은 기본 원형으로 표시합니다. 제품 아이콘처럼 각진 모서리가 필요하면 shape="square"를 지정합니다. 기본값이 사각형이던 버전에서 업데이트할 때도 shape="square"를 지정하면 모양이 유지됩니다.</li>
          <li>아바타만으로 사람을 나타내면 role="img"와 실제 이름을 지정합니다. 이름을 옆에 함께 표시하면 아바타에 aria-hidden을 지정해 중복으로 읽히지 않게 합니다.</li>
          <li>참여자를 모두 표시하지 않을 때는 남은 인원을 숫자 아바타로 표시하고, 그룹의 aria-label에 전체 인원을 적습니다.</li>
          <li>새 알림이나 접속 상태를 아바타에 겹쳐 표시하려면 Badge로 감싸고 dot이나 count를 지정합니다.</li>
        </ul>
      </Section>
      <Section
        id="avatar-square"
        title="사각형 아바타"
        description='팀이나 제품처럼 사람과 구분할 대상에는 shape="square"를 지정해 같은 크기와 색상을 각진 모서리로 표시합니다.'
      >
        <ExampleFrame language="tsx" label="사각형 아바타 코드" code={squareCode}>
          <AvatarExamples shape="square" />
        </ExampleFrame>
      </Section>
      <Section
        title="아바타 그룹"
        description="참여자를 모아 표시하고, 남은 인원은 숫자로 안내합니다."
      >
        <ExampleFrame language="tsx" label="아바타 그룹 코드" code={groupCode}>
          <Grid
            container
            columns={{ xs: 1, sm: 2 }}
            rowGap={24}
            columnGap={32}
            alignItems="start"
            className="site-field-grid"
          >
            {(["circle", "square"] as const).map((shape) => (
              <div className="site-example" key={shape}>
                <h3 className="site-example-title">
                  {shape === "square" ? "사각형" : "원형"}
                </h3>
                <div
                  className="avatar-group"
                  role="group"
                  aria-label={`${
                  shape === "square" ? "사각형" : "원형"
                } 참여자 4명`}
                >
                  {people.map((person, index) => (
                    <Avatar
                      key={person.name}
                      shape={shape}
                      color={index === 1 ? "neutral" : "primary"}
                      role="img"
                      aria-label={person.name}
                    >
                      {person.initial}
                    </Avatar>
                  ))}
                  <Avatar
                    shape={shape}
                    color="neutral"
                    role="img"
                    aria-label="외 1명"
                  >
                    +1
                  </Avatar>
                </div>
              </div>
            ))}
          </Grid>
        </ExampleFrame>
      </Section>
      <APIReference />
    </>
  );
}

const squareCode = `import { Avatar } from "@idenflu/idf-ui-react";
import { UserIcon } from "@idenflu/idf-ui-react/icons";

<Avatar size="sm" shape="square" role="img" aria-label="김민수">김</Avatar>
<Avatar size="md" shape="square" role="img" aria-label="이서연">이</Avatar>
<Avatar size="lg" shape="square" role="img" aria-label="박지훈">박</Avatar>
<Avatar size="lg" shape="square" color="neutral" role="img" aria-label="사용자">
  <UserIcon />
</Avatar>`;

const groupCode = `import { Avatar, Box } from "@idenflu/idf-ui-react";

<Box role="group" aria-label="참여자 4명" display="flex" gap="var(--ids-space-01)">
  <Avatar role="img" aria-label="김민수">김</Avatar>
  <Avatar color="neutral" role="img" aria-label="이서연">이</Avatar>
  <Avatar role="img" aria-label="박지훈">박</Avatar>
  <Avatar color="neutral" role="img" aria-label="외 1명">+1</Avatar>
</Box>

<Box role="group" aria-label="참여자 4명" display="flex" gap="var(--ids-space-01)">
  <Avatar shape="square" role="img" aria-label="김민수">김</Avatar>
  <Avatar shape="square" color="neutral" role="img" aria-label="이서연">이</Avatar>
  <Avatar shape="square" role="img" aria-label="박지훈">박</Avatar>
  <Avatar shape="square" color="neutral" role="img" aria-label="외 1명">+1</Avatar>
</Box>`;

export const usage = `import { Avatar, Box } from '@idenflu/idf-ui-react';
import { UserIcon } from '@idenflu/idf-ui-react/icons';
import '@idenflu/idf-ui-react/styles.css';

export function AvatarExample() {
  return <Box display="flex" flexWrap="wrap" alignItems="end" gap="var(--ids-space-04)">
    <Avatar size="sm" role="img" aria-label="김민수">김</Avatar>
    <Avatar size="md" role="img" aria-label="이서연">이</Avatar>
    <Avatar size="lg" role="img" aria-label="박지훈">박</Avatar>
    <Avatar size="lg" color="neutral" role="img" aria-label="사용자">
      <UserIcon />
    </Avatar>
  </Box>;
}`;
