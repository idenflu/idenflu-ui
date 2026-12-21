import {
  Badge,
  CodeBlock,
  Icon,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHeader,
  TableHeaderCell,
  TableRow,
} from "@idenflu/idf-ui-react";
import { Section } from "../../../components/Section";
import { APIReference } from "./api-reference";
import { LegacyStatusBadge as StatusBadge } from "./legacy-status-badge";
import { BadgeOverlayDemos } from "./overlay-demo";
import { BadgeSizeDemos } from "./size-demo";

export function BadgeDemos() {
  return (
    <>
      <BadgeOverlayDemos />
      <Section
        id="badge-usage"
        title="사용 기준"
        description="Badge는 아이콘, 버튼, 아바타 같은 대상 위에 알림 개수나 점을 겹쳐 표시합니다."
      >
        <ul className="site-stack">
          <li>대상을 Badge로 감싸고 개수는 count, 유무는 dot으로 표시합니다. 기본 위치는 대상의 오른쪽 위이며, 숫자는 모서리에서 조금 바깥(top -6px, right -4px)에 놓입니다.</li>
          <li>표시는 aria-hidden이므로 “읽지 않은 알림 3개”처럼 알림의 의미를 대상의 접근 가능한 이름에 포함합니다.</li>
          <li>알림 유무가 바뀌는 대상은 Badge로 계속 감싸고 dot이나 count 값만 바꿉니다. 대상이 다시 마운트되지 않아 포커스가 유지됩니다.</li>
          <li>‘진행 중’, ‘완료’, ‘NEW’처럼 독립적인 상태·분류 문구는 읽기 전용 Chip을 사용합니다. 선택하거나 삭제하는 분류도 Chip입니다.</li>
          <li>문장으로 설명해야 하는 안내나 오류는 Alert를 사용합니다. 처리 중인 요청의 로딩 표시는 Spinner를 사용합니다.</li>
        </ul>
      </Section>
      <Section
        id="badge-compat"
        title="이전 사용법과 호환"
        description="텍스트 Badge, 독립 dot, BadgeAnchor는 계속 동작합니다. 새 화면에서는 상태·분류 문구를 Chip으로, 대상에 붙는 알림을 대상을 감싸는 Badge로 작성하세요. 아래 섹션은 이전 방식의 예제입니다."
      >
        <TableContainer label="이전 Badge 사용법과 새 사용법">
          <Table>
            <caption className="sr-only">이전 Badge 사용법과 대응하는 새 사용법</caption>
            <TableHeader>
              <TableRow>
                <TableHeaderCell scope="col">용도</TableHeaderCell>
                <TableHeaderCell scope="col">이전</TableHeaderCell>
                <TableHeaderCell scope="col">새 사용법</TableHeaderCell>
              </TableRow>
            </TableHeader>
            <TableBody>
              <TableRow>
                <TableHeaderCell scope="row">상태·분류 문구</TableHeaderCell>
                <TableCell><code>{'<Badge color="success">완료</Badge>'}</code></TableCell>
                <TableCell><code>{'<Chip color="success">완료</Chip>'}</code></TableCell>
              </TableRow>
              <TableRow>
                <TableHeaderCell scope="row">강조한 상태</TableHeaderCell>
                <TableCell><code>variant="fill"</code> Badge</TableCell>
                <TableCell><code>variant="fill"</code> Chip. <code>default</code>는 <code>soft</code>에 대응합니다.</TableCell>
              </TableRow>
              <TableRow>
                <TableHeaderCell scope="row">대상 위의 개수</TableHeaderCell>
                <TableCell>BadgeAnchor의 <code>badge</code>에 숫자 Badge</TableCell>
                <TableCell><code>{"<Badge count={n} max={99}>대상</Badge>"}</code></TableCell>
              </TableRow>
              <TableRow>
                <TableHeaderCell scope="row">대상 위의 점</TableHeaderCell>
                <TableCell>BadgeAnchor의 <code>badge</code>에 <code>dot</code> Badge</TableCell>
                <TableCell><code>{"<Badge dot={hasUnread}>대상</Badge>"}</code></TableCell>
              </TableRow>
              <TableRow>
                <TableHeaderCell scope="row">위치 조정</TableHeaderCell>
                <TableCell>BadgeAnchor <code>offset</code></TableCell>
                <TableCell>Badge <code>offset</code>. 같은 BadgeAnchorOffset 값입니다.</TableCell>
              </TableRow>
            </TableBody>
          </Table>
        </TableContainer>
        <p className="site-caption">
          새 Badge에서 <code>children</code>은 표시할 문구가 아니라 배지를 붙일
          대상입니다. 요소 하나를 children으로 넘기면서 <code>count</code>나{" "}
          <code>dot</code>, <code>offset</code>을 지정하면 대상으로 처리합니다.
          <code>dot={"{false}"}</code>를 명시해도 같으므로, 요소 하나를 담은 이전
          텍스트 Badge를 유지하려면 <code>dot</code>을 생략합니다.
          전환 예제는 Chips 문서의 ‘Badge에서 옮기기’에도 있습니다.
        </p>
        <CodeBlock code={compatCode} language="tsx" copy aria-label="이전 사용법과 호환 코드" />
      </Section>
      <Section
        title="상태 배지"
        description="이전 방식입니다. 작업 상태를 색상과 짧은 문구로 함께 전달합니다. 새 화면에는 읽기 전용 Chip을 사용하세요."
      >
        <div className="site-row" role="group" aria-label="상태별 배지">
          <StatusBadge status="pending" />
          <StatusBadge status="progress" />
          <StatusBadge status="success" />
          <StatusBadge status="warning" />
          <StatusBadge status="error" />
        </div>
        <p className="site-caption">
          텍스트 Badge는 호환을 위해 유지합니다. 진행 중·검토 중·안내는 <code>color="info"</code>로
          표시해 앱이 브랜드 색을 바꿔도 Blue 상태색을 유지합니다.
        </p>
        <CodeBlock code={statusCode} language="tsx" copy aria-label="상태 배지 코드" />
      </Section>
      <Section
        title="반전 배지"
        description="이전 방식입니다. 상태색으로 배경을 채우고 글자색을 반전해 중요한 상태를 강조합니다. Chip에서는 variant=fill이 대응합니다."
      >
        <div
          className="site-row"
          role="group"
          aria-label="반전 상태별 배지"
        >
          <StatusBadge status="pending" variant="fill" />
          <StatusBadge status="progress" variant="fill" />
          <StatusBadge status="success" variant="fill" />
          <StatusBadge status="warning" variant="fill" />
          <StatusBadge status="error" variant="fill" />
        </div>
        <div
          className="site-row"
          role="group"
          aria-label="아이콘 반전 배지"
        >
          <StatusBadge status="success" variant="fill" />
          <StatusBadge status="error" variant="fill">
            점검 필요
          </StatusBadge>
        </div>
        <p className="site-caption">
          <code>variant="fill"</code>로 반전 스타일을 사용합니다. 기본값인{" "}
          <code>variant="default"</code>는 연한 배경을 표시합니다. 색상은{" "}
          <code>color</code>로 지정합니다.
        </p>
        <CodeBlock code={fillCode} language="tsx" copy aria-label="반전 배지 코드" />
      </Section>
      <BadgeSizeDemos />
      <Section
        id="workflow-status-badges"
        title="업무 상태 배지"
        description="이전 방식입니다. 진행 상태와 주의·오류를 구분합니다. 같은 기준의 Chip 예제는 Chips 문서의 업무 상태 칩에 있습니다."
      >
        <div
          className="site-row"
          role="group"
          aria-label="업무 상태별 배지"
        >
          <StatusBadge status="review" />
          <StatusBadge status="paused" />
          <StatusBadge status="inactive" />
          <StatusBadge status="blocked" />
          <StatusBadge status="blocked" variant="fill" />
        </div>
        <p className="site-caption">
          기본과 반전 스타일 모두 같은 상태 아이콘을 사용합니다.
        </p>
        <CodeBlock code={workflowCode} language="tsx" copy aria-label="업무 상태 배지 코드" />
      </Section>
      <Section
        title="카테고리와 아이콘 배지"
        description="이전 방식입니다. 상품 정보나 예약 상태를 관련 텍스트 옆에 표시합니다. 새 화면에는 읽기 전용 Chip을 사용하세요."
      >
        <div className="site-row">
          <span>여름 셔츠</span>
          <Badge color="primary">NEW</Badge>
          <Badge color="success" shape="pill">
            무료배송
          </Badge>
          <Badge color="primary">
            <Icon name="calendar" />
            예약됨
          </Badge>
        </div>
        <p className="site-caption">
          <code>color="primary"</code>는 브랜드 강조에 사용합니다. 기본·반전·점
          배지 모두 브랜드 단계를 따르므로 앱의 브랜드 색과 함께 바뀝니다.
        </p>
        <CodeBlock code={categoryCode} language="tsx" copy aria-label="카테고리와 아이콘 배지 코드" />
      </Section>
      <APIReference />
    </>
  );
}

