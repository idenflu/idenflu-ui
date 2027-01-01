import { ExampleSource } from "../../../components/ExampleSource";
import * as React from "react";
import { Grid, Chip, Button, DescriptionList, DescriptionListItem, Dialog, DialogContent, DialogActions, DialogTitle, IconButton, TextField, Toast } from "@idenflu/idf-ui-react";
import { XIcon } from "@idenflu/idf-ui-react/icons";
import { ExampleFrame } from "../../../components/ExampleFrame";
import { Section } from "../../../components/Section";
import sources from "../../../dist/demo-sources.json";
import { DeleteProjectsExample } from "./delete-request.example";
import { ConfirmDeleteProjectExample } from "./confirm-delete.example";
import { ProcessingDialogDemo } from "./processing-demo";
import { APIReference, KeyboardReference, StyleReference } from "./api-reference";
import { ConfirmDialogPlaygroundDemos, DialogPlaygroundDemos } from "./playground-demo";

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
      description="기본 너비는 콘텐츠에 맞춰집니다. 좁은 화면에서는 좌우에 각각 최소 30px의 여백을 두도록 줄어듭니다."
    >
      <ExampleFrame language="tsx" label="다이얼로그 너비 예제 코드" code={widthUsage}>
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
            <div className="site-stack">
              <div className="site-row" role="group" aria-label="너비">
                {dialogWidths.map(({ value, label }) => (
                  <Button
                    key={label}
                    variant="outline"
                    color="secondary"
                    aria-pressed={size === value}
                    onClick={() => setSize(value)}
                  >
                    {label}
                  </Button>
                ))}
              </div>
              <p className="site-caption">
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
      </ExampleFrame>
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
        <ExampleSource id="doc-components-dialog-section-5" code={usage}>
          <div className="site-sample-grid">
            <div className="site-example">
              <h3 className="site-example-title">안내</h3>
              <p className="site-caption">
                내용을 읽고 확인합니다. 배경을 누르거나 Escape로 닫을 수 있습니다.
              </p>
              <div className="site-row">
                <Button variant="outline" onClick={() => setDialog("info")}>
                  안내 열기
                </Button>
              </div>
            </div>
            <div className="site-example">
              <h3 className="site-example-title">삭제 확인</h3>
              <p className="site-caption">
                삭제 대상을 확인하고 결정합니다. 처음에는 취소 버튼에
                포커스합니다.
              </p>
              <div className="site-row">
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
            <div className="site-example">
              <h3 className="site-example-title">입력과 검증</h3>
              <p className="site-caption">
                필수 값을 확인하고, 잘못 입력하면 오류 안내와 함께 입력란으로
                이동합니다.
              </p>
              <div className="site-row">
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
            aria-labelledby="site-info-dialog-title"
            aria-describedby="site-info-dialog-description"
          >
            <header>
              <DialogTitle id="site-info-dialog-title">
                공유 범위 안내
              </DialogTitle>
              <IconButton data-dialog-close="true" label="안내 닫기" onClick={() => setDialog(null)}>
                <XIcon />
              </IconButton>
            </header>
            <DialogContent>
              <p id="site-info-dialog-description">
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
            aria-labelledby="site-delete-dialog-title"
            aria-describedby="site-delete-dialog-description"
          >
            <DialogTitle id="site-delete-dialog-title">
              프로젝트를 삭제할까요?
            </DialogTitle>
            <DialogContent>
              <p id="site-delete-dialog-description">
                샘플 프로젝트를 목록에서 삭제합니다. 이 예시에서는 삭제 후 다시
                추가할 수 있습니다.
              </p>
              <div className="site-dialog-detail">
                <strong>샘플 프로젝트</strong>
                <span className="site-caption">디자인 팀 · 문서 3개</span>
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
            aria-labelledby="site-project-dialog-title"
            aria-describedby="site-project-dialog-description"
          >
            <header>
              <div>
                <DialogTitle id="site-project-dialog-title">
                  새 프로젝트
                </DialogTitle>
                <p id="site-project-dialog-description">
                  함께 시작할 프로젝트의 이름을 정해주세요.
                </p>
              </div>
              <IconButton data-dialog-close="true"
                label="새 프로젝트 닫기"
                onClick={() => setDialog(null)}
              >
                <XIcon />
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
          <p className="site-caption">
            다이얼로그 안에서는 Tab으로 이동하고 Escape로 취소할 수 있습니다.
            취소하면 실행 버튼으로 돌아갑니다.
          </p>
          {toastMessage && (
            <Toast
              severity="success"
              onClose={() => {
                setToastMessage("");
                formTrigger.current?.focus();
              }}
            >
              {toastMessage}
            </Toast>
          )}
        </ExampleSource>
      </Section>
      <Section
        id="dialog-usage-guide"
        numbered={false}
        title="사용 기준"
        description="흐름을 잠시 멈추고 확인·결정·짧은 입력을 받아야 할 때 Dialog를 사용합니다."
      >
        <ul>
          <li>목록이나 화면의 맥락을 유지하면서 상세 정보를 보거나 긴 설정을 편집할 때는 <a className="foundation-token-link" href="#/components/drawer">Drawer</a>를 사용합니다.</li>
          <li><code>header</code>의 닫기 버튼(<code>IconButton</code> 또는 ghost 아이콘 <code>Button</code>)에는 <code>data-dialog-close="true"</code>를 지정합니다. 지정한 버튼만 중립 보조색으로 표시하고 제목 첫 줄 가운데에 맞추며, 다른 버튼은 바뀌지 않습니다.</li>
          <li>버튼 옆에서 간단한 설정을 바꾸고 다른 화면 조작도 계속할 수 있어야 한다면 비모달 <a className="foundation-token-link" href="#/components/popover">Popover</a>를 사용합니다.</li>
          <li>처리할 항목을 실행 전에 확인하는 창은 <a className="foundation-token-link" href="#/patterns/bulk-actions">일괄 처리</a>에서, 저장하지 않은 변경을 확인하는 창은 <a className="foundation-token-link" href="#/patterns/save-form">등록과 저장</a>에서 확인합니다.</li>
          <li>작업 결과처럼 응답이 필요 없는 안내는 흐름을 막지 않는 Toast로 알립니다.</li>
          <li>입력 중인 폼에서 담당자 추가처럼 따로 저장하는 창을 열 때는 창을 바깥 form 밖에 둡니다. 버튼만 폼 안에 두고 창은 폼 다음에 놓습니다.</li>
          <li>확인과 취소만 묻는 창은 <a className="foundation-token-link" href="#/components/dialog?section=dialog-confirm-title">ConfirmDialog</a>를 사용합니다. 삭제나 폐기에는 destructive를 지정합니다.</li>
          <li>사유, 삭제 범위, 이름 확인처럼 <strong>입력이나 선택이 필요하면</strong> Dialog에 폼을 구성합니다. 버튼이 셋 이상인 ‘저장하고 나가기’ 같은 창도 Dialog를 사용합니다. 되돌리기 어려운 동작이면 처음 포커스를 취소 버튼에 두고, ‘삭제 요청과 재시도’ 예제처럼 요청 중과 실패를 같은 창에서 처리합니다.</li>
        </ul>
      </Section>
      <DialogPlaygroundDemos />
      <ConfirmDialogPlaygroundDemos />
      <DialogWidthDemo />
      <ProcessingDialogDemo />
      <Section
        id="dialog-delete-request"
        numbered={false}
        title="삭제 요청과 재시도"
        description="선택한 프로젝트를 삭제하면 첫 요청은 실패하고 다시 시도하면 성공합니다. 스위치를 끄면 바로 성공합니다."
      >
        <ExampleFrame language="tsx" maxHeight={480} label="삭제 요청과 재시도 예제 코드" code={sources["dialog/delete-request"]}>
          <DeleteProjectsExample />
        </ExampleFrame>
        <ul>
          <li>제목에는 삭제할 대상과 건수를 적고, 본문에는 함께 사라지는 내용과 되돌릴 수 있는지를 적습니다.</li>
          <li>요청 중에는 삭제 버튼에 loading을 지정하고 onOpenChange의 닫기 요청을 무시합니다. Escape로 닫히거나 요청이 두 번 전송되지 않습니다.</li>
          <li>실패하면 창과 선택을 유지하고, 이유를 알린 뒤 같은 버튼으로 다시 시도하게 합니다.</li>
          <li>성공하면 실행한 버튼이나 삭제한 항목으로 돌아갈 수 없으므로, 결과 문구나 다음 항목으로 포커스를 옮깁니다.</li>
        </ul>
      </Section>
      <Section
        id="dialog-confirm"
        numbered={false}
        title="ConfirmDialog 확인과 재시도"
        description="프로젝트를 삭제하면 첫 요청은 실패하고 ‘다시 시도’로 성공합니다. 성공하면 다음 프로젝트의 삭제 버튼으로, ‘검토 요청’은 처음 누른 버튼으로 포커스가 돌아옵니다."
      >
        <ExampleSource id="dialog-confirm-code" title="ConfirmDialog 전체 코드" label="ConfirmDialog 예제 코드" code={sources["dialog/confirm-delete"]}>
          <ConfirmDeleteProjectExample />
        </ExampleSource>
        <ul>
          <li>열림 상태, 요청 실행, pending과 error는 앱이 관리합니다. onConfirm에서 바로 pending을 켜고, 성공하면 open을 false로, 실패하면 pending을 끄고 error를 전달합니다.</li>
          <li>취소는 onOpenChange(false), 확인은 onConfirm으로 구분합니다. 더블 클릭과 Enter를 길게 누르는 입력은 한 번만 전달하고, pending 동안에는 취소·Escape·배경 클릭으로 닫지 않습니다.</li>
          <li>onConfirm에서 Promise를 반환하면 요청이 끝날 때까지 중복 확인을 막습니다. 같은 오류가 다시 발생해도 완료 후에는 재시도할 수 있습니다. 실패 이유는 앱에서 처리해 error로 전달합니다.</li>
          <li>destructive면 취소에, 아니면 확인 버튼에 처음 포커스를 둡니다.</li>
          <li>닫히면 호출한 버튼으로 돌아갑니다. 성공한 작업이 그 버튼을 없애면 앱이 다음 작업 대상으로 포커스를 옮깁니다.</li>
          <li>서버는 같은 요청이 다시 와도 한 번만 처리해야 합니다. 화면의 중복 방지는 새로고침이나 다른 창의 요청까지 막지 않습니다.</li>
        </ul>
      </Section>
      <Section
        title="구분선이 있는 다이얼로그"
        description="헤더·본문·하단을 회색 구분선으로 나눕니다. 긴 내용은 본문 안에서만 스크롤되며, 제목과 하단 버튼은 계속 표시됩니다."
      >
        <ExampleFrame language="tsx" label="구분선이 있는 다이얼로그 예제 코드" code={dividedUsage}>
          <Grid
            container
            columns={{ xs: 1, sm: 2 }}
            rowGap={24}
            columnGap={32}
            alignItems="start"
            className="site-field-grid"
          >
            <div className="site-example">
              <h3 className="site-example-title">기본 구성</h3>
              <p className="site-caption">
                제목과 닫기, 상세 내용, 확인 버튼을 세 영역으로 구성합니다.
              </p>
              <div className="site-row">
                <Button variant="outline" onClick={() => setDialog("divided")}>
                  구분선 타입 열기
                </Button>
              </div>
            </div>
            <div className="site-example">
              <h3 className="site-example-title">긴 본문</h3>
              <p className="site-caption">
                본문을 스크롤해도 헤더와 하단 버튼의 위치는 유지됩니다.
              </p>
              <div className="site-row">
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
            aria-labelledby="site-divided-title"
            aria-describedby="site-divided-description"
          >
            <header>
              <div>
                <DialogTitle id="site-divided-title">프로젝트 상세</DialogTitle>
                <p id="site-divided-description">
                  프로젝트의 기본 정보와 공유 범위를 확인합니다.
                </p>
              </div>
              <IconButton data-dialog-close="true"
                type="button"
                label="프로젝트 상세 닫기"
                onClick={() => setDialog(null)}
              >
                <XIcon />
              </IconButton>
            </header>
            <DialogContent>
              <div className="site-stack">
                <div>
                  <Chip color="info">진행 중</Chip>
                </div>
                <DescriptionList labelPosition="left">
                  <DescriptionListItem label="프로젝트">디자인 시스템 고도화</DescriptionListItem>
                  <DescriptionListItem label="담당 팀">프로덕트 디자인</DescriptionListItem>
                  <DescriptionListItem label="공유 범위">초대한 팀원만</DescriptionListItem>
                  <DescriptionListItem label="최근 수정">2026-11-03</DescriptionListItem>
                </DescriptionList>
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
            aria-labelledby="site-divided-scroll-title"
            aria-describedby="site-divided-scroll-description"
          >
            <header>
              <div>
                <DialogTitle id="site-divided-scroll-title">
                  프로젝트 운영 안내
                </DialogTitle>
                <p id="site-divided-scroll-description">
                  본문을 스크롤해 항목별 안내를 확인하세요.
                </p>
              </div>
              <IconButton data-dialog-close="true"
                type="button"
                label="운영 안내 닫기"
                onClick={() => setDialog(null)}
              >
                <XIcon />
              </IconButton>
            </header>
            <DialogContent tabIndex={0} aria-label="운영 안내 본문">
              <div className="site-stack">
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
                    <h3 className="site-example-title">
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
        </ExampleFrame>
      </Section>
      <APIReference />
      <KeyboardReference />
      <StyleReference />
    </>
  );
}

