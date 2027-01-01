import { ExampleSource } from "../../../components/ExampleSource";
import * as React from 'react';
import { Table, TableHeader, TableBody, TableRow, TableHeaderCell, TableCell, Alert, Button, DatePicker, Dialog, DialogTitle, DialogContent, DialogActions, Drawer, DrawerTitle, DrawerContent, DrawerActions, Select, Switch, TextArea, TextField, type DrawerSide, type DrawerSize } from '@idenflu/idf-ui-react';
import { XIcon, SettingsIcon } from '@idenflu/idf-ui-react/icons';
import { ExampleFrame } from '../../../components/ExampleFrame';
import { Section } from '../../../components/Section';
import { APIReference, KeyboardReference } from "./api-reference";
import { DrawerPlaygroundDemos } from "./playground-demo";

const sides = [{value:'right', label:'오른쪽'}, {value:'left', label:'왼쪽'}, {value:'top', label:'위쪽'}, {value:'bottom', label:'아래쪽'}] as const;
const sizes = [{value:'sm', label:'SM · 320px'}, {value:'md', label:'MD · 480px'}, {value:'lg', label:'LG · 640px'}, {value:560, label:'사용자 지정 · 560px'}, {value:'full', label:'전체 화면'}] as const;

function CloseButton({onClick}: {onClick: () => void}) {
  return <Button data-dialog-close="true" variant="ghost" color="secondary" iconOnly aria-label="패널 닫기" onClick={onClick}><XIcon /></Button>;
}

function SettingsDrawer() {
  const initial = {name:'디자인 시스템', note:'제품 전반의 일관된 경험을 위한 가이드입니다.', team:'design'};
  const [saved, setSaved] = React.useState(initial), [draft, setDraft] = React.useState(initial);
  const [open, setOpen] = React.useState(false), [error, setError] = React.useState(''), [feedback, setFeedback] = React.useState('변경 사항이 없습니다.');
  const nameRef = React.useRef<HTMLInputElement>(null);
  const formId = React.useId(), titleId = React.useId(), descriptionId = React.useId();
  return <Section title="설정 편집" description="헤더와 하단 버튼은 고정하고 본문만 스크롤합니다. 취소하거나 닫으면 마지막으로 저장한 값이 유지됩니다.">
    <ExampleSource id="doc-components-drawer-section-5" code={usage}>
      <Button variant="outline" onClick={() => { setDraft(saved); setError(''); setOpen(true); }}><SettingsIcon />상세 정보 열기</Button>
      <p role="status" className="component-helper">{feedback}</p>
      <Drawer variant="divided" open={open} onOpenChange={setOpen} initialFocusRef={nameRef} aria-labelledby={titleId} aria-describedby={descriptionId}>
        <header><div><DrawerTitle id={titleId}>프로젝트 설정</DrawerTitle><p id={descriptionId}>프로젝트의 기본 정보를 확인하고 수정하세요.</p></div><CloseButton onClick={() => setOpen(false)} /></header>
        <DrawerContent>
          <form id={formId} className="site-drawer-form" noValidate onSubmit={event => {
            event.preventDefault(); const name = draft.name.trim();
            if (!name) { setError('프로젝트 이름을 입력해주세요.'); nameRef.current?.focus(); return; }
            setSaved({...draft, name}); setFeedback(`${name} 설정을 저장했습니다.`); setOpen(false);
          }}>
            <TextField ref={nameRef} label="프로젝트 이름" required maxLength={60} value={draft.name} error={error || undefined} onChange={event => { setDraft({...draft,name:event.target.value}); setError(''); }} />
            <Select label="담당 팀" value={draft.team} onValueChange={team => setDraft({...draft, team})} options={[{value:'design',label:'프로덕트 디자인'},{value:'development',label:'플랫폼 개발'},{value:'planning',label:'서비스 기획'}]} />
            <TextArea label="설명" rows={5} value={draft.note} onChange={event => setDraft({...draft,note:event.target.value})} helperText="팀원들이 프로젝트의 목적을 이해할 수 있도록 작성합니다." />
          </form>
        </DrawerContent>
        <DrawerActions><Button variant="outline" onClick={() => setOpen(false)}>취소</Button><Button type="submit" form={formId}>저장</Button></DrawerActions>
      </Drawer>
    </ExampleSource>
  </Section>;
}