const compatCode = `import { Badge, Chip, Icon, IconButton } from "@idenflu/idf-ui-react";

// 이전: 상태 문구
<Badge color="info"><Icon name="circle-dot" />진행 중</Badge>
// 이후: 읽기 전용 Chip
<Chip color="info"><Icon name="circle-dot" />진행 중</Chip>

// 이전: BadgeAnchor와 Badge 조합
<BadgeAnchor
  badge={<Badge color="danger" size="sm" variant="fill" shape="pill" aria-hidden max={99}>{unread}</Badge>}
>
  <IconButton label={\`읽지 않은 알림 \${unread}개\`}><Icon name="bell" /></IconButton>
</BadgeAnchor>
// 이후: 대상을 감싸는 Badge
<Badge count={unread} max={99}>
  <IconButton label={\`읽지 않은 알림 \${unread}개\`}><Icon name="bell" /></IconButton>
</Badge>

// 이전: 조건부 점
<BadgeAnchor badge={hasUnread ? <Badge color="danger" dot aria-hidden /> : null}>
  <IconButton label={hasUnread ? "알림, 읽지 않은 알림 있음" : "알림"}><Icon name="bell" /></IconButton>
</BadgeAnchor>
// 이후: dot에 boolean을 전달하고, 점이 사라지면 이름도 함께 바꿉니다.
<Badge dot={hasUnread}>
  <IconButton label={hasUnread ? "알림, 읽지 않은 알림 있음" : "알림"}><Icon name="bell" /></IconButton>
</Badge>

// 요소 하나를 담은 텍스트 Badge를 유지하려면 dot을 생략합니다. dot={false}는 대상을 감싸는 Badge가 됩니다.
<Badge color="info"><strong>NEW</strong></Badge>`;