export const usage = `import { useId, useRef, useState, type FormEvent } from 'react';
import { Button, Dialog, DialogTitle, DialogContent, DialogActions, IconButton, TextField } from '@idenflu/idf-ui-react';
import { XIcon } from '@idenflu/idf-ui-react/icons';
import '@idenflu/idf-ui-react/styles.css';

// 안내: 배경을 누르거나 Escape로 닫고, 처음에는 확인 버튼에 포커스합니다.
export function DialogExample() {
  const [open, setOpen] = useState(false);
  const titleId = useId();
  const descriptionId = useId();
  const confirmRef = useRef<HTMLButtonElement>(null);
  return <>
    <Button variant="outline" onClick={() => setOpen(true)}>안내 열기</Button>
    <Dialog open={open} onOpenChange={setOpen} closeOnBackdrop initialFocusRef={confirmRef}
            aria-labelledby={titleId} aria-describedby={descriptionId}>
      <header>
        <DialogTitle id={titleId}>공유 범위 안내</DialogTitle>
        <IconButton data-dialog-close="true" label="안내 닫기" onClick={() => setOpen(false)}>
          <XIcon />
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

// 삭제 확인: 배경을 눌러도 닫지 않고, 처음에는 취소 버튼에 포커스합니다.
export function DeleteDialogExample({ onDelete }: { onDelete: () => void }) {
  const [open, setOpen] = useState(false);
  const titleId = useId();
  const cancelRef = useRef<HTMLButtonElement>(null);
  return <>
    <Button variant="outline" onClick={() => setOpen(true)}>삭제 확인</Button>
    <Dialog open={open} onOpenChange={setOpen} initialFocusRef={cancelRef} aria-labelledby={titleId}>
      <DialogTitle id={titleId}>프로젝트를 삭제할까요?</DialogTitle>
      <DialogContent>
        <p>선택한 프로젝트를 목록에서 삭제합니다.</p>
      </DialogContent>
      <DialogActions>
        <Button ref={cancelRef} variant="outline" onClick={() => setOpen(false)}>취소</Button>
        <Button color="danger" onClick={() => { onDelete(); setOpen(false); }}>삭제</Button>
      </DialogActions>
    </Dialog>
  </>;
}

// 입력과 검증: 하단 버튼을 form 속성으로 본문 폼과 연결하고, 오류가 있으면 입력란으로 이동합니다.
export function ProjectDialogExample({ onCreate }: { onCreate: (name: string) => void }) {
  const [open, setOpen] = useState(false);
  const [name, setName] = useState('');
  const [error, setError] = useState('');
  const nameRef = useRef<HTMLInputElement>(null);
  const titleId = useId();
  const formId = useId();
  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const value = name.trim();
    if (!value) {
      setError('프로젝트 이름을 입력해주세요.');
      nameRef.current?.focus();
      return;
    }
    onCreate(value);
    setOpen(false);
  };
  return <>
    <Button variant="outline" onClick={() => { setName(''); setError(''); setOpen(true); }}>
      다이얼로그 열기
    </Button>
    <Dialog open={open} onOpenChange={setOpen} closeOnBackdrop initialFocusRef={nameRef}
            aria-labelledby={titleId}>
      <DialogTitle id={titleId}>새 프로젝트</DialogTitle>
      <DialogContent>
        <form id={formId} noValidate onSubmit={submit}>
          <TextField ref={nameRef} label="프로젝트 이름" name="project" required maxLength={40}
                     value={name} error={error || undefined}
                     onChange={event => { setName(event.target.value); setError(''); }} />
        </form>
      </DialogContent>
      <DialogActions>
        <Button variant="outline" onClick={() => setOpen(false)}>취소</Button>
        <Button type="submit" form={formId}>만들기</Button>
      </DialogActions>
    </Dialog>
  </>;
}`;

