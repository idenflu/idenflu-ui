import * as React from "react";
import {
  Avatar,
  Badge,
  IconButton,
} from "@idenflu/idf-ui-react";
import { BellIcon, PackageIcon, MailIcon, DownloadIcon, EditIcon } from "@idenflu/idf-ui-react/icons";
import { ExampleFrame } from "../../../components/ExampleFrame";
import { Section } from "../../../components/Section";
import { ExampleSource } from "../../../components/ExampleSource";
import { BadgePlaygroundDemos } from "./playground-demo";
import { BadgeUsageGuide } from "./usage-guide";

export function BadgeOverlayDemos() {
  const [unread, setUnread] = React.useState(true);
  const [count, setCount] = React.useState(3);

  return (
    <>
      <Section
        id="badge-anchor"
        title="아이콘에 붙이는 배지"
        description="Badge로 대상을 감싸고 dot이나 count를 지정하면 오른쪽 위에 알림 표시를 겹칩니다. 숫자는 대상을 덜 가리도록 모서리에서 조금 바깥에 놓입니다. 버튼을 눌러 알림을 읽거나 개수를 바꿔도 포커스는 버튼에 남습니다."
      >
        <ExampleSource id="doc-components-badge-section-9" code={usage}>
          <div className="site-row">
            <Badge dot={unread}>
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
            </Badge>
            <Badge count={count} max={99}>
              <IconButton
                label={`배송 알림, ${count}개`}
                onClick={() => setCount((value) => (value === 3 ? 124 : 3))}
              >
                <PackageIcon />
              </IconButton>
            </Badge>
          </div>
        </ExampleSource>
        <p className="site-caption">
          알림이 없을 때도 대상을 Badge로 감싼 채 <code>dot</code>에 false를
          전달합니다. 감싸는 요소를 조건부로 바꾸면 대상이 다시 마운트되어
          포커스를 잃습니다. 표시는 <code>aria-hidden</code>이며 포인터를 받지
          않으므로, 알림의 의미는 대상의 접근 가능한 이름에 한 번만 적습니다.
        </p>
      </Section>
      <BadgeUsageGuide />
      <BadgePlaygroundDemos />
      <Section
        id="badge-count"
        title="점, 숫자, 최대값"
        description="유무만 알릴 때는 작은 점을, 개수는 count를 사용합니다. 한 자리 숫자는 원형, 여러 자리는 캡슐형이며 max보다 크면 max+로 표시합니다."
      >
        <ExampleFrame language="tsx" label="점, 숫자, 최대값 코드" code={countCode}>
          <div className="site-row" role="group" aria-label="알림 표시 비교">
            <Badge dot>
              <IconButton label="공지, 새 공지 있음">
                <BellIcon />
              </IconButton>
            </Badge>
            <Badge count={3} max={99}>
              <IconButton label="메시지, 읽지 않은 메시지 3개">
                <MailIcon />
              </IconButton>
            </Badge>
            <Badge count={124} max={99}>
              <IconButton label="배송, 처리할 배송 124개">
                <PackageIcon />
              </IconButton>
            </Badge>
            <Badge count={12} color="primary">
              <IconButton label="업데이트, 새 업데이트 12개">
                <DownloadIcon />
              </IconButton>
            </Badge>
          </div>
          <p className="site-caption">
            기본 색은 채운 <code>danger</code>입니다. 긴급하지 않은 개수는{" "}
            <code>color</code>로 바꿉니다. <code>max</code>를 지정하지 않으면
            숫자를 그대로 표시합니다.
          </p>
          <div className="site-row" role="group" aria-label="개수 0과 연한 배지">
            <Badge count={0}>
              <IconButton label="메시지, 읽지 않은 메시지 없음">
                <MailIcon />
              </IconButton>
            </Badge>
            <Badge count={5} color="info" variant="default">
              <IconButton label="댓글, 새 댓글 5개">
                <EditIcon />
              </IconButton>
            </Badge>
            <Badge count={5} dot>
              <IconButton label="공지, 새 공지 5개">
                <BellIcon />
              </IconButton>
            </Badge>
          </div>
          <p className="site-caption">
            <code>count</code>가 0 이하면 표시만 숨기고 대상은 그대로 둡니다.
            개수 배지는 <code>variant="default"</code>로 연하게 바꿀 수 있습니다.{" "}
            <code>count</code>와 <code>dot</code>을 함께 지정하면 개수가 0보다 클
            때만 숫자 대신 점을 표시합니다. <code>dot</code>만으로 붙일 대상은
            React 요소 하나여야 합니다.
          </p>
        </ExampleFrame>
      </Section>
      <Section
        id="badge-offset"
        title="위치 조정"
        description="offset을 생략하면 숫자는 top -6px·right -4px, 점은 모서리(0px)에 놓입니다. offset의 top, bottom, left, right를 px 단위로 지정해 옮기며, 위치를 옮겨도 대상의 클릭과 키보드 동작은 그대로입니다."
      >
        <ExampleFrame language="tsx" label="위치 조정 코드" code={offsetCode}>
          <div className="site-row" role="group" aria-label="배지 위치 비교">
            <Badge count={3}>
              <IconButton variant="outline" label="기본 위치, 알림 3개">
                <BellIcon />
              </IconButton>
            </Badge>
            <Badge count={3} offset={{ top: 0, right: 0 }}>
              <IconButton variant="outline" label="모서리 위치, 알림 3개">
                <BellIcon />
              </IconButton>
            </Badge>
            <Badge count={3} offset={{ top: -10, right: -10 }}>
              <IconButton variant="outline" label="바깥쪽 위치, 알림 3개">
                <BellIcon />
              </IconButton>
            </Badge>
            <Badge dot offset={{ top: 4, right: 4 }}>
              <IconButton variant="outline" label="안쪽 위치, 새 알림 있음">
                <BellIcon />
              </IconButton>
            </Badge>
            <Badge dot color="success" offset={{ bottom: 0, right: 0 }}>
              <Avatar shape="circle" role="img" aria-label="김민수, 접속 중">
                김
              </Avatar>
            </Badge>
          </div>
        </ExampleFrame>
        <p className="site-caption">
          각 축에서 한 방향을 지정합니다. offset을 지정하고 한 축을 생략하면 그
          축은 top 또는 right에서 0px을 적용하며, 음수는 바깥쪽으로 이동합니다. left와 right는 RTL에서도
          물리적 방향입니다.
        </p>
      </Section>
    </>
  );
}

