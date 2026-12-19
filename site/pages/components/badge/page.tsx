import { Badge, CodeBlock, Icon } from "@idenflu/idf-ui-react";
import { Section } from "../../../components/Section";
import { APIReference } from "./api-reference";
import { StatusBadge } from "../../../status-definitions";
import { BadgeSizeDemos } from "./size-demo";

export function BadgeDemos() {
  return (
    <>
      <Section
        title="상태 배지"
        description="작업 상태를 색상과 짧은 문구로 함께 전달합니다."
      >
        <div className="site-row" role="group" aria-label="상태별 배지">
          <StatusBadge status="pending" />
          <StatusBadge status="progress" />
          <StatusBadge status="success" />
          <StatusBadge status="warning" />
          <StatusBadge status="error" />
        </div>
        <p className="site-caption">
          배지는 상태를 안내하는 표시입니다. 선택하거나 필터링할 때는 칩을
          사용합니다. 진행 중·검토 중·안내는 <code>color="info"</code>로
          표시해 앱이 브랜드 색을 바꿔도 Blue 상태색을 유지합니다.
        </p>
        <CodeBlock code={statusCode} language="tsx" copy aria-label="상태 배지 코드" />
      </Section>
      <Section
        title="반전 배지"
        description="상태색으로 배경을 채우고 글자색을 반전해 중요한 상태를 강조합니다."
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
        description="진행 상태와 주의·오류를 구분합니다. 검토 중은 진행 상태로, 검토가 필요한 조건은 주의 상태로 표시합니다. 같은 기준을 데이터그리드 셀에도 적용합니다."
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
        description="상품 정보나 예약 상태를 관련 텍스트 옆에 표시합니다."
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
      <Section
        id="badge-usage"
        title="사용 기준"
        description="Badge는 상태, 분류, 개수를 관련 텍스트나 아이콘 옆에 표시하는 span입니다."
      >
        <ul className="site-stack">
          <li>표시만 하는 정보에 사용합니다. 선택하거나 필터링하는 분류는 Chip을 사용합니다.</li>
          <li>상태는 색상만으로 구분하지 않고 문구를 함께 표시합니다. 같은 상태에는 같은 색상과 아이콘을 사용합니다.</li>
          <li>문장으로 설명해야 하는 안내나 오류는 Alert를 사용합니다. 처리 중인 요청의 로딩 표시는 Spinner를 사용합니다.</li>
          <li>아이콘 버튼에 개수나 점을 겹칠 때는 BadgeAnchor를 사용하고, 배지의 의미를 버튼 이름에 포함합니다.</li>
        </ul>
      </Section>
      <APIReference />
    </>
  );
}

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