const widthUsage = `import { useState } from 'react';
import { Button, Dialog, DialogTitle, DialogContent, DialogActions } from '@idenflu/idf-ui-react';

export function DialogWidthExample() {
  const [open, setOpen] = useState(false);
  return <>
    <Button variant="outline" onClick={() => setOpen(true)}>너비 미리보기 열기</Button>
    {/* size를 생략하면 콘텐츠에 맞춥니다. sm 360px · md 640px · lg 800px
        또는 size={720}처럼 픽셀 숫자를 지정합니다. */}
    <Dialog size="md" open={open} onOpenChange={setOpen}>
      <DialogTitle>다이얼로그 너비 비교</DialogTitle>
      <DialogContent>
        <p>좁은 화면에서는 좌우 여백을 남기고 줄어듭니다.</p>
      </DialogContent>
      <DialogActions>
        <Button variant="outline" onClick={() => setOpen(false)}>닫기</Button>
      </DialogActions>
    </Dialog>
  </>;
}`;

const dividedUsage = `import { useId, useState } from 'react';
import { Button, Dialog, DialogTitle, DialogContent, DialogActions, IconButton } from '@idenflu/idf-ui-react';
import { XIcon } from '@idenflu/idf-ui-react/icons';

export function DividedDialogExample() {
  const [open, setOpen] = useState(false);
  const titleId = useId();
  const descriptionId = useId();
  return <>
    <Button variant="outline" onClick={() => setOpen(true)}>구분선 타입 열기</Button>
    {/* 긴 본문은 DialogContent 안에서만 스크롤하고 헤더와 하단 버튼은 고정합니다. */}
    <Dialog variant="divided" open={open} onOpenChange={setOpen} closeOnBackdrop
            style={{ maxHeight: 'min(640px, calc(100dvh - 32px))' }}
            aria-labelledby={titleId} aria-describedby={descriptionId}>
      <header>
        <div>
          <DialogTitle id={titleId}>프로젝트 상세</DialogTitle>
          <p id={descriptionId}>프로젝트의 기본 정보와 공유 범위를 확인합니다.</p>
        </div>
        <IconButton data-dialog-close="true" label="프로젝트 상세 닫기" onClick={() => setOpen(false)}>
          <XIcon />
        </IconButton>
      </header>
      {/* 스크롤되는 본문은 키보드로도 스크롤할 수 있게 tabIndex와 이름을 지정합니다. */}
      <DialogContent tabIndex={0} aria-label="프로젝트 상세 본문">
        <p>공통 컴포넌트와 패턴을 정리하고, 제품 전반에 일관된 사용 경험을 적용합니다.</p>
      </DialogContent>
      <DialogActions>
        <Button variant="outline" onClick={() => setOpen(false)}>취소</Button>
        <Button onClick={() => setOpen(false)}>확인</Button>
      </DialogActions>
    </Dialog>
  </>;
}`;
