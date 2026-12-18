import { ExampleSource } from "../../../components/ExampleSource";
import * as React from "react";
import { Grid, Badge, Button, Dialog, DialogContent, DialogActions, DialogTitle, Icon, IconButton, TextField, Toast } from "@idenflu/idf-ui-react";
import { Section } from "../../../components/Section";
import { ProcessingDialogDemo } from "./processing-demo";
import { DetailRows } from "../detail-rows";
import { APIReference } from "./api-reference";

const dialogWidths = [
  { value: undefined, label: "콘텐츠에 맞춤" },
  { value: "sm", label: "SM · 360px" },
  { value: "md", label: "MD · 640px" },
  { value: "lg", label: "LG · 800px" },
  { value: 720, label: "직접 지정 · 720px" },
] as const;

function DialogWidthDemo() {
  const [size, setSize] =
    React.useState<(typeof dialogWidths)[number]["value"]>(undefined);
  const [open, setOpen] = React.useState(false);
  const titleId = React.useId();

  return (
    <Section
      title="다이얼로그 너비 비교"
      description="기본 너비는 콘텐츠에 맞춰집니다. 좁은 화면에서는 좌우 여백을 확보할 수 있는 너비까지 줄어듭니다."
    >
      <Button
        variant="outline"
        onClick={() => {
          setSize(undefined);
          setOpen(true);
        }}
      >
        너비 미리보기 열기
      </Button>
      <Dialog
        size={size}
        open={open}
        onOpenChange={setOpen}
        aria-labelledby={titleId}
      >
        <DialogTitle id={titleId}>다이얼로그 너비 비교</DialogTitle>
        <DialogContent>
          <div className="react-studio-stack">
            <div className="react-studio-row" role="group" aria-label="너비">
              {dialogWidths.map(({ value, label }) => (
                <Button
                  key={label}
                  variant={size === value ? "default" : "outline"}
                  aria-pressed={size === value}
                  onClick={() => setSize(value)}
                >
                  {label}
                </Button>
              ))}
            </div>
            <p className="react-studio-caption">
              <code>
                {size === undefined
                  ? "size 생략"
                  : typeof size === "number"
                  ? `size={${size}}`
                  : `size="${size}"`}
              </code>
            </p>
          </div>
        </DialogContent>
        <DialogActions>
          <Button variant="outline" onClick={() => setOpen(false)}>
            닫기
          </Button>
        </DialogActions>
      </Dialog>
    </Section>
  );
}

