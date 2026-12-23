import { CodeBlock } from "@idenflu/idf-ui-react";
import { Section } from "../../../components/Section";

const notification = `import { Badge, Icon, IconButton } from "@idenflu/idf-ui-react";
import '@idenflu/idf-ui-react/styles.css';

export function Notifications({ unread }: { unread: number }) {
  return (
    <Badge count={unread} max={99}>
      <IconButton label={\`읽지 않은 알림 \${unread}개\`}>
        <Icon name="bell" />
      </IconButton>
    </Badge>
  );
}`;

const status = `import { Chip, Icon } from "@idenflu/idf-ui-react";
import '@idenflu/idf-ui-react/styles.css';

export function ProjectStatus() {
  return (
    <Chip color="success">
      <Icon name="check-circle" />완료
    </Chip>
  );
}`;

const layout = `import { Grid } from "@idenflu/idf-ui-react";
import '@idenflu/idf-ui-react/styles.css';

export function ProjectSummary() {
  return (
    <Grid container columns={{ xs: 1, sm: 2 }}>
      <div>프로젝트명</div>
      <div>담당자</div>
      <Grid size="full">요약</Grid>
    </Grid>
  );
}`;

const avatarShape = `import { Avatar, Icon } from "@idenflu/idf-ui-react";
import '@idenflu/idf-ui-react/styles.css';

export function ProductAvatar() {
  return (
    <Avatar shape="square" color="neutral" role="img" aria-label="모니터">
      <Icon name="monitor" />
    </Avatar>
  );
}`;

