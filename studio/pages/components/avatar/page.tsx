import { ExampleSource } from "../../../components/ExampleSource";
import { Icon, Grid, Avatar } from "@idenflu/idf-ui-react";
import { Section } from "../../../components/Section";
import { sizes } from "../control-sizes";
import { APIReference } from "./api-reference";

const people = [
  { name: "김민수", initial: "김" },
  { name: "이서연", initial: "이" },
  { name: "박지훈", initial: "박" },
];

const avatarDimensions = { sm: "32px", md: "38px", lg: "44px" };

function AvatarExamples({ shape }: { shape: "square" | "circle" }) {
  return (
    <div className="avatar-examples">
      {sizes.map((size, index) => (
        <div className="avatar-example" key={size}>
          <Avatar
            size={size}
            variant={shape}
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
          variant={shape}
          color="neutral"
          role="img"
          aria-label="사용자"
        >
          <Icon name="user" />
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
        title="사각형 아바타"
        description="크기별 이니셜과 사용자를 지정하지 않은 기본 아이콘을 비교합니다."
      >
        <AvatarExamples shape="square" />
      </Section>
      <Section
        title="원형 아바타"
        description='variant="circle"을 지정하면 같은 크기와 색상을 원형으로 사용할 수 있습니다.'
      >
        <AvatarExamples shape="circle" />
        <ExampleSource id="doc-components-avatar-section-4" code={usage} />
      </Section>
      <Section
        title="아바타 그룹"
        description="참여자를 모아 표시하고, 남은 인원은 숫자로 안내합니다."
      >
        <Grid
          columns={{ base: 1, sm: 2 }}
          rowGap={6}
          columnGap={8}
          alignItems="start"
          className="react-studio-field-grid"
        >
          {(["square", "circle"] as const).map((shape) => (
            <div className="react-studio-example" key={shape}>
              <h3 className="react-studio-example-title">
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
                    variant={shape}
                    color={index === 1 ? "neutral" : "primary"}
                    role="img"
                    aria-label={person.name}
                  >
                    {person.initial}
                  </Avatar>
                ))}
                <Avatar
                  variant={shape}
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
      </Section>
      <APIReference />
    </>
  );
}

export const usage = `import { Avatar } from '@idenflu/idf-ui-react';
import '@idenflu/idf-ui-react/styles.css';

export function AvatarExample() {
  return <Avatar size="md" variant="circle" role="img" aria-label="김민수">김</Avatar>;
}`;
