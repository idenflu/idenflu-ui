import * as React from "react";
import {
  Checkbox,
  DropdownMenuItem,
  SplitButton,
  TextField,
} from "@idenflu/idf-ui-react";
import { ExampleSource } from "../../../components/ExampleSource";
import { ExampleFrame } from "../../../components/ExampleFrame";
import { Section } from "../../../components/Section";
import { APIReference, KeyboardReference } from "./api-reference";

type Intent = "save" | "continue" | "copy";

const wait = () => new Promise((resolve) => setTimeout(resolve, 800));

function SaveFormDemo() {
  const form = React.useRef<HTMLFormElement>(null);
  const input = React.useRef<HTMLInputElement>(null);
  const intent = React.useRef<Intent>("save");
  const [pending, setPending] = React.useState(false);
  const [fail, setFail] = React.useState(false);
  const [message, setMessage] = React.useState("");

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const action = intent.current;
    const name = String(new FormData(event.currentTarget).get("projectName"));
    setPending(true);
    setMessage("");
    await wait();
    setPending(false);
    if (fail) {
      setMessage("저장하지 못했습니다. 다시 시도하세요.");
      return;
    }
    if (action === "continue") {
      form.current?.reset();
      input.current?.focus();
      setMessage(`‘${name}’을 저장했습니다. 다음 항목을 입력하세요.`);
    } else {
      setMessage(
        action === "copy"
          ? `‘${name}’의 사본을 저장했습니다.`
          : `‘${name}’을 저장했습니다.`
      );
    }
  }

  return (
    <form ref={form} className="site-stack" onSubmit={submit} aria-label="프로젝트 등록">
      <TextField
        ref={input}
        label="프로젝트 이름"
        name="projectName"
        required
        readOnly={pending}
      />
      <Checkbox
        label="저장 실패 흉내 내기"
        checked={fail}
        onChange={(event) => setFail(event.currentTarget.checked)}
      />
      <div className="site-row">
        <SplitButton
          type="submit"
          loading={pending}
          onClick={() => {
            intent.current = "save";
          }}
          onSelect={(value) => {
            intent.current = value as Intent;
            // 메뉴가 초점을 돌려준 뒤에 제출해, 검증에 걸린 입력에 초점이 남게 합니다.
            queueMicrotask(() => form.current?.requestSubmit());
          }}
          menu={
            <>
              <DropdownMenuItem value="continue">저장 후 계속 등록</DropdownMenuItem>
              <DropdownMenuItem value="copy">사본으로 저장</DropdownMenuItem>
              <DropdownMenuItem value="template" disabled>
                템플릿으로 저장
              </DropdownMenuItem>
            </>
          }
        >
          저장
        </SplitButton>
      </div>
      <p role="status" className="component-helper">
        {message}
      </p>
    </form>
  );
}

function VariantDemo() {
  const [message, setMessage] = React.useState("");
  const items = (
    <>
      <DropdownMenuItem value="예약 발행">예약 발행</DropdownMenuItem>
      <DropdownMenuItem value="임시 저장">임시 저장</DropdownMenuItem>
    </>
  );
  return (
    <div className="site-stack">
      <div className="site-row">
        {(["default", "soft", "outline"] as const).map((variant) => (
          <SplitButton
            key={variant}
            variant={variant}
            menu={items}
            menuLabel={`${variant} 발행 추가 작업`}
            onClick={() => setMessage(`${variant}: 발행`)}
            onSelect={(value) => setMessage(`${variant}: ${value}`)}
          >
            발행
          </SplitButton>
        ))}
      </div>
      <div className="site-row">
        {(["sm", "md", "lg"] as const).map((size) => (
          <SplitButton
            key={size}
            size={size}
            variant="outline"
            color="secondary"
            menu={items}
            menuLabel={`${size} 발행 추가 작업`}
            onClick={() => setMessage(`${size}: 발행`)}
            onSelect={(value) => setMessage(`${size}: ${value}`)}
          >
            발행
          </SplitButton>
        ))}
      </div>
      <p role="status" className="component-helper">
        {message}
      </p>
    </div>
  );
}