const statusCode = `import { Badge, Icon } from "@idenflu/idf-ui-react";

<Badge><Icon name="circle-dashed" />대기</Badge>
<Badge color="info"><Icon name="circle-dot" />진행 중</Badge>
<Badge color="success"><Icon name="check-circle" />완료</Badge>
<Badge color="warning"><Icon name="warning" />주의</Badge>
<Badge color="danger"><Icon name="x-circle" />오류</Badge>`;

const fillCode = `import { Badge, Icon } from "@idenflu/idf-ui-react";

<Badge variant="fill"><Icon name="circle-dashed" />대기</Badge>
<Badge color="info" variant="fill"><Icon name="circle-dot" />진행 중</Badge>
<Badge color="success" variant="fill"><Icon name="check-circle" />완료</Badge>
<Badge color="warning" variant="fill"><Icon name="warning" />주의</Badge>
<Badge color="danger" variant="fill"><Icon name="x-circle" />오류</Badge>

<Badge color="danger" variant="fill"><Icon name="x-circle" />점검 필요</Badge>`;

const workflowCode = `import { Badge, Icon } from "@idenflu/idf-ui-react";

<Badge color="info"><Icon name="circle-dot" />검토 중</Badge>
<Badge><Icon name="pause-circle" />보류</Badge>
<Badge><Icon name="minus-circle" />비활성</Badge>
<Badge color="danger"><Icon name="ban" />차단</Badge>
<Badge color="danger" variant="fill"><Icon name="ban" />차단</Badge>`;

const categoryCode = `import { Badge, Icon } from "@idenflu/idf-ui-react";

<span>여름 셔츠</span>
<Badge color="primary">NEW</Badge>
<Badge color="success" shape="pill">무료배송</Badge>
<Badge color="primary"><Icon name="calendar" />예약됨</Badge>`;
