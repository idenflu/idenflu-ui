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
          {(["sm", "md", "lg"] as const).map((size) => (
            <DropdownMenu
              key={size}
              size={size}
              trigger={<Button variant="outline">{size.toUpperCase()}</Button>}
              label={`${size.toUpperCase()} 작업 메뉴`}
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
      <Section
        id="dropdown-menu-usage-guide"
        numbered={false}
        title="사용 기준"
        description="버튼 하나에서 실행할 동작이 여러 개일 때 DropdownMenu로 묶습니다. 항목을 실행하면 메뉴를 닫습니다."
      >
        <ul>
          <li>자주 쓰는 동작이 두세 개뿐이라면 메뉴에 숨기지 않고 Button이나 ButtonGroup으로 보여 줍니다.</li>
          <li>체크박스나 입력처럼 여러 값을 바꾼 뒤 적용해야 한다면 Popover를 사용합니다.</li>
          <li>폼에 제출할 값을 고르는 경우에는 Select를, 보기 방식처럼 항상 보이는 선택지는 Segmented를 사용합니다.</li>
          <li>삭제처럼 되돌리기 어려운 항목은 color="danger"로 표시하고 DropdownMenuDivider로 다른 항목과 구분합니다.</li>
        </ul>
      </Section>
      <APIReference />
      <KeyboardReference />
    </>
  );
}

export const usage = `import { useState } from 'react';
import { Button, DropdownMenu, DropdownMenuDivider, DropdownMenuItem, Icon } from '@idenflu/idf-ui-react';
import '@idenflu/idf-ui-react/styles.css';

export function MenuExample() {
  const [action, setAction] = useState('');
  return <>
    <DropdownMenu trigger={<Button>더보기</Button>} label="작업 메뉴" onSelect={setAction}>
      <DropdownMenuItem value="edit" icon={<Icon name="settings" />}>수정</DropdownMenuItem>
      <DropdownMenuItem value="copy" icon={<Icon name="copy" />}>복사</DropdownMenuItem>
      <DropdownMenuItem value="share" disabled icon={<Icon name="link" />}>공유</DropdownMenuItem>
      <DropdownMenuDivider />
      <DropdownMenuItem value="delete" color="danger" icon={<Icon name="trash" />}>삭제</DropdownMenuItem>
    </DropdownMenu>
    <p role="status">{action === 'edit' ? '수정을 선택했습니다.' :
                      action === 'copy' ? '복사를 선택했습니다.' :
                      action === 'delete' ? '삭제를 선택했습니다.' : ''}</p>
  </>;
}

// 항목 밀도: size로 메뉴 항목 높이를 sm·md·lg 중에서 정합니다. 기본값은 md입니다.
export function MenuSizeExample({ onSelect }: { onSelect: (value: string) => void }) {
  return <>
    {(['sm', 'md', 'lg'] as const).map(size => (
      <DropdownMenu key={size} size={size} trigger={<Button variant="outline">{size.toUpperCase()}</Button>}
                    label={\`\${size.toUpperCase()} 작업 메뉴\`} onSelect={onSelect}>
        <DropdownMenuItem value="edit">수정</DropdownMenuItem>
        <DropdownMenuItem value="copy">복사</DropdownMenuItem>
      </DropdownMenu>
    ))}
  </>;
}`;
