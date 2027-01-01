import { ExampleSource } from "../../../components/ExampleSource";
import { PopupPlacementDemos } from "../../../convenience-api-demos";
import * as React from "react";
import { Button, DropdownMenu, DropdownMenuDivider, DropdownMenuItem, DropdownMenuLink } from "@idenflu/idf-ui-react";
import { SettingsIcon, CopyIcon, LinkIcon, TrashIcon, ExternalLinkIcon } from "@idenflu/idf-ui-react/icons";
import { ExampleFrame } from "../../../components/ExampleFrame";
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
            <DropdownMenuItem value="수정" icon={<SettingsIcon />}>
              수정
            </DropdownMenuItem>
            <DropdownMenuItem value="복사" icon={<CopyIcon />}>
              복사
            </DropdownMenuItem>
            <DropdownMenuItem value="공유" disabled icon={<LinkIcon />}>
              공유
            </DropdownMenuItem>
            <DropdownMenuDivider />
            <DropdownMenuItem
              value="삭제"
              color="danger"
              icon={<TrashIcon />}
            >
              삭제
            </DropdownMenuItem>
          </DropdownMenu>
        </div>
        <h3>항목 밀도</h3>
        <ExampleSource id="doc-components-dropdown-menu-section-4" code={usage}>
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
        </ExampleSource>
      </Section>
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
          <li>다른 화면으로 이동하는 항목은 DropdownMenuLink로 만들어 새 탭에서도 열 수 있게 합니다. 이동할 수 없는 상태라면 disabled를 지정한 DropdownMenuItem으로 표시합니다.</li>
          <li>삭제처럼 되돌리기 어려운 항목은 color="danger"로 표시하고 DropdownMenuDivider로 다른 항목과 구분합니다.</li>
        </ul>
      </Section>
      <Section
        id="dropdown-menu-link"
        numbered={false}
        title="링크 항목"
        description="다른 화면으로 이동하는 항목은 DropdownMenuLink로 만듭니다. 방향키로 이동해 Enter로 열 수 있고, 새 탭에서 열거나 주소를 복사할 수도 있습니다."
      >
        <ExampleFrame
          label="링크 항목 코드"
          language="jsx"
          code={`<DropdownMenu
  trigger={<Button variant="outline" color="secondary">더 보기</Button>}
  label="프로젝트 메뉴"
  onSelect={copyName}
>
  <DropdownMenuItem value="copy">이름 복사</DropdownMenuItem>
  <DropdownMenuDivider />
  <DropdownMenuLink href="/projects/1/history">변경 이력</DropdownMenuLink>
  <DropdownMenuLink href="/projects/1" target="_blank" icon={<ExternalLinkIcon />}>
    새 탭에서 열기
  </DropdownMenuLink>
</DropdownMenu>

// 라우터 링크는 render에 넘깁니다. 링크만 있는 메뉴에는 onSelect가 필요 없습니다.
<DropdownMenuLink render={<Link to="/projects/1/history" />}>변경 이력</DropdownMenuLink>`}
        >
          <div className="site-row">
            <DropdownMenu
              trigger={<Button variant="outline" color="secondary">더 보기</Button>}
              label="프로젝트 메뉴"
              onSelect={() => setFeedback("이름 복사 동작을 선택했습니다.")}
            >
              <DropdownMenuItem value="copy">이름 복사</DropdownMenuItem>
              <DropdownMenuDivider />
              <DropdownMenuLink href="#/installation?section=installation-migration-title">변경 이력</DropdownMenuLink>
              <DropdownMenuLink href="#/overview" target="_blank" icon={<ExternalLinkIcon />}>
                새 탭에서 열기
              </DropdownMenuLink>
            </DropdownMenu>
          </div>
        </ExampleFrame>
      </Section>
      <PopupPlacementDemos kind="menu" />
      <APIReference />
      <KeyboardReference />
    </>
  );
}

export const usage = `import { useState } from 'react';
import { Button, DropdownMenu, DropdownMenuDivider, DropdownMenuItem } from '@idenflu/idf-ui-react';
import { SettingsIcon, CopyIcon, LinkIcon, TrashIcon } from '@idenflu/idf-ui-react/icons';
import '@idenflu/idf-ui-react/styles.css';

export function MenuExample() {
  const [action, setAction] = useState('');
  return <>
    <DropdownMenu trigger={<Button>더보기</Button>} label="작업 메뉴" onSelect={setAction}>
      <DropdownMenuItem value="edit" icon={<SettingsIcon />}>수정</DropdownMenuItem>
      <DropdownMenuItem value="copy" icon={<CopyIcon />}>복사</DropdownMenuItem>
      <DropdownMenuItem value="share" disabled icon={<LinkIcon />}>공유</DropdownMenuItem>
      <DropdownMenuDivider />
      <DropdownMenuItem value="delete" color="danger" icon={<TrashIcon />}>삭제</DropdownMenuItem>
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