function PlacementDrawer() {
  const [side, setSide] = React.useState<DrawerSide>('right'), [size, setSize] = React.useState<DrawerSize | number>('md'), [open, setOpen] = React.useState(false);
  const titleId = React.useId(), descriptionId = React.useId();
  const sideLabel = sides.find(item => item.value === side)!.label;
  return <Section title="위치와 크기" description="좌우 패널은 너비, 위아래 패널은 높이에 크기 옵션이 적용됩니다. 화면보다 크면 화면 안에 맞춥니다.">
    <ExampleFrame language="tsx" label="위치와 크기 예제 코드" code={placementUsage}>
      <div className="site-drawer-controls">
        <Select label="패널 위치" value={side} onValueChange={value => setSide(value as DrawerSide)} options={sides} />
        <Select label="패널 크기" value={String(size)} onValueChange={value => setSize(value === '560' ? 560 : value as DrawerSize)} options={sizes.map(item => ({...item, value:String(item.value)}))} />
        <Button variant="outline" onClick={() => setOpen(true)}>패널 미리보기</Button>
      </div>
      <p className="site-caption"><code>{'size={560}'}</code>처럼 픽셀 값을 직접 지정할 수도 있습니다.</p>
      <Drawer side={side} size={size} variant="divided" open={open} onOpenChange={setOpen} aria-labelledby={titleId} aria-describedby={descriptionId}>
        <header><div><DrawerTitle id={titleId}>{sideLabel} 패널</DrawerTitle><p id={descriptionId}>{sizes.find(item => item.value === size)!.label} 크기의 패널입니다.</p></div><CloseButton onClick={() => setOpen(false)} /></header>
        <DrawerContent><div className="site-drawer-form"><Alert>목록의 맥락을 유지하면서 상세 정보나 보조 작업을 제공합니다.</Alert><p>간단한 필터는 작은 패널에, 상세 편집은 넓은 패널에 배치하세요. 전체 화면에서도 닫기 버튼과 하단 동작은 계속 사용할 수 있습니다.</p></div></DrawerContent>
        <DrawerActions><Button onClick={() => setOpen(false)}>확인</Button></DrawerActions>
      </Drawer>
    </ExampleFrame>
  </Section>;
}

function LongContentDrawer() {
  const [open, setOpen] = React.useState(false), [confirmOpen, setConfirmOpen] = React.useState(false), [date, setDate] = React.useState<string | null>('2026-11-16');
  const [message, setMessage] = React.useState('알림을 적용하기 전에 수신 범위를 확인하세요.');
  const titleId = React.useId(), descriptionId = React.useId(), confirmId = React.useId();
  const options = ['프로젝트 변경 알림','댓글과 멘션 알림','작업 배정 알림','일정 변경 알림','승인 요청 알림','주간 요약','완료된 작업 요약','보안과 접근 알림'];
  return <Section title="긴 본문과 중첩 확인" description="긴 설정 목록은 본문 안에서 스크롤합니다. 달력과 확인 창을 닫아도 패널의 입력값과 스크롤 위치를 유지합니다.">
    <ExampleFrame language="tsx" label="긴 본문과 중첩 확인 예제 코드" code={nestedUsage}>
      <Button variant="outline" onClick={() => setOpen(true)}>알림 설정 열기</Button>
      <p role="status" className="component-helper">{message}</p>
      <Drawer size="lg" variant="divided" closeOnBackdrop={false} open={open} onOpenChange={setOpen} aria-labelledby={titleId} aria-describedby={descriptionId}>
        <header><div><DrawerTitle id={titleId}>알림 설정</DrawerTitle><p id={descriptionId}>프로젝트에서 받을 알림을 선택하세요.</p></div><CloseButton onClick={() => setOpen(false)} /></header>
        <DrawerContent><div className="site-drawer-form">
          <DatePicker label="적용 시작일" value={date} onValueChange={setDate} />
          <div className="site-drawer-options">{options.map((label, index) => <div key={label}><Switch label={label} defaultChecked={index < 4} /><p>참여한 프로젝트의 {label.replace(' 알림','')} 정보를 받습니다.</p></div>)}</div>
          <Alert>이 패널은 배경을 눌러도 닫히지 않습니다. 닫기 버튼이나 Escape 키를 사용하세요.</Alert>
        </div></DrawerContent>
        <DrawerActions><Button variant="outline" onClick={() => setOpen(false)}>닫기</Button><Button onClick={() => setConfirmOpen(true)}>설정 적용</Button></DrawerActions>
        <Dialog variant="divided" open={confirmOpen} onOpenChange={setConfirmOpen} aria-labelledby={confirmId}>
          <DialogTitle id={confirmId}>알림 설정 적용</DialogTitle>
          <DialogContent><p>{date ? `${date}부터 선택한` : '선택한'} 알림 설정을 적용할까요?</p></DialogContent>
          <DialogActions><Button variant="outline" onClick={() => setConfirmOpen(false)}>돌아가기</Button><Button onClick={() => { setConfirmOpen(false); setMessage('알림 설정을 적용했습니다.'); }}>적용</Button></DialogActions>
        </Dialog>
      </Drawer>
    </ExampleFrame>
  </Section>;
}

