import { ExampleSource } from "../../../components/ExampleSource";
import { PopupPlacementDemos } from "../../../convenience-api-demos";
import * as React from "react";
import { Button, DropdownMenu, DropdownMenuDivider, DropdownMenuItem, Icon } from "@idenflu/idf-ui-react";
import { Section } from "../../../components/Section";
import { APIReference, KeyboardReference } from "./api-reference";

export function MenuDemos() {
  const [feedback, setFeedback] = React.useState("");
  return (
    <>
      <Section
        title="작업 메뉴"
        description="관련 동작을 아이콘과 함께 메뉴에 묶습니다. 방향키나 항목의 첫 글자로 이동하고 Enter로 선택하거나 Escape로 닫을 수 있습니다."
      >
        <div className="site-row">
          <DropdownMenu
            trigger={<Button>더보기</Button>}
            label="작업 메뉴"
            onSelect={(value) => setFeedback(`${value} 동작을 선택했습니다.`)}
          >
            <DropdownMenuItem value="수정" icon={<Icon name="settings" />}>
              수정
            </DropdownMenuItem>
            <DropdownMenuItem value="복사" icon={<Icon name="copy" />}>
              복사
            </DropdownMenuItem>
            <DropdownMenuItem value="공유" disabled icon={<Icon name="link" />}>
              공유
            </DropdownMenuItem>
            <DropdownMenuDivider />
            <DropdownMenuItem
              value="삭제"
              color="danger"
              icon={<Icon name="trash" />}
            >
              삭제
            </DropdownMenuItem>
          </DropdownMenu>
        </div>
        <h3>항목 밀도</h3>
        <div className="site-row">
          {(["sm", "md", "lg"] as const).map((density) => (
            <DropdownMenu
              key={density}
              density={density}
              trigger={<Button variant="outline">{density.toUpperCase()}</Button>}
              label={`${density.toUpperCase()} 작업 메뉴`}
              onSelect={(value) => setFeedback(`${value} 동작을 선택했습니다.`)}
            >
              <DropdownMenuItem value="수정">수정</DropdownMenuItem>
              <DropdownMenuItem value="복사">복사</DropdownMenuItem>
            </DropdownMenu>
          ))}
        </div>
        <p role="status" className="component-helper">
          {feedback}
        </p>
        <ExampleSource id="doc-components-dropdown-menu-section-4" code={usage} />
      </Section>
      <PopupPlacementDemos kind="menu" />
      <APIReference />
      <KeyboardReference />
    </>
  );
}

export const usage = `import { useState } from 'react';
import { Button, DropdownMenu, DropdownMenuDivider, DropdownMenuItem, Icon } from '@idenflu/idf-ui-react';
import '@idenflu/idf-ui-react/styles.css';

const items = [
  { value: 'edit', label: '수정', icon: <Icon name="settings" /> },
  { value: 'copy', label: '복사', icon: <Icon name="copy" /> },
  { value: 'share', label: '공유', disabled: true, icon: <Icon name="link" /> },
];

export function MenuExample() {
  const [action, setAction] = useState('');
  return <>
    <DropdownMenu trigger={<Button variant="outline">더보기</Button>} label="프로젝트 작업" placement="bottom-end" onSelect={setAction}>
      {items.map(item => <DropdownMenuItem key={item.value} value={item.value} icon={item.icon} disabled={item.disabled}>{item.label}</DropdownMenuItem>)}
      <DropdownMenuDivider />
      <DropdownMenuItem value="delete" color="danger" icon={<Icon name="trash" />}>삭제</DropdownMenuItem>
    </DropdownMenu>
    <p role="status">{action === 'edit' ? '수정을 선택했습니다.' :
                      action === 'copy' ? '복사를 선택했습니다.' :
                      action === 'delete' ? '삭제를 선택했습니다.' : ''}</p>
  </>;
}`;