export function DialogDemos() {
  const [dialog, setDialog] = React.useState<
    "info" | "delete" | "form" | "divided" | "divided-scroll" | null
  >(null);
  const [dividedFeedback, setDividedFeedback] = React.useState("");
  const [name, setName] = React.useState("");
  const [error, setError] = React.useState("");
  const [feedback, setFeedback] = React.useState("");
  const [deleted, setDeleted] = React.useState(false);
  const [toastMessage, setToastMessage] = React.useState("");
  const nameRef = React.useRef<HTMLInputElement>(null);
  const infoConfirm = React.useRef<HTMLButtonElement>(null);
  const deleteCancel = React.useRef<HTMLButtonElement>(null);
  const formTrigger = React.useRef<HTMLButtonElement>(null);
  const projectFormId = React.useId();
  const deleteReset = React.useRef<HTMLButtonElement>(null);
  React.useEffect(() => {
    if (dialog === "info") infoConfirm.current?.focus();
    else if (dialog === "delete") deleteCancel.current?.focus();
    else if (dialog === "form") nameRef.current?.focus();
  }, [dialog]);
  React.useEffect(() => {
    if (deleted) deleteReset.current?.focus();
  }, [deleted]);
  const closeDialog = (open: boolean) => {
    if (!open) setDialog(null);
  };

  return (
    <>
      <Section
        title="다이얼로그"
        description="안내, 중요한 결정, 짧은 입력처럼 사용자의 집중이 필요한 상황을 비교합니다."
      >
        <div className="react-studio-sample-grid">
          <div className="react-studio-example">
            <h3 className="react-studio-example-title">안내</h3>
            <p className="react-studio-caption">
              내용을 읽고 확인합니다. 배경을 누르거나 Escape로 닫을 수 있습니다.
            </p>
            <div className="react-studio-row">
              <Button variant="outline" onClick={() => setDialog("info")}>
                안내 열기
              </Button>
            </div>
          </div>
          <div className="react-studio-example">
            <h3 className="react-studio-example-title">삭제 확인</h3>
            <p className="react-studio-caption">
              삭제 대상을 확인하고 결정합니다. 처음에는 취소 버튼에
              포커스합니다.
            </p>
            <div className="react-studio-row">
              <Button
                variant="outline"
                disabled={deleted}
                onClick={() => setDialog("delete")}
              >
                삭제 확인
              </Button>
              {deleted && (
                <Button
                  ref={deleteReset}
                  variant="ghost"
                  onClick={() => {
                    setDeleted(false);
                    setFeedback("샘플 프로젝트를 다시 추가했습니다.");
                  }}
                >
                  다시 추가
                </Button>
              )}
            </div>
            <p role="status" className="component-helper">
              {deleted ? "샘플 프로젝트 삭제됨" : "샘플 프로젝트 1개"}
            </p>
          </div>
          <div className="react-studio-example">
            <h3 className="react-studio-example-title">입력과 검증</h3>
            <p className="react-studio-caption">
              필수 값을 확인하고, 잘못 입력하면 오류 안내와 함께 입력란으로
              이동합니다.
            </p>
            <div className="react-studio-row">
              <Button
                ref={formTrigger}
                variant="outline"
                onClick={() => {
                  setName("");
                  setError("");
                  setDialog("form");
                }}
              >
                다이얼로그 열기
              </Button>
            </div>
          </div>
        </div>
        <p role="status" className="component-helper">
          {feedback}
        </p>
        <Dialog
          open={dialog === "info"}
          onOpenChange={closeDialog}
          closeOnBackdrop
          aria-labelledby="studio-info-dialog-title"
          aria-describedby="studio-info-dialog-description"
        >
          <header>
            <DialogTitle id="studio-info-dialog-title">
              공유 범위 안내
            </DialogTitle>
            <IconButton label="안내 닫기" onClick={() => setDialog(null)}>
              <Icon name="x" />
            </IconButton>
          </header>
          <DialogContent>
            <p id="studio-info-dialog-description">
              초대한 팀원만 프로젝트를 볼 수 있습니다. 공유 범위는 프로젝트
              설정에서 변경할 수 있습니다.
            </p>
          </DialogContent>
          <DialogActions>
            <Button ref={infoConfirm} onClick={() => setDialog(null)}>
              확인
            </Button>
          </DialogActions>
        </Dialog>
        <Dialog
          open={dialog === "delete"}
          onOpenChange={closeDialog}
          aria-labelledby="studio-delete-dialog-title"
          aria-describedby="studio-delete-dialog-description"
        >
          <DialogTitle id="studio-delete-dialog-title">
            프로젝트를 삭제할까요?
          </DialogTitle>
          <DialogContent>
            <p id="studio-delete-dialog-description">
              샘플 프로젝트를 목록에서 삭제합니다. 이 예시에서는 삭제 후 다시
              추가할 수 있습니다.
            </p>
            <div className="react-studio-dialog-detail">
              <strong>샘플 프로젝트</strong>
              <span className="react-studio-caption">디자인 팀 · 문서 3개</span>
            </div>
          </DialogContent>
          <DialogActions>
            <Button
              ref={deleteCancel}
              variant="outline"
              onClick={() => setDialog(null)}
            >
              취소
            </Button>
            <Button
              color="danger"
              onClick={() => {
                setDeleted(true);
                setFeedback("샘플 프로젝트를 삭제했습니다.");
                setDialog(null);
              }}
            >
              삭제
            </Button>
          </DialogActions>
        </Dialog>
        <Dialog
          open={dialog === "form"}
          onOpenChange={closeDialog}
          closeOnBackdrop
          aria-labelledby="studio-project-dialog-title"
          aria-describedby="studio-project-dialog-description"
        >
          <header>
            <div>
              <DialogTitle id="studio-project-dialog-title">
                새 프로젝트
              </DialogTitle>
              <p id="studio-project-dialog-description">
                함께 시작할 프로젝트의 이름을 정해주세요.
              </p>
            </div>
            <IconButton
              label="새 프로젝트 닫기"
              onClick={() => setDialog(null)}
            >
              <Icon name="x" />
            </IconButton>
          </header>
          <DialogContent>
            <form
              id={projectFormId}
              noValidate
              onSubmit={(event) => {
                event.preventDefault();
                const value = name.trim();
                if (!value) {
                  setError("프로젝트 이름을 입력해주세요.");
                  nameRef.current?.focus();
                  return;
                }
                setFeedback(`${value} 프로젝트를 만들었습니다.`);
                setToastMessage(`${value} 프로젝트가 생성되었습니다.`);
                setDialog(null);
              }}
            >
              <TextField
                ref={nameRef}
                label="프로젝트 이름"
                name="project"
                value={name}
                onChange={(event) => {
                  setName(event.target.value);
                  setError("");
                }}
                placeholder="예: 앱 리디자인"
                maxLength={40}
                required
                error={error || undefined}
              />
            </form>
          </DialogContent>
          <DialogActions>
            <Button variant="outline" onClick={() => setDialog(null)}>
              취소
            </Button>
            <Button type="submit" form={projectFormId}>
              만들기
            </Button>
          </DialogActions>
        </Dialog>
        <p className="react-studio-caption">
          다이얼로그 안에서는 Tab으로 이동하고 Escape로 취소할 수 있습니다.
          취소하면 실행 버튼으로 돌아갑니다.
        </p>
        {toastMessage && (
          <Toast
            severity="success"
            onDismiss={() => {
              setToastMessage("");
              formTrigger.current?.focus();
            }}
          >
            {toastMessage}
          </Toast>
        )}
        <ExampleSource id="doc-components-dialog-section-5" code={usage} />
      </Section>
      <DialogWidthDemo />
      <ProcessingDialogDemo />
      <Section
        title="구분선이 있는 다이얼로그"
        description="헤더·본문·하단을 회색 구분선으로 나눕니다. 긴 내용은 본문 안에서만 스크롤되며, 제목과 하단 버튼은 계속 표시됩니다."
      >
        <Grid
          columns={{ base: 1, sm: 2 }}
          rowGap={6}
          columnGap={8}
          alignItems="start"
          className="react-studio-field-grid"
        >
          <div className="react-studio-example">
            <h3 className="react-studio-example-title">기본 구성</h3>
            <p className="react-studio-caption">
              제목과 닫기, 상세 내용, 확인 버튼을 세 영역으로 구성합니다.
            </p>
            <div className="react-studio-row">
              <Button variant="outline" onClick={() => setDialog("divided")}>
                구분선 타입 열기
              </Button>
            </div>
          </div>
          <div className="react-studio-example">
            <h3 className="react-studio-example-title">긴 본문</h3>
            <p className="react-studio-caption">
              본문을 스크롤해도 헤더와 하단 버튼의 위치는 유지됩니다.
            </p>
            <div className="react-studio-row">
              <Button
                variant="outline"
                onClick={() => setDialog("divided-scroll")}
              >
                스크롤 타입 열기
              </Button>
            </div>
          </div>
        </Grid>
        <p role="status" className="component-helper">
          {dividedFeedback}
        </p>
        <Dialog
          variant="divided"
          open={dialog === "divided"}
          onOpenChange={closeDialog}
          closeOnBackdrop
          aria-labelledby="studio-divided-title"
          aria-describedby="studio-divided-description"
        >
          <header>
            <div>
              <DialogTitle id="studio-divided-title">프로젝트 상세</DialogTitle>
              <p id="studio-divided-description">
                프로젝트의 기본 정보와 공유 범위를 확인합니다.
              </p>
            </div>
            <IconButton
              type="button"
              label="프로젝트 상세 닫기"
              onClick={() => setDialog(null)}
            >
              <Icon name="x" />
            </IconButton>
          </header>
          <DialogContent>
            <div className="react-studio-stack">
              <div>
                <Badge color="primary">진행 중</Badge>
              </div>
              <DetailRows
                style={{ margin: 0 }}
                items={[
                  ["프로젝트", "디자인 시스템 고도화"],
                  ["담당 팀", "프로덕트 디자인"],
                  ["공유 범위", "초대한 팀원만"],
                  ["최근 수정", "2026-11-03"],
                ]}
              />
              <p>
                공통 컴포넌트와 패턴을 정리하고, 제품 전반에 일관된 사용 경험을
                적용합니다.
              </p>
            </div>
          </DialogContent>
          <DialogActions>
            <Button variant="outline" onClick={() => setDialog(null)}>
              취소
            </Button>
            <Button
              onClick={() => {
                setDialog(null);
                setDividedFeedback("프로젝트 상세를 확인했습니다.");
              }}
            >
              확인
            </Button>
          </DialogActions>
        </Dialog>
        <Dialog
          variant="divided"
          style={{ maxHeight: "min(640px, calc(100dvh - 32px))" }}
          open={dialog === "divided-scroll"}
          onOpenChange={closeDialog}
          closeOnBackdrop
          aria-labelledby="studio-divided-scroll-title"
          aria-describedby="studio-divided-scroll-description"
        >
          <header>
            <div>
              <DialogTitle id="studio-divided-scroll-title">
                프로젝트 운영 안내
              </DialogTitle>
              <p id="studio-divided-scroll-description">
                본문을 스크롤해 항목별 안내를 확인하세요.
              </p>
            </div>
            <IconButton
              type="button"
              label="운영 안내 닫기"
              onClick={() => setDialog(null)}
            >
              <Icon name="x" />
            </IconButton>
          </header>
          <DialogContent tabIndex={0} aria-label="운영 안내 본문">
            <div className="react-studio-stack">
              {[
                [
                  "프로젝트 개요",
                  "프로젝트의 목적과 작업 범위를 팀원에게 공유합니다. 목표와 완료 기준을 먼저 정리하면 작업 과정에서 같은 기준으로 의사결정할 수 있습니다.",
                ],
                [
                  "팀원과 역할",
                  "프로젝트에 필요한 팀원을 초대하고 담당 역할을 정합니다. 새로운 팀원이 참여하면 진행 중인 작업과 필요한 자료를 함께 안내해주세요.",
                ],
                [
                  "공유 범위",
                  "초대된 팀원만 프로젝트 내용을 확인할 수 있습니다. 외부에 자료를 전달하기 전에는 공유 대상과 공개할 정보의 범위를 확인해주세요.",
                ],
                [
                  "작업 상태",
                  "시작 전, 진행 중, 검토 중, 완료 상태를 사용해 작업 흐름을 관리합니다. 상태를 변경할 때는 다음 작업자가 확인할 내용을 함께 남겨주세요.",
                ],
                [
                  "일정 관리",
                  "시작일과 마감일을 등록하고 변경사항을 팀원과 공유합니다. 일정이 조정되면 연결된 작업의 마감일과 검토 시간도 함께 확인해주세요.",
                ],
                [
                  "검토와 피드백",
                  "검토가 필요한 부분과 원하는 피드백을 구체적으로 적습니다. 결정을 마친 뒤에는 반영한 내용과 남은 작업을 기록해 다음 단계를 이어갑니다.",
                ],
                [
                  "파일과 문서",
                  "최신 문서를 쉽게 찾을 수 있도록 파일명과 저장 위치를 정리합니다. 확정된 자료와 작업 중인 자료를 구분하고 관련 작업에 링크를 연결해주세요.",
                ],
                [
                  "변경 기록",
                  "주요 결정과 변경 이유를 기록해 이후에 맥락을 확인할 수 있도록 합니다. 영향을 받는 화면이나 컴포넌트가 있다면 함께 기재해주세요.",
                ],
                [
                  "알림 설정",
                  "필요한 채널에서 중요한 변경사항을 받아보세요. 담당자가 바뀌거나 검토 요청이 생겼을 때 필요한 사람이 안내를 받을 수 있도록 설정합니다.",
                ],
                [
                  "프로젝트 완료",
                  "완료 기준을 확인하고 남아 있는 작업과 전달할 자료를 정리합니다. 운영 중 참고할 문서를 남기고 후속 작업의 담당자를 명확하게 안내해주세요.",
                ],
              ].map(([title, description], index) => (
                <section key={title}>
                  <h3 className="react-studio-example-title">
                    {index + 1}. {title}
                  </h3>
                  <p>{description}</p>
                </section>
              ))}
            </div>
          </DialogContent>
          <DialogActions>
            <Button variant="outline" onClick={() => setDialog(null)}>
              취소
            </Button>
            <Button
              onClick={() => {
                setDialog(null);
                setDividedFeedback("프로젝트 운영 안내를 확인했습니다.");
              }}
            >
              확인
            </Button>
          </DialogActions>
        </Dialog>
      </Section>
      <APIReference />
    </>
  );
}