export function DrawerDemos() {
  return <><SettingsDrawer />
    <Section id="drawer-usage" numbered={false} title="사용 기준" description="열기·닫기는 open과 onOpenChange로 제어합니다. 제목과 설명을 접근성 속성으로 연결하고, 본문 폼과 하단 제출 버튼은 form 속성으로 연결합니다.">
      <ul>
        <li>목록이나 화면의 맥락을 유지하면서 상세 정보를 보거나 여러 항목을 편집할 때 Drawer를 사용합니다.</li>
          <li><code>header</code>의 닫기 버튼(<code>IconButton</code> 또는 ghost 아이콘 <code>Button</code>)에는 <code>data-dialog-close="true"</code>를 지정합니다. 지정한 버튼만 중립 보조색으로 표시하고 제목 첫 줄 가운데에 맞추며, 다른 버튼은 바뀌지 않습니다.</li>
        <li>짧은 확인이나 되돌리기 어려운 결정은 화면 가운데의 <a className="foundation-token-link" href="#/components/dialog">Dialog</a>로 묻습니다. Drawer 안에서 다시 확인할 때도 Dialog를 겹쳐 엽니다.</li>
        <li>트리거 옆에서 몇 가지 설정만 바꾸고 다른 화면 조작도 계속할 수 있어야 한다면 <a className="foundation-token-link" href="#/components/popover">Popover</a>를 사용합니다.</li>
        <li>입력 중인 폼에서 따로 저장하는 패널을 열 때는 패널을 바깥 form 밖에 둡니다. 폼 안에 둘 때의 동작은 <a className="foundation-token-link" href="#/components/dialog?section=dialog-api-title">Dialog와 같습니다</a>.</li>
        <li>목록에서 연 항목을 수정하고 같은 행으로 돌아오는 흐름은 <a className="foundation-token-link" href="#/patterns/project-detail">상세 조회와 수정</a>에서 확인합니다.</li>
      </ul>
      <Table scrollLabel="Drawer 사용 기준"><TableHeader><TableRow><TableHeaderCell scope="col">속성</TableHeaderCell><TableHeaderCell scope="col">기본값</TableHeaderCell><TableHeaderCell scope="col">설명</TableHeaderCell></TableRow></TableHeader><TableBody>
        <TableRow><TableHeaderCell scope="row"><code>side</code></TableHeaderCell><TableCell>right</TableCell><TableCell>right · left · top · bottom</TableCell></TableRow>
        <TableRow><TableHeaderCell scope="row"><code>size</code></TableHeaderCell><TableCell>md · 480px</TableCell><TableCell>sm · md · lg · full 또는 픽셀 숫자</TableCell></TableRow>
        <TableRow><TableHeaderCell scope="row"><code>variant</code></TableHeaderCell><TableCell>default</TableCell><TableCell>divided는 제목과 하단 동작 영역에 구분선을 표시합니다.</TableCell></TableRow>
      </TableBody></Table>
      <p className="site-caption">열린 동안 배경 스크롤과 포커스 이동을 제한하고 닫으면 실행 버튼으로 돌아갑니다. Escape는 가장 위의 팝업부터 닫습니다. 움직임 줄이기 설정에서는 등장 애니메이션을 생략합니다. 앱의 viewport 메타 태그에 <code>viewport-fit=cover</code>를 지정했다면 노치와 홈 표시줄에 가려지지 않도록 가장자리의 여백을 늘립니다.</p>
    </Section><DrawerPlaygroundDemos /><PlacementDrawer /><LongContentDrawer />
    <APIReference />
    <KeyboardReference />
  </>;
}