const usage = `import { useState } from 'react';
import { Badge, Box, IconButton } from '@idenflu/idf-ui-react';
import { BellIcon, PackageIcon } from '@idenflu/idf-ui-react/icons';
import '@idenflu/idf-ui-react/styles.css';

export function BadgeExample() {
  const [unread, setUnread] = useState(true);
  const [count, setCount] = useState(3);
  return <Box display="flex" flexWrap="wrap" gap="var(--ids-space-02)">
    {/* 알림이 없어도 Badge를 유지하고 dot만 끕니다. 버튼이 다시 마운트되지 않아 포커스가 남습니다. */}
    <Badge dot={unread}>
      <IconButton
        label={unread ? '알림, 읽지 않은 알림 있음' : '알림, 읽지 않은 알림 없음'}
        onClick={() => setUnread(value => !value)}
      >
        <BellIcon />
      </IconButton>
    </Badge>
    <Badge count={count} max={99}>
      <IconButton
        label={\`배송 알림, \${count}개\`}
        onClick={() => setCount(value => (value === 3 ? 124 : 3))}
      >
        <PackageIcon />
      </IconButton>
    </Badge>
  </Box>;
}`;

const countCode = `import { Badge, IconButton } from "@idenflu/idf-ui-react";
import { BellIcon, MailIcon, PackageIcon, DownloadIcon, EditIcon } from "@idenflu/idf-ui-react/icons";

<Badge dot>
  <IconButton label="공지, 새 공지 있음"><BellIcon /></IconButton>
</Badge>
<Badge count={3} max={99}>
  <IconButton label="메시지, 읽지 않은 메시지 3개"><MailIcon /></IconButton>
</Badge>
<Badge count={124} max={99}>
  <IconButton label="배송, 처리할 배송 124개"><PackageIcon /></IconButton>
</Badge>
<Badge count={12} color="primary">
  <IconButton label="업데이트, 새 업데이트 12개"><DownloadIcon /></IconButton>
</Badge>

{/* 0 이하면 표시만 숨기고 대상은 유지합니다. */}
<Badge count={0}>
  <IconButton label="메시지, 읽지 않은 메시지 없음"><MailIcon /></IconButton>
</Badge>
{/* 개수 배지는 연한 외형으로 바꿀 수 있습니다. */}
<Badge count={5} color="info" variant="default">
  <IconButton label="댓글, 새 댓글 5개"><EditIcon /></IconButton>
</Badge>
{/* count와 dot을 함께 지정하면 개수가 0보다 클 때만 점을 표시합니다. */}
<Badge count={5} dot>
  <IconButton label="공지, 새 공지 5개"><BellIcon /></IconButton>
</Badge>`;

const offsetCode = `import { Avatar, Badge, IconButton } from "@idenflu/idf-ui-react";
import { BellIcon } from "@idenflu/idf-ui-react/icons";

<Badge count={3}>
  <IconButton variant="outline" label="기본 위치, 알림 3개"><BellIcon /></IconButton>
</Badge>
{/* offset을 생략한 숫자: top -6px, right -4px */}
<Badge count={3} offset={{ top: 0, right: 0 }}>
  <IconButton variant="outline" label="모서리 위치, 알림 3개"><BellIcon /></IconButton>
</Badge>
<Badge count={3} offset={{ top: -10, right: -10 }}>
  <IconButton variant="outline" label="바깥쪽 위치, 알림 3개"><BellIcon /></IconButton>
</Badge>
<Badge dot offset={{ top: 4, right: 4 }}>
  <IconButton variant="outline" label="안쪽 위치, 새 알림 있음"><BellIcon /></IconButton>
</Badge>
<Badge dot color="success" offset={{ bottom: 0, right: 0 }}>
  <Avatar shape="circle" role="img" aria-label="김민수, 접속 중">김</Avatar>
</Badge>`;
