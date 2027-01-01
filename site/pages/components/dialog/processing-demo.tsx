import * as React from 'react';
import { Button, Dialog, DialogActions, DialogContent, DialogTitle, Progress, Spinner } from '@idenflu/idf-ui-react';
import { CheckIcon } from '@idenflu/idf-ui-react/icons';
import { ExampleFrame } from '../../../components/ExampleFrame';
import { Section } from '../../../components/Section';
import { useLeavingValue } from '../../../leaving-value';

type Operation = 'sync' | 'batch' | 'blocking';
const total = 120;

export function ProcessingDialogDemo() {
  const [operation, setOperation] = React.useState<Operation | null>(null);
  const [processed, setProcessed] = React.useState(0);
  const [feedback, setFeedback] = React.useState('');
  const action = React.useRef<HTMLButtonElement>(null);
  const id = React.useId();
  const complete = processed === total;
  const shown = useLeavingValue(operation);
  const blocking = shown === 'blocking';
  const title = shown === 'batch' ? '프로젝트 일괄 처리' : blocking ? '변경사항 적용' : '데이터 동기화';

  React.useEffect(() => {
    if (!operation || complete) return;
    const timer = window.setInterval(() => setProcessed(value => Math.min(value + 12, total)), 450);
    return () => window.clearInterval(timer);
  }, [operation, complete]);

  React.useEffect(() => {
    if (!operation || !complete) return;
    if (blocking) {
      setFeedback('변경사항을 적용했습니다.');
      setOperation(null);
    } else action.current?.focus();
  }, [operation, complete, blocking]);

  const start = (next: Operation) => {
    setProcessed(0);
    setFeedback('');
    setOperation(next);
  };
  const close = () => {
    setFeedback(complete ? `${title}를 완료했습니다.` : `${title}를 취소했습니다.`);
    setOperation(null);
  };

  return <Section title="처리 중 인디케이터" description='스피너형·진행률형과 버튼 없이 완료를 기다리는 유형을 비교합니다. 예시는 잠시 후 완료됩니다. 상태 메시지는 role="status"로 알리고 장식용 스피너에는 aria-hidden="true"를 지정합니다. 실제 작업의 취소는 앱에서 연결합니다.'>
    <ExampleFrame language="tsx" label="처리 중 인디케이터 예제 코드" code={processingUsage}>
      <div className="site-sample-grid">
        <div className="site-example">
          <h3 className="site-example-title">스피너형</h3>
          <p className="site-caption">스피너와 상태 메시지로 처리 중임을 알립니다.</p>
          <div className="site-row"><Button variant="outline" onClick={() => start('sync')}>동기화 시작</Button></div>
        </div>
        <div className="site-example">
          <h3 className="site-example-title">진행률형</h3>
          <p className="site-caption">진행률과 처리 건수로 작업이 얼마나 진행됐는지 보여줍니다.</p>
          <div className="site-row"><Button variant="outline" onClick={() => start('batch')}>일괄 처리 시작</Button></div>
        </div>
        <div className="site-example">
          <h3 className="site-example-title">버튼 없는 처리형</h3>
          <p className="site-caption">취소·닫기 버튼 없이 처리 상태를 보여주고 완료되면 자동으로 닫힙니다.</p>
          <div className="site-row"><Button variant="outline" onClick={() => start('blocking')}>버튼 없는 처리 시작</Button></div>
        </div>
      </div>
      <p role="status" className="component-helper">{feedback}</p>
      <Dialog open={operation !== null} onOpenChange={open => { if (!open && !blocking) close(); }}
        aria-labelledby={`${id}-title`} aria-describedby={`${id}-description`}>
        <DialogTitle id={`${id}-title`}>{title}</DialogTitle>
        <DialogContent>
          <p id={`${id}-description`}>{shown === 'batch' ? '120개 프로젝트의 상태를 순서대로 갱신합니다.' : blocking ? '워크스페이스의 변경사항을 반영합니다.' : '워크스페이스 데이터를 최신 상태로 맞춥니다.'}</p>
          <div className="site-processing-state">
            <div className={`site-processing-visual${complete ? ' is-complete' : ''}`} aria-hidden="true">
              {complete ? <CheckIcon /> : <Spinner size="lg" />}
            </div>
            <div className="site-processing-message" role="status" aria-atomic="true">
              <strong>{complete ? '처리를 완료했습니다' : shown === 'batch' ? '프로젝트를 처리하고 있습니다' : blocking ? '변경사항을 적용하고 있습니다' : '데이터를 동기화하고 있습니다'}</strong>
              <p>{blocking ? '완료되면 자동으로 닫힙니다.' : complete ? '결과를 확인하고 창을 닫아주세요.' : '잠시만 기다려주세요.'}</p>
            </div>
            {shown === 'batch' && <div className="site-processing-progress">
              <div aria-hidden="true"><span>{processed} / {total}개 처리</span><strong>{Math.round(processed / total * 100)}%</strong></div>
              <Progress value={processed} max={total} color={complete ? 'success' : 'info'} aria-label="프로젝트 처리 진행률" aria-valuetext={`${total}개 중 ${processed}개 처리`} />
            </div>}
          </div>
        </DialogContent>
        {!blocking && <DialogActions><Button ref={action} variant={complete ? 'default' : 'outline'} onClick={close}>{complete ? '확인' : '작업 취소'}</Button></DialogActions>}
      </Dialog>
    </ExampleFrame>
    <p className="site-caption">스피너형·진행률형은 작업 취소 버튼이나 Escape로 취소합니다. 버튼 없는 처리형은 Escape·배경 클릭으로 닫히지 않으며, 완료 후 자동으로 닫히고 실행 버튼으로 돌아갑니다. 이 유형은 취소·닫기 버튼을 생략하고 onOpenChange의 닫기 요청을 무시하며, 완료되면 앱에서 open을 false로 바꿉니다.</p>
  </Section>;
}

