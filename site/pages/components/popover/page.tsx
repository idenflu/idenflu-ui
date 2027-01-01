import { ExampleSource } from "../../../components/ExampleSource";
import { PopupPlacementDemos } from "../../../convenience-api-demos";
import * as React from "react";
import { Box, Button, Checkbox, Popover } from "@idenflu/idf-ui-react";
import { SettingsIcon } from "@idenflu/idf-ui-react/icons";
import { Section } from "../../../components/Section";
import { APIReference, KeyboardReference } from "./api-reference";

export function PopoverDemos() {
  const [open, setOpen] = React.useState(false),
    [applied, setApplied] = React.useState({ description: true, status: true }),
    [draft, setDraft] = React.useState(applied);
  // 열 때마다 적용한 값에서 시작하므로, 적용하지 않고 닫은 선택은 남지 않습니다.
  const changeOpen = (next: boolean) => {
    if (next) setDraft(applied);
    setOpen(next);
  };
  const labels = [applied.description && "설명", applied.status && "상태"].filter(Boolean);
  return (
    <>
      <Section
        title="설정 팝오버"
        description="현재 화면에서 간단한 설정을 바꿉니다. 적용을 눌러야 반영되며, 취소하거나 Escape, 바깥 누르기, 트리거로 닫으면 바꾸기 전 설정이 유지됩니다."
      >
        <ExampleSource id="doc-components-popover-section-4" code={usage}>
          <div className="site-row">
            <Popover
              trigger={
                <Button variant="outline">
                  <SettingsIcon />
                  표시 설정
                </Button>
              }
              label="표시 설정"
              open={open}
              onOpenChange={changeOpen}
            >
              <div className="site-popover-body">
                <div className="site-popover-heading">
                  <strong>표시 설정</strong>
                  <p>목록에서 볼 정보를 선택하세요.</p>
                </div>
                <div className="site-popover-options">
                  <Checkbox
                    label="설명"
                    checked={draft.description}
                    onChange={(event) => setDraft({ ...draft, description: event.target.checked })}
                  />
                  <Checkbox
                    label="상태"
                    checked={draft.status}
                    onChange={(event) => setDraft({ ...draft, status: event.target.checked })}
                  />
                </div>
                <Box display="flex" flexWrap="wrap" gap={8}>
                  <Button
                    onClick={() => {
                      setApplied(draft);
                      setOpen(false);
                    }}
                  >
                    적용
                  </Button>
                  <Button variant="ghost" color="secondary" onClick={() => setOpen(false)}>
                    취소
                  </Button>
                </Box>
              </div>
            </Popover>
          </div>
          <p role="status" className="component-helper">
            {labels.length ? `${labels.join("과 ")} 표시 중` : "표시할 추가 정보가 없습니다."}
          </p>
        </ExampleSource>
      </Section>
      <Section
        id="popover-usage-guide"
        numbered={false}
        title="사용 기준"
        description="트리거 옆에서 짧은 설정이나 보조 내용을 열고, 다른 화면 조작도 계속할 수 있어야 할 때 Popover를 사용합니다."
      >
        <ul>
          <li>동작을 하나 골라 바로 실행하는 목록은 DropdownMenu를 사용합니다.</li>
          <li>버튼이나 입력이 없는 짧은 설명은 <a className="foundation-token-link" href="#/components/tooltip">Tooltip</a>으로 표시합니다. Tooltip 내용에는 키보드로 이동할 수 없습니다.</li>
          <li>사용자가 답할 때까지 다른 조작을 막아야 하면 <a className="foundation-token-link" href="#/components/dialog">Dialog</a>를, 상세 정보나 긴 설정처럼 내용이 많으면 <a className="foundation-token-link" href="#/components/drawer">Drawer</a>를 사용합니다.</li>
        </ul>
      </Section>
      <PopupPlacementDemos />
      <APIReference />
      <KeyboardReference />
    </>
  );
}

const usage = `import { useState } from 'react';
import { Box, Button, Checkbox, Popover } from '@idenflu/idf-ui-react';
import { SettingsIcon } from '@idenflu/idf-ui-react/icons';
import '@idenflu/idf-ui-react/styles.css';

export function DisplaySettingsExample() {
  const [open, setOpen] = useState(false);
  const [applied, setApplied] = useState({ description: true, status: true });
  const [draft, setDraft] = useState(applied);
  const labels = [applied.description && '설명', applied.status && '상태'].filter(Boolean);

  // 열 때마다 적용한 값에서 시작하므로, 적용하지 않고 닫은 선택은 남지 않습니다.
  const changeOpen = (next: boolean) => {
    if (next) setDraft(applied);
    setOpen(next);
  };
  const apply = () => {
    setApplied(draft);
    setOpen(false);
  };

  return (
    <>
      <Popover
        trigger={
          <Button variant="outline">
            <SettingsIcon />
            표시 설정
          </Button>
        }
        label="표시 설정"
        open={open}
        onOpenChange={changeOpen}
      >
        <Box display="grid" gap={12} justifyItems="start">
          <Checkbox label="설명" checked={draft.description}
                    onChange={(event) => setDraft({ ...draft, description: event.target.checked })} />
          <Checkbox label="상태" checked={draft.status}
                    onChange={(event) => setDraft({ ...draft, status: event.target.checked })} />
          <Box display="flex" flexWrap="wrap" gap={8}>
            <Button onClick={apply}>적용</Button>
            <Button variant="ghost" color="secondary" onClick={() => setOpen(false)}>취소</Button>
          </Box>
        </Box>
      </Popover>
      <p role="status">{labels.length ? \`\${labels.join('과 ')} 표시 중\` : '표시할 추가 정보가 없습니다.'}</p>
    </>
  );
}`;