function WidthDemo() {
  const [message, setMessage] = React.useState("");
  return (
    <div className="site-stack" style={{ maxWidth: "20rem" }}>
      <SplitButton
        fullWidth
        menu={<DropdownMenuItem value="검토 요청만 보내기">검토 요청만 보내기</DropdownMenuItem>}
        onClick={() => setMessage("검토 요청을 보내고 다음 문서를 엽니다.")}
        onSelect={(value) => setMessage(value)}
      >
        검토 요청을 보내고 다음 문서 계속 작성
      </SplitButton>
      <p role="status" className="component-helper">
        {message}
      </p>
    </div>
  );
}

function StateDemo() {
  return (
    <div className="site-row">
      <SplitButton disabled menu={<DropdownMenuItem value="copy">사본 만들기</DropdownMenuItem>}>
        비활성
      </SplitButton>
      <SplitButton loading menu={<DropdownMenuItem value="copy">사본 만들기</DropdownMenuItem>}>
        처리 중
      </SplitButton>
    </div>
  );
}

export function SplitButtonPage() {
  return (
    <>
      <Section
        id="split-button-save"
        title="저장 폼"
        description="‘저장’은 바로 실행하고, 화살표를 눌러 ‘저장 후 계속 등록’이나 ‘사본으로 저장’을 고릅니다. 메뉴를 열고 닫는 것만으로는 폼을 제출하지 않습니다."
      >
        <ExampleSource id="split-button-save-code" code={saveCode}>
          <SaveFormDemo />
        </ExampleSource>
      </Section>
      <Section
        id="split-button-usage-guide"
        numbered={false}
        title="사용 기준"
        description="대부분 같은 작업을 실행하고 가끔 관련 작업을 고를 때 SplitButton을 사용합니다."
      >
        <ul>
          <li>자주 쓰는 작업 하나를 왼쪽 버튼에, 같은 대상에 대한 다른 방식의 작업을 메뉴에 둡니다.</li>
          <li>메뉴에서 고른 작업은 기본 작업을 바꾸지 않습니다. 마지막 선택을 기본으로 삼으려면 앱에서 children과 onClick을 함께 바꿉니다.</li>
          <li>대표 작업이 없으면 DropdownMenu를, 두 작업이 모두 자주 쓰이면 ButtonGroup으로 나란히 보여 줍니다.</li>
          <li>버튼 세 개 이상을 묶거나 메뉴를 다른 방식으로 구성해야 하면 ButtonGroup과 DropdownMenu를 직접 조합합니다.</li>
          <li>되돌리기 어려운 삭제 같은 작업은 메뉴에 두더라도 color="danger"로 표시하고 확인 절차를 거칩니다.</li>
          <li>처리 중에는 loading으로 두 버튼을 함께 잠그고, 실패하면 false로 되돌려 다시 시도할 수 있게 합니다.</li>
        </ul>
      </Section>
      <Section
        id="split-button-variants"
        title="외형과 크기"
        description="variant, color, size를 두 버튼에 함께 적용합니다."
      >
        <ExampleFrame label="외형과 크기 코드" language="tsx" code={variantCode}>
          <VariantDemo />
        </ExampleFrame>
      </Section>
      <Section
        id="split-button-width"
        title="좁은 화면과 전체 너비"
        description="fullWidth는 컨테이너를 채우고 남는 너비를 기본 작업에 줍니다. 긴 이름은 줄을 바꾸며 메뉴 버튼의 너비와 두 버튼의 높이는 함께 유지합니다."
      >
        <ExampleFrame label="전체 너비 코드" language="tsx" code={widthCode}>
          <WidthDemo />
        </ExampleFrame>
      </Section>
      <Section
        id="split-button-states"
        title="비활성과 처리 중"
        description="disabled와 loading은 두 버튼에 함께 적용합니다. 추가 작업 하나만 막으려면 DropdownMenuItem에 disabled를 지정합니다."
      >
        <ExampleFrame label="비활성과 처리 중 코드" language="tsx" code={stateCode}>
          <StateDemo />
        </ExampleFrame>
      </Section>
      <APIReference />
      <KeyboardReference />
    </>
  );
}

