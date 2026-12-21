import {
  Grid,
  Badge,
  BadgeAnchor,
  CodeBlock,
  Icon,
  IconButton,
  Table,
  TableContainer,
  TableHeader,
  TableBody,
  TableRow,
  TableHeaderCell,
  TableCell,
} from "@idenflu/idf-ui-react";
import { Section } from "../../../components/Section";
import { LegacyStatusBadge as StatusBadge } from "./legacy-status-badge";
import { BellIcon } from "@idenflu/idf-ui-react/icons";

const sizes = [
  { size: "sm", height: 20, font: 12, line: 16, icon: 12, padding: 6 },
  { size: "md", height: 24, font: 13, line: 18, icon: 14, padding: 8 },
  { size: "lg", height: 28, font: 14, line: 20, icon: 16, padding: 10 },
] as const;

export function BadgeSizeDemos() {
  return (
    <>
      <Section
        id="badge-sizes"
        title="배지 사이즈"
        description="이전 방식의 텍스트 Badge 크기입니다. SM·MD·LG에 같은 상태색과 표현을 적용합니다. 새 화면의 상태 문구는 Chip의 size를 사용하세요."
      >
        <Grid
          container
          columns={{ xs: 1, md: 3 }}
          gap={24}
          alignItems="start"
          className="site-size-grid"
        >
          {sizes.map(({ size }) => (
            <div
              key={size}
              className="site-stack"
              role="group"
              aria-label={`${size.toUpperCase()} 배지`}
            >
              <h3 className="site-example-title">
                {size.toUpperCase()}
                {size === "md" ? " · 기본" : ""}
              </h3>
              <div className="site-row">
                <Badge size={size} color="success">
                  완료
                </Badge>
                <StatusBadge size={size} status="success" />
                <StatusBadge size={size} status="success" variant="fill" />
              </div>
            </div>
          ))}
        </Grid>
        <TableContainer label="Badge 기본 크기">
          <Table>
            <caption className="sr-only">
              기본 설정에서의 배지 크기, 단위 px
            </caption>
            <TableHeader>
              <TableRow>
                <TableHeaderCell scope="col">크기</TableHeaderCell>
                <TableHeaderCell scope="col">높이</TableHeaderCell>
                <TableHeaderCell scope="col">글자</TableHeaderCell>
                <TableHeaderCell scope="col">행간</TableHeaderCell>
                <TableHeaderCell scope="col">아이콘</TableHeaderCell>
                <TableHeaderCell scope="col">좌우 여백</TableHeaderCell>
              </TableRow>
            </TableHeader>
            <TableBody>
              {sizes.map(({ size, height, font, line, icon, padding }) => (
                <TableRow key={size}>
                  <TableHeaderCell scope="row">
                    <code>{size}</code>
                  </TableHeaderCell>
                  <TableCell>{height}px</TableCell>
                  <TableCell>{font}px</TableCell>
                  <TableCell>{line}px</TableCell>
                  <TableCell>{icon}px</TableCell>
                  <TableCell>{padding}px</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableContainer>
        <p className="site-caption">
          표는 기본 설정 기준입니다. 문서와 설치한 패키지는 같은 크기 규칙을
          사용합니다. 사용자 글자 크기·행간 설정에 따라 글자와 높이가 커져도
          내용이 잘리지 않도록 여유를 유지합니다.
        </p>
        <CodeBlock code={sizeCode} language="tsx" copy aria-label="배지 사이즈 코드" />
      </Section>
      <Section
        id="badge-size-inheritance"
        title="배지 크기 상속"
        description="이전 방식의 텍스트 Badge는 size를 생략하면 상위 data-size를 따릅니다. 읽기 전용 Chip도 같은 방식으로 크기를 상속합니다."
      >
        <div
          className="site-row"
          role="group"
          aria-label="SM 상위 크기와 명시한 배지 크기"
          data-size="sm"
        >
          <StatusBadge status="success">SM 상속</StatusBadge>
          <StatusBadge status="success" size="md">
            MD 지정
          </StatusBadge>
          <StatusBadge status="success" size="lg">
            LG 지정
          </StatusBadge>
        </div>
        <TableContainer label="SM 밀도 표의 배지 크기">
          <Table size="sm">
            <caption className="sr-only">
              SM 밀도 표에서 명시한 SM·MD·LG 배지 비교
            </caption>
            <TableHeader>
              <TableRow>
                <TableHeaderCell scope="col">size="sm"</TableHeaderCell>
                <TableHeaderCell scope="col">size="md"</TableHeaderCell>
                <TableHeaderCell scope="col">size="lg"</TableHeaderCell>
              </TableRow>
            </TableHeader>
            <TableBody>
              <TableRow>
                <TableCell>
                  <StatusBadge status="success" size="sm">
                    SM 지정
                  </StatusBadge>
                </TableCell>
                <TableCell>
                  <StatusBadge status="success" size="md">
                    MD 지정
                  </StatusBadge>
                </TableCell>
                <TableCell>
                  <StatusBadge status="success" size="lg">
                    LG 지정
                  </StatusBadge>
                </TableCell>
              </TableRow>
            </TableBody>
          </Table>
        </TableContainer>
        <CodeBlock code={inheritanceCode} language="tsx" copy aria-label="배지 크기 상속 코드" />
      </Section>
      <Section
        id="badge-anchor-compat"
        title="BadgeAnchor"
        description="이전 방식입니다. BadgeAnchor의 badge에 Badge를 전달해 기준 요소에 겹칩니다. 계속 동작하지만 새 화면에는 대상을 감싸는 Badge의 count·dot·offset을 사용하세요."
      >
        <div className="site-row" role="group" aria-label="BadgeAnchor 예제">
          <BadgeAnchor
            badge={<Badge color="danger" size="sm" dot aria-hidden />}
            offset={{ top: 2, right: 2 }}
          >
            <IconButton label="이전 방식 알림, 읽지 않은 알림 있음">
              <BellIcon />
            </IconButton>
          </BadgeAnchor>
          <BadgeAnchor
            badge={
              <Badge
                color="primary"
                size="sm"
                variant="fill"
                shape="pill"
                aria-hidden
                max={99}
              >
                {124}
              </Badge>
            }
            offset={{ top: -2, right: -2 }}
          >
            <IconButton label="이전 방식 배송 알림, 124개">
              <Icon name="package" />
            </IconButton>
          </BadgeAnchor>
        </div>
        <CodeBlock code={anchorCode} language="tsx" copy aria-label="BadgeAnchor 코드" />
      </Section>
    </>
  );
}

const sizeCode = `import { Badge, Icon } from "@idenflu/idf-ui-react";

<Badge size="sm" color="success">완료</Badge>
<Badge size="sm" color="success"><Icon name="check-circle" />완료</Badge>
<Badge size="sm" color="success" variant="fill"><Icon name="check-circle" />완료</Badge>

<Badge size="md" color="success">완료</Badge>
<Badge size="md" color="success"><Icon name="check-circle" />완료</Badge>
<Badge size="md" color="success" variant="fill"><Icon name="check-circle" />완료</Badge>

<Badge size="lg" color="success">완료</Badge>
<Badge size="lg" color="success"><Icon name="check-circle" />완료</Badge>
<Badge size="lg" color="success" variant="fill"><Icon name="check-circle" />완료</Badge>`;

const inheritanceCode = `import {
  Badge,
  Icon,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableRow,
} from "@idenflu/idf-ui-react";

<div data-size="sm">
  <Badge color="success"><Icon name="check-circle" />SM 상속</Badge>
  <Badge size="md" color="success"><Icon name="check-circle" />MD 지정</Badge>
  <Badge size="lg" color="success"><Icon name="check-circle" />LG 지정</Badge>
</div>

<TableContainer label="SM 밀도 표의 배지 크기">
  <Table size="sm">
    <TableBody>
      <TableRow>
        <TableCell><Badge size="sm" color="success"><Icon name="check-circle" />SM 지정</Badge></TableCell>
        <TableCell><Badge size="md" color="success"><Icon name="check-circle" />MD 지정</Badge></TableCell>
        <TableCell><Badge size="lg" color="success"><Icon name="check-circle" />LG 지정</Badge></TableCell>
      </TableRow>
    </TableBody>
  </Table>
</TableContainer>`;

const anchorCode = `import { Badge, BadgeAnchor, Icon, IconButton } from "@idenflu/idf-ui-react";

// 이전 방식: 호환을 위해 유지합니다.
<BadgeAnchor
  badge={<Badge color="danger" size="sm" dot aria-hidden />}
  offset={{ top: 2, right: 2 }}
>
  <IconButton label="알림, 읽지 않은 알림 있음"><Icon name="bell" /></IconButton>
</BadgeAnchor>
<BadgeAnchor
  badge={
    <Badge color="primary" size="sm" variant="fill" shape="pill" aria-hidden max={99}>
      {124}
    </Badge>
  }
  offset={{ top: -2, right: -2 }}
>
  <IconButton label="배송 알림, 124개"><Icon name="package" /></IconButton>
</BadgeAnchor>

// 새 방식
<Badge dot offset={{ top: 2, right: 2 }}>
  <IconButton label="알림, 읽지 않은 알림 있음"><Icon name="bell" /></IconButton>
</Badge>
<Badge count={124} max={99} color="primary" offset={{ top: -2, right: -2 }}>
  <IconButton label="배송 알림, 124개"><Icon name="package" /></IconButton>
</Badge>`;