export function MigrationPage() {
  return (
    <>
      <Section
        id="badge-compat"
        title="BadgeAnchor에서 Badge로 알림 옮기기"
        description="BadgeAnchor는 계속 동작합니다. 버튼에 알림을 붙일 때는 Badge로 버튼을 감싸고 알림 개수를 count에 전달하세요."
      >
        <h3 className="site-example-title">기존 코드</h3>
        <CodeBlock language="tsx" aria-label="기존 BadgeAnchor 코드" code={`<BadgeAnchor badge={unread > 0 ? <Badge aria-hidden max={99}>{unread}</Badge> : null}>
  <IconButton label={\`읽지 않은 알림 \${unread}개\`}>
    <Icon name="bell" />
  </IconButton>
</BadgeAnchor>`} />
        <h3 className="site-example-title">전환한 코드</h3>
        <CodeBlock language="tsx" copy aria-label="알림 개수 전환 코드" code={notification} />
        <ul className="site-stack">
          <li>개수가 0이면 숫자만 사라집니다. 버튼은 그대로 남아 포커스를 유지합니다.</li>
          <li>점만 표시하려면 <code>{'dot={hasUnread}'}</code>로 바꾸고, 점이 사라질 때 버튼의 접근 가능한 이름도 함께 바꾸세요.</li>
          <li>기존 offset은 그대로 옮깁니다. 숫자를 모서리에 맞추려면 <code>{'offset={{ top: 0, right: 0 }}'}</code>을 지정하세요. 생략하면 위로 6px, 오른쪽으로 4px 이동합니다.</li>
        </ul>
        <a href="#/components/badge?section=badge-anchor-title">Badge 알림 예제 보기</a>
      </Section>
      <Section
        id="chip-migration"
        title="상태 문구를 Badge에서 Chip으로 옮기기"
        description="텍스트 Badge와 독립된 점은 계속 동작합니다. 상태나 분류를 표시할 때는 동작 속성을 생략한 읽기 전용 Chip을 사용하세요."
      >
        <h3 className="site-example-title">기존 코드</h3>
        <CodeBlock language="tsx" aria-label="기존 상태 문구 코드" code={'<Badge color="success"><Icon name="check-circle" />완료</Badge>'} />
        <h3 className="site-example-title">전환한 코드</h3>
        <CodeBlock language="tsx" copy aria-label="상태 문구 전환 코드" code={status} />
        <ul className="site-stack">
          <li>Badge의 <code>variant="default"</code>는 Chip의 <code>variant="soft"</code>에 해당합니다. 읽기 전용 Chip에서는 생략할 수 있습니다. <code>variant="fill"</code>과 color, shape, size는 그대로 옮깁니다.</li>
          <li>텍스트 Badge에 쓰던 <code>--badge-base-font-size</code>와 <code>--badge-base-line-height</code>는 숫자나 점의 크기에 영향을 주지 않습니다. 알림 크기는 Badge의 <code>size</code>로 조정하세요.</li>
          <li>버튼으로 쓰던 Chip에 동작 속성이 없으면 span으로 바뀝니다. 버튼 ref가 필요하면 <code>type="button"</code>을, 폼 제출에는 <code>type="submit"</code>을 지정하세요.</li>
          <li>기존 텍스트 Badge에 요소 하나만 넣을 때는 dot을 생략하세요. <code>{'dot={false}'}</code>를 지정하면 해당 요소를 알림 대상으로 처리합니다.</li>
        </ul>
        <a href="#/components/chips?section=chip-status-title">Chip 상태 예제 보기</a>
      </Section>
      <Section
        id="grid-migration"
        title="GridItem을 Grid로 바꾸기"
        description="GridItem이 제거되어 모든 사용처를 변경해야 합니다. 부모 Grid에는 container를 추가하고, 자식의 colSpan은 size로 바꾸세요."
      >
        <h3 className="site-example-title">기존 코드</h3>
        <CodeBlock language="tsx" aria-label="기존 GridItem 코드" code={`<Grid columns={{ base: 1, sm: 2 }}>
  <div>프로젝트명</div>
  <div>담당자</div>
  <GridItem colSpan="full">요약</GridItem>
</Grid>`} />
        <h3 className="site-example-title">전환한 코드</h3>
        <CodeBlock language="tsx" copy aria-label="Grid 배치 전환 코드" code={layout} />
        <ul className="site-stack">
          <li>기본 열 수가 1에서 12로 바뀝니다. 한 열을 유지하려면 <code>{'columns={1}'}</code>을 지정하세요.</li>
          <li>반응형 키 base는 xs로 바꿉니다. 이제 Grid의 콘텐츠 너비에 따라 열 수가 달라지므로 좁은 패널에서도 배치를 확인하세요.</li>
          <li>개발 버전의 <code>containerColumns</code>는 <code>columns</code>로 옮깁니다. 기본 분기점에서 26rem은 sm, 40rem은 md에 해당합니다.</li>
          <li>공통 래퍼의 <code>GridItemProps</code>는 <code>GridProps</code>로 바꾸고, import 목록에서 <code>GridItem</code>을 제거합니다.</li>
        </ul>
        <a href="#/components/grid?section=grid-container-columns-title">Grid 너비별 배치 예제 보기</a>
      </Section>
      <Section
        id="avatar-shape-migration"
        title="Avatar의 사각형 모양 유지하기"
        description='shape의 기본값이 square에서 circle로 바뀝니다. shape를 생략하거나 undefined를 전달한 Avatar는 업데이트 후 원형으로 표시됩니다. 사각형을 유지하려면 shape="square"를 지정하세요.'
      >
        <h3 className="site-example-title">기존 코드</h3>
        <CodeBlock language="tsx" aria-label="기존 Avatar 코드" code={`<Avatar>
  <Icon name="monitor" />
</Avatar>`} />
        <h3 className="site-example-title">전환한 코드</h3>
        <CodeBlock language="tsx" copy aria-label="Avatar 사각형 유지 코드" code={avatarShape} />
        <ul className="site-stack">
          <li>이전 버전도 <code>shape="square"</code>를 지원하므로 패키지를 업데이트하기 전에 먼저 지정할 수 있습니다.</li>
          <li>이미 <code>shape</code>를 지정한 Avatar는 바뀌지 않습니다. 사용자 프로필처럼 원형으로 둘 Avatar에서는 <code>shape="circle"</code>을 생략해도 됩니다.</li>
          <li>공통 래퍼가 <code>shape</code>를 그대로 전달한다면 래퍼의 기본값을 정하세요. <code>size</code>와 <code>color</code>의 기본값은 md와 primary를 유지합니다.</li>
        </ul>
        <a href="#/components/avatar?section=avatar-square-title">사각형 Avatar 예제 보기</a>
      </Section>
    </>
  );
}