const saveCode = `import { useRef, useState, type FormEvent } from 'react';
import { DropdownMenuItem, SplitButton, TextField } from '@idenflu/idf-ui-react';
import '@idenflu/idf-ui-react/styles.css';

type Intent = 'save' | 'continue' | 'copy';

export function ProjectForm({ save }: { save: (name: string, intent: Intent) => Promise<void> }) {
  const form = useRef<HTMLFormElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const intent = useRef<Intent>('save');
  const [pending, setPending] = useState(false);
  const [message, setMessage] = useState('');

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const action = intent.current;
    const name = String(new FormData(event.currentTarget).get('projectName'));
    setPending(true);
    setMessage('');
    try {
      await save(name, action);
      setMessage('저장했습니다.');
      if (action === 'continue') {
        form.current?.reset();
        input.current?.focus();
      }
    } catch {
      setMessage('저장하지 못했습니다. 다시 시도하세요.');
    } finally {
      setPending(false);
    }
  }

  return (
    <form ref={form} onSubmit={submit}>
      <TextField ref={input} label="프로젝트 이름" name="projectName" required readOnly={pending} />
      <SplitButton
        type="submit"
        loading={pending}
        // 버튼 클릭과 입력에서 누른 Enter는 기본 작업입니다.
        onClick={() => { intent.current = 'save'; }}
        onSelect={value => {
          intent.current = value as Intent;
          // 메뉴가 초점을 돌려준 뒤에 제출해, 검증에 걸린 입력에 초점이 남게 합니다.
          queueMicrotask(() => form.current?.requestSubmit());
        }}
        menu={<>
          <DropdownMenuItem value="continue">저장 후 계속 등록</DropdownMenuItem>
          <DropdownMenuItem value="copy">사본으로 저장</DropdownMenuItem>
        </>}
      >
        저장
      </SplitButton>
      <p role="status">{message}</p>
    </form>
  );
}`;

const variantCode = `import { DropdownMenuItem, SplitButton } from '@idenflu/idf-ui-react';
import '@idenflu/idf-ui-react/styles.css';

export function PublishActions({ publish, run }: { publish: () => void; run: (value: string) => void }) {
  const items = <>
    <DropdownMenuItem value="schedule">예약 발행</DropdownMenuItem>
    <DropdownMenuItem value="draft">임시 저장</DropdownMenuItem>
  </>;
  return <>
    <SplitButton menu={items} onClick={publish} onSelect={run}>발행</SplitButton>
    <SplitButton variant="soft" menu={items} onClick={publish} onSelect={run}>발행</SplitButton>
    <SplitButton variant="outline" color="secondary" size="sm" menu={items} onClick={publish} onSelect={run}>발행</SplitButton>
  </>;
}`;

const widthCode = `import { DropdownMenuItem, SplitButton } from '@idenflu/idf-ui-react';
import '@idenflu/idf-ui-react/styles.css';

export function ReviewActions({ sendAndNext, send }: { sendAndNext: () => void; send: () => void }) {
  return (
    <SplitButton
      fullWidth
      onClick={sendAndNext}
      onSelect={send}
      menu={<DropdownMenuItem value="send">검토 요청만 보내기</DropdownMenuItem>}
    >
      검토 요청을 보내고 다음 문서 계속 작성
    </SplitButton>
  );
}`;

const stateCode = `import { DropdownMenuItem, SplitButton } from '@idenflu/idf-ui-react';
import '@idenflu/idf-ui-react/styles.css';

export function ExportActions({ pending, canExport, onExport }: {
  pending: boolean;
  canExport: boolean;
  onExport: (format: string) => void;
}) {
  return (
    <SplitButton
      disabled={!canExport}
      loading={pending}
      onClick={() => onExport('csv')}
      onSelect={onExport}
      menu={<>
        <DropdownMenuItem value="xlsx">Excel로 내보내기</DropdownMenuItem>
        <DropdownMenuItem value="pdf" disabled>PDF로 내보내기</DropdownMenuItem>
      </>}
    >
      CSV로 내보내기
    </SplitButton>
  );
}`;