const processingUsage = `import { useEffect, useId, useRef, useState } from 'react';
import { Button, Dialog, DialogTitle, DialogContent, DialogActions, Progress, Spinner } from '@idenflu/idf-ui-react';

const total = 120;

// mode="progress"는 진행률을 함께 표시하고, mode="blocking"은 버튼 없이 완료되면 닫힙니다.
export function ProcessingDialogExample({ mode = 'spinner' }: { mode?: 'spinner' | 'progress' | 'blocking' }) {
  const titleId = useId();
  const action = useRef<HTMLButtonElement>(null);
  const [open, setOpen] = useState(false);
  const [processed, setProcessed] = useState(0);
  const done = processed === total;
  const blocking = mode === 'blocking';
  useEffect(() => {
    if (!open || done) return;
    // 실제 앱에서는 비동기 작업의 진행 상황으로 갱신합니다.
    const timer = window.setInterval(() => setProcessed(value => Math.min(value + 12, total)), 450);
    return () => window.clearInterval(timer);
  }, [open, done]);
  useEffect(() => {
    if (!open || !done) return;
    if (blocking) setOpen(false);
    else action.current?.focus();
  }, [open, done, blocking]);
  return <>
    <Button variant="outline" onClick={() => { setProcessed(0); setOpen(true); }}>동기화 시작</Button>
    {/* 버튼 없는 유형은 Escape와 배경 클릭으로 닫지 않습니다. */}
    <Dialog open={open} onOpenChange={next => { if (!blocking) setOpen(next); }} aria-labelledby={titleId}>
      <DialogTitle id={titleId}>데이터 동기화</DialogTitle>
      <DialogContent>
        <div style={{ display: 'grid', justifyItems: 'center', gap: 16 }}>
          {!done && <Spinner size="lg" aria-hidden="true" />}
          <p role="status" aria-atomic="true">
            {done ? '동기화를 완료했습니다.' : '데이터를 동기화하고 있습니다.'}
          </p>
          {mode === 'progress' && <Progress value={processed} max={total} color={done ? 'success' : 'info'}
            aria-label="동기화 진행률" aria-valuetext={\`\${total}개 중 \${processed}개 처리\`} />}
          {blocking && <p>완료되면 자동으로 닫힙니다.</p>}
        </div>
      </DialogContent>
      {!blocking && <DialogActions>
        <Button ref={action} variant={done ? 'default' : 'outline'} onClick={() => setOpen(false)}>
          {done ? '확인' : '작업 취소'}
        </Button>
      </DialogActions>}
    </Dialog>
  </>;
}`;