export const usage = `import { useId, useRef, useState } from 'react';
import { Button, Drawer, DrawerTitle, DrawerContent, DrawerActions, TextField } from '@idenflu/idf-ui-react';
import { XIcon } from '@idenflu/idf-ui-react/icons';
import '@idenflu/idf-ui-react/styles.css';

export function DrawerExample() {
  const titleId = useId();
  const formId = useId();
  const nameRef = useRef<HTMLInputElement>(null);
  const [open, setOpen] = useState(false);
  const [name, setName] = useState('디자인 시스템');
  const [draft, setDraft] = useState(name);
  return <>
    <Button variant="outline" onClick={() => {
      setDraft(name);
      setOpen(true);
    }}>상세 정보 열기</Button>
    <p role="status">저장한 이름: {name}</p>
    <Drawer side="right" size="md" variant="divided"
            open={open} onOpenChange={setOpen}
            initialFocusRef={nameRef} aria-labelledby={titleId}>
      <header>
        <DrawerTitle id={titleId}>프로젝트 설정</DrawerTitle>
        <Button data-dialog-close="true" variant="ghost" color="secondary" iconOnly aria-label="패널 닫기"
                onClick={() => setOpen(false)}><XIcon /></Button>
      </header>
      <DrawerContent>
        <form id={formId} onSubmit={event => {
          event.preventDefault();
          if (!draft.trim()) return;
          setName(draft.trim());
          setOpen(false);
        }}>
          <TextField ref={nameRef} label="프로젝트 이름" required value={draft}
                     onChange={event => setDraft(event.target.value)} />
        </form>
      </DrawerContent>
      <DrawerActions>
        <Button variant="outline" onClick={() => setOpen(false)}>취소</Button>
        <Button type="submit" form={formId} disabled={!draft.trim()}>저장</Button>
      </DrawerActions>
    </Drawer>
  </>;
}`;

const placementUsage = `import { useState } from 'react';
import { Button, Drawer, DrawerTitle, DrawerContent, DrawerActions } from '@idenflu/idf-ui-react';

export function DrawerPlacementExample() {
  const [open, setOpen] = useState(false);
  return <>
    <Button variant="outline" onClick={() => setOpen(true)}>패널 미리보기</Button>
    {/* side: right · left · top · bottom
        size: 좌우 패널은 너비, 위아래 패널은 높이입니다. sm 320px · md 480px · lg 640px · full 또는 픽셀 숫자 */}
    <Drawer side="left" size={560} variant="divided" open={open} onOpenChange={setOpen}>
      <header>
        <DrawerTitle>왼쪽 패널</DrawerTitle>
      </header>
      <DrawerContent>
        <p>화면보다 크면 화면 안에 맞춥니다.</p>
      </DrawerContent>
      <DrawerActions>
        <Button onClick={() => setOpen(false)}>확인</Button>
      </DrawerActions>
    </Drawer>
  </>;
}`;

const nestedUsage = `import { useState } from 'react';
import { Button, Dialog, DialogTitle, DialogContent, DialogActions, Drawer, DrawerTitle, DrawerContent, DrawerActions, Switch } from '@idenflu/idf-ui-react';

export function NotificationDrawerExample() {
  const [open, setOpen] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [message, setMessage] = useState('');
  return <>
    <Button variant="outline" onClick={() => setOpen(true)}>알림 설정 열기</Button>
    <p role="status">{message}</p>
    {/* 배경을 눌러도 닫지 않고, 닫기 버튼이나 Escape로 닫습니다. */}
    <Drawer size="lg" variant="divided" closeOnBackdrop={false} open={open} onOpenChange={setOpen}>
      <header>
        <DrawerTitle>알림 설정</DrawerTitle>
      </header>
      {/* 긴 목록은 DrawerContent 안에서 스크롤합니다. */}
      <DrawerContent>
        <Switch label="프로젝트 변경 알림" defaultChecked />
        <Switch label="댓글과 멘션 알림" defaultChecked />
        <Switch label="주간 요약" />
      </DrawerContent>
      <DrawerActions>
        <Button variant="outline" onClick={() => setOpen(false)}>닫기</Button>
        <Button onClick={() => setConfirmOpen(true)}>설정 적용</Button>
      </DrawerActions>
      {/* Drawer 안에서 연 Dialog는 Escape로 먼저 닫히고, 패널의 입력값은 유지됩니다. */}
      <Dialog variant="divided" open={confirmOpen} onOpenChange={setConfirmOpen}>
        <DialogTitle>알림 설정 적용</DialogTitle>
        <DialogContent>
          <p>선택한 알림 설정을 적용할까요?</p>
        </DialogContent>
        <DialogActions>
          <Button variant="outline" onClick={() => setConfirmOpen(false)}>돌아가기</Button>
          <Button onClick={() => { setConfirmOpen(false); setMessage('설정을 적용했습니다.'); }}>적용</Button>
        </DialogActions>
      </Dialog>
    </Drawer>
  </>;
}`;
