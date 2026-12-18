import { ExampleSource } from "../../../components/ExampleSource";
import { PopupPlacementDemos } from "../../../convenience-api-demos";
import * as React from "react";
import { Button, Checkbox, Icon, Popover } from "@idenflu/idf-ui-react";
import { Section } from "../../../components/Section";
import { APIReference, KeyboardReference } from "./api-reference";

export function PopoverDemos() {
  const [open, setOpen] = React.useState(false),
    [description, setDescription] = React.useState(true),
    [status, setStatus] = React.useState(true),
    [message, setMessage] = React.useState("설명과 상태 표시 중");
  return (
    <>
      <Section
        title="설정 팝오버"
        description="현재 화면에서 간단한 설정을 바꾸고 적용 결과를 확인합니다."
      >
        <div className="site-row">
          <Popover
            trigger={
              <Button variant="outline">
                <Icon name="settings" />
                표시 설정
              </Button>
            }
            label="표시 설정"
            open={open}
            onOpenChange={setOpen}
          >
            <div className="site-popover-body">
              <div className="site-popover-heading">
                <strong>표시 설정</strong>
                <p>목록에서 볼 정보를 선택하세요.</p>
              </div>
              <div className="site-popover-options">
                <Checkbox
                  label="설명"
                  checked={description}
                  onChange={(event) => setDescription(event.target.checked)}
                />
                <Checkbox
                  label="상태"
                  checked={status}
                  onChange={(event) => setStatus(event.target.checked)}
                />
              </div>
              <Button
                onClick={() => {
                  const labels = [
                    description && "설명",
                    status && "상태",
                  ].filter(Boolean);
                  setMessage(
                    labels.length
                      ? `${labels.join("과 ")} 표시 중`
                      : "표시할 추가 정보가 없습니다."
                  );
                  setOpen(false);
                }}
              >
                적용
              </Button>
            </div>
          </Popover>
        </div>
        <p role="status" className="component-helper">
          {message}
        </p>
        <ExampleSource id="doc-components-popover-section-4" code={usage} />
      </Section>
      <PopupPlacementDemos />
      <APIReference />
      <KeyboardReference />
    </>
  );
}

const usage = `import { useState } from 'react';
import { Box, Button, Checkbox, Icon, Popover } from '@idenflu/idf-ui-react';
import '@idenflu/idf-ui-react/styles.css';

export function DisplaySettingsExample() {
  const [open, setOpen] = useState(false);
  const [description, setDescription] = useState(true);
  const [status, setStatus] = useState(true);
  const [message, setMessage] = useState('설명과 상태 표시 중');

  const apply = () => {
    const labels = [description && '설명', status && '상태'].filter(Boolean);
    setMessage(labels.length ? \`\${labels.join('과 ')} 표시 중\` : '표시할 추가 정보가 없습니다.');
    setOpen(false);
  };

  return (
    <>
      <Popover
        trigger={
          <Button variant="outline">
            <Icon name="settings" />
            표시 설정
          </Button>
        }
        label="표시 설정"
        open={open}
        onOpenChange={setOpen}
      >
        <Box display="grid" gap={12} justifyItems="start">
          <Checkbox label="설명" checked={description}
                    onChange={(event) => setDescription(event.target.checked)} />
          <Checkbox label="상태" checked={status}
                    onChange={(event) => setStatus(event.target.checked)} />
          <Button onClick={apply}>적용</Button>
        </Box>
      </Popover>
      <p role="status">{message}</p>
    </>
  );
}`;