export const usage = `import { useEffect, useId, useRef, useState } from 'react';
import { Button, Dialog, DialogTitle, DialogContent, DialogActions, Icon, IconButton, NovaSpinner } from '@idenflu/idf-ui-react';
import '@idenflu/idf-ui-react/styles.css';

export function DialogExample() {
  const [open, setOpen] = useState(false);
  const titleId = useId();
  const descriptionId = useId();
  const confirmRef = useRef<HTMLButtonElement>(null);
  return <>
    <Button onClick={() => setOpen(true)}>안내 열기</Button>
    <Dialog open={open} onOpenChange={setOpen} closeOnBackdrop initialFocusRef={confirmRef}
            aria-labelledby={titleId} aria-describedby={descriptionId}>
      <header>
        <DialogTitle id={titleId}>공유 범위 안내</DialogTitle>
        <IconButton label="안내 닫기" onClick={() => setOpen(false)}>
          <Icon name="x" />
        </IconButton>
      </header>
      <DialogContent>
        <p id={descriptionId}>초대한 팀원만 프로젝트를 볼 수 있습니다.</p>
      </DialogContent>
      <DialogActions>
        <Button ref={confirmRef} onClick={() => setOpen(false)}>확인</Button>
      </DialogActions>
    </Dialog>
  </>;
}

// 버튼 없는 유형은 <ProcessingDialogExample blocking />으로 사용합니다.
export function ProcessingDialogExample({ blocking = false }: { blocking?: boolean }) {
  const titleId = useId();
  const action = useRef<HTMLButtonElement>(null);
  const [open, setOpen] = useState(false);
  const [done, setDone] = useState(false);
  useEffect(() => {
    if (!open) return;
    // 실제 앱에서는 비동기 작업 결과에 맞춰 완료 상태를 갱신합니다.
    const timer = window.setTimeout(() => {
      setDone(true);
      if (blocking) setOpen(false);
    }, 4500);
    return () => window.clearTimeout(timer);
  }, [open, blocking]);
  useEffect(() => {
    if (open && done) action.current?.focus();
  }, [open, done]);
  return <>
    <Button onClick={() => { setDone(false); setOpen(true); }}>
      {blocking ? '버튼 없는 처리 시작' : '동기화 시작'}
    </Button>
    <Dialog open={open} onOpenChange={next => { if (!blocking) setOpen(next); }} aria-labelledby={titleId}>
      <DialogTitle id={titleId}>데이터 동기화</DialogTitle>
      <DialogContent>
        <div style={{ display: 'grid', justifyItems: 'center', gap: 16 }}>
          {!done && <NovaSpinner size={56} aria-hidden="true" />}
          <p role="status" aria-atomic="true">
            {done ? '동기화를 완료했습니다.' : '데이터를 동기화하고 있습니다.'}
          </p>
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
