import * as React from "react";
import {
  Grid,
  Badge,
  BadgeAnchor,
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
import { ExampleSource } from "../../../components/ExampleSource";
import { StatusBadge } from "../../../status-definitions";
import { BellIcon } from "@idenflu/idf-ui-react/icons";

const sizes = [
  { size: "sm", height: 20, font: 12, line: 16, icon: 12, padding: 6 },
  { size: "md", height: 24, font: 13, line: 18, icon: 14, padding: 8 },
  { size: "lg", height: 28, font: 14, line: 20, icon: 16, padding: 10 },
] as const;

const props = [
  [
    "size",
    '"sm" | "md" | "lg" · 선택',
    "명시한 크기를 적용합니다. 생략하면 상위 data-size를 따르고, 상위 크기가 없으면 md를 사용합니다.",
  ],
  [
    "color",
    '"neutral" | "primary" | "success" | "warning" | "danger" · 기본: neutral',
    "표시할 정보의 의미에 맞는 색상입니다.",
  ],
  [
    "variant",
    '"default" | "fill" · 기본: default',
    "default는 연한 배경, fill은 상태색으로 채운 배경을 사용합니다.",
  ],
  [
    "rounded",
    "boolean · 기본: false",
    "라벨과 숫자 배지의 양끝을 둥글게 표시합니다.",
  ],
  [
    "dot",
    "boolean · 기본: false",
    "내용 없이 채워진 원을 표시합니다. sm/md/lg 지름은 6/8/10px입니다.",
  ],
  [
    "max",
    "number · 선택",
    "children가 숫자이고 이 값보다 크면 max+로 표시합니다. 문구와 아이콘은 바꾸지 않습니다.",
  ],
  [
    "children",
    "ReactNode",
    "짧은 문구, 숫자 또는 문구와 함께 쓰는 장식 아이콘입니다.",
  ],
  ["className", "string · 선택", "배지 span에 추가할 CSS 클래스입니다."],
  [
    "일반 HTML 속성",
    "span 속성 일부",
    "id, title, aria-*, data-* 같은 표시용 속성을 전달합니다.",
  ],
] as const;

export function BadgeSizeDemos() {
  const [unread, setUnread] = React.useState(true);
  const [count, setCount] = React.useState(3);

  return (
    <>
      <Section
        id="badge-sizes"
        title="배지 사이즈"
        description="SM·MD·LG에 같은 상태색과 표현을 적용합니다. 주변 글자와 정보 밀도에 맞춰 크기를 선택하세요."
      >
        <Grid
          columns={{ base: 1, sm: 3 }}
          gap={6}
          alignItems="start"
          className="react-studio-size-grid"
        >
          {sizes.map(({ size }) => (
            <div
              key={size}
              className="react-studio-stack"
              role="group"
              aria-label={`${size.toUpperCase()} 배지`}
            >
              <h3 className="react-studio-example-title">
                {size.toUpperCase()}
                {size === "md" ? " · 기본" : ""}
              </h3>
              <div className="react-studio-row">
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
        <p className="react-studio-caption">
          표는 기본 설정 기준입니다. 문서와 설치한 패키지는 같은 크기 규칙을
          사용합니다. 사용자 글자 크기·행간 설정에 따라 글자와 높이가 커져도
          내용이 잘리지 않도록 여유를 유지합니다.
        </p>
      </Section>
      <Section
        id="badge-size-inheritance"
        title="배지 크기 상속"
        description="size를 생략한 배지는 상위 data-size를 따릅니다. 밀도가 높은 표에서 작은 배지를 표시하려면 size를 sm으로 지정합니다."
      >
        <div
          className="react-studio-row"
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
          <Table density="sm">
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
      </Section>
      <Section
        id="badge-anchor"
        title="아이콘에 붙이는 배지"
        description="BadgeAnchor는 기준 요소에 배지를 겹칩니다. offset의 top, bottom, left, right를 px 단위로 조정합니다."
      >
        <div className="react-studio-row">
          <BadgeAnchor
            badge={
              unread ? <Badge color="danger" size="sm" dot aria-hidden /> : null
            }
            offset={{ top: 2, right: 2 }}
          >
            <IconButton
              label={
                unread
                  ? "알림, 읽지 않은 알림 있음"
                  : "알림, 읽지 않은 알림 없음"
              }
              onClick={() => setUnread((value) => !value)}
            >
              <BellIcon />
            </IconButton>
          </BadgeAnchor>
          <BadgeAnchor
            badge={
              <Badge
                color="primary"
                size="sm"
                variant="fill"
                rounded
                aria-hidden
                max={99}
              >
                {count}
              </Badge>
            }
            offset={{ top: -2, right: -2 }}
          >
            <IconButton
              label={`배송 알림, ${count}개`}
              onClick={() => setCount((value) => (value === 3 ? 124 : 3))}
            >
              <Icon name="package" />
            </IconButton>
          </BadgeAnchor>
        </div>
        <p className="react-studio-caption">
          각 축에서 한 방향을 지정합니다. 생략한 축은 top 또는 right에서 0px을
          적용하며, 음수는 바깥쪽으로 이동합니다.
        </p>
        <ExampleSource id="doc-components-badge-section-9" code={usage} />
      </Section>
      <Section
        id="badge-api"
        title="Badge 속성"
        description="Badge는 상태, 분류, 알림 개수를 표시하는 span입니다. 클릭하거나 선택하는 분류에는 Chip을 사용하세요."
      >
        <TableContainer label="Badge 속성">
          <Table>
            <caption className="sr-only">Badge 속성, 타입과 기본값</caption>
            <TableHeader>
              <TableRow>
                <TableHeaderCell scope="col">속성</TableHeaderCell>
                <TableHeaderCell scope="col">타입 · 기본값</TableHeaderCell>
                <TableHeaderCell scope="col">설명</TableHeaderCell>
              </TableRow>
            </TableHeader>
            <TableBody>
              {props.map(([name, type, description]) => (
                <TableRow key={name}>
                  <TableHeaderCell scope="row">
                    <code>{name}</code>
                  </TableHeaderCell>
                  <TableCell>
                    <code>{type}</code>
                  </TableCell>
                  <TableCell>{description}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableContainer>
        <p className="react-studio-caption">
          <code>size</code>를 선택하면 높이, 글자, 아이콘, 점과 여백이 함께
          조정됩니다.
        </p>
      </Section>
    </>
  );
}

const usage = `import { Badge, BadgeAnchor, Icon, IconButton } from '@idenflu/idf-ui-react';
import '@idenflu/idf-ui-react/styles.css';

export function BadgeExample() {
  return <div style={{ display: 'grid', gap: 16 }}>
    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
      <Badge size="sm" color="warning">검토 필요</Badge>
      <Badge size="md" color="warning"><Icon name="warning" />검토 필요</Badge>
      <Badge size="lg" color="warning" variant="fill"><Icon name="warning" />검토 필요</Badge>
      <Badge><Icon name="circle-dashed" />대기</Badge>
      <Badge color="primary"><Icon name="circle-dot" />진행 중</Badge>
      <Badge><Icon name="pause-circle" />보류</Badge>
      <Badge color="danger"><Icon name="x-circle" />오류</Badge>
      <Badge color="primary">NEW</Badge>
      <Badge color="success" rounded>무료배송</Badge>
    </div>
    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
      <IconButton label="알림, 읽지 않은 알림 있음">
        <BadgeAnchor badge={<Badge color="danger" size="sm" dot aria-hidden />} offset={{ top: -2, right: -2 }}>
          <Icon name="bell" />
        </BadgeAnchor>
      </IconButton>
      <IconButton label="배송 알림, 124개">
        <BadgeAnchor badge={<Badge color="primary" size="sm" variant="fill" rounded aria-hidden max={99}>124</Badge>} offset={{ bottom: -4, right: -8 }}>
          <Icon name="package" />
        </BadgeAnchor>
      </IconButton>
    </div>
    <div data-size="sm" style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
      <Badge color="success"><Icon name="check-circle" />SM 상속</Badge>
      <Badge size="md" color="success"><Icon name="check-circle" />MD 지정</Badge>
    </div>
  </div>;
}`;
