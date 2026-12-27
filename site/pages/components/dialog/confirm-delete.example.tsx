import * as React from "react";
import { Box, Button, ConfirmDialog, Heading, Switch, Text } from "@idenflu/idf-ui-react";

const initialProjects = [
  { id: "logistics", name: "물류 센터 개선" },
  { id: "app", name: "모바일 앱 개편" },
  { id: "tools", name: "전사 협업 도구 전환과 운영 안내 문서 정비를 함께 진행하는 2027년 상반기 장기 프로젝트" },
];

// 실제 앱에서는 서버에 요청하는 코드로 바꿉니다.
const request = (fail = false) =>
  new Promise<void>((resolve, reject) => {
    setTimeout(() => (fail ? reject(new Error("request failed")) : resolve()), 1200);
  });

export function ConfirmDeleteProjectExample() {
  const [projects, setProjects] = React.useState(initialProjects);
  // 창이 닫히는 동안에도 내용이 남도록 대상은 열림 상태와 따로 둡니다.
  const [target, setTarget] = React.useState(initialProjects[0]);
  const [deleteOpen, setDeleteOpen] = React.useState(false);
  const [reviewOpen, setReviewOpen] = React.useState(false);
  const [pending, setPending] = React.useState(false);
  const [error, setError] = React.useState("");
  const [failNext, setFailNext] = React.useState(true);
  const [result, setResult] = React.useState("");
  const deleteButtons = React.useRef(new Map<string, HTMLButtonElement>());
  const heading = React.useRef<HTMLHeadingElement>(null);
  const focusAfter = React.useRef<string | null>(null);

  // 삭제한 행의 버튼은 사라지므로 다음 행의 삭제 버튼, 남은 행이 없으면 목록 제목으로 옮깁니다.
  React.useEffect(() => {
    const id = focusAfter.current;
    if (id == null) return;
    focusAfter.current = null;
    (deleteButtons.current.get(id) ?? heading.current)?.focus();
  }, [projects]);

  async function deleteProject() {
    setPending(true);
    setError("");
    try {
      await request(failNext);
      const index = projects.findIndex((project) => project.id === target.id);
      const next = projects.filter((project) => project.id !== target.id);
      focusAfter.current = (next[index] ?? next[index - 1])?.id ?? "";
      setProjects(next);
      setResult(`‘${target.name}’ 프로젝트를 삭제했습니다.`);
      setDeleteOpen(false);
    } catch {
      setError("서버에 연결할 수 없어 삭제하지 못했습니다. 다시 시도해주세요.");
      setFailNext(false);
    } finally {
      setPending(false);
    }
  }

  // 호출 버튼이 남아 있으면 창이 닫힐 때 포커스가 그 버튼으로 돌아갑니다.
  async function requestReview() {
    setPending(true);
    await request();
    setPending(false);
    setReviewOpen(false);
    setResult("검토 요청을 보냈습니다.");
  }

  return (
    <Box display="grid" gap="var(--ids-space-04)" width="100%" minWidth={0}>
      <Switch label="첫 삭제 요청 실패시키기" checked={failNext} onChange={(event) => setFailNext(event.currentTarget.checked)} />
      <Heading as="h3" size="sm" ref={heading} tabIndex={-1}>프로젝트 {projects.length}개</Heading>
      <Box as="ul" display="grid" gap="var(--ids-space-02)" margin={0} padding={0} style={{ listStyle: "none" }} aria-label="프로젝트">
        {projects.map((project) => (
          <Box as="li" key={project.id} display="flex" alignItems="center" justifyContent="space-between" gap="var(--ids-space-03)">
            <Text style={{ minWidth: 0, overflowWrap: "anywhere" }}>{project.name}</Text>
            <Button
              ref={(element) => {
                if (element) deleteButtons.current.set(project.id, element);
                else deleteButtons.current.delete(project.id);
              }}
              size="sm"
              variant="outline"
              color="danger"
              aria-label={`${project.name} 삭제`}
              style={{ flex: "none" }}
              onClick={() => {
                setTarget(project);
                setError("");
                setDeleteOpen(true);
              }}
            >
              삭제
            </Button>
          </Box>
        ))}
      </Box>
      <Text as="p" role="status">{result}</Text>
      <Box display="flex" flexWrap="wrap" gap="var(--ids-space-02)">
        <Button variant="outline" onClick={() => setReviewOpen(true)}>검토 요청</Button>
        {projects.length < initialProjects.length && (
          <Button
            variant="ghost"
            color="secondary"
            onClick={() => {
              setProjects(initialProjects);
              setResult("프로젝트를 모두 다시 추가했습니다.");
            }}
          >
            예시 되돌리기
          </Button>
        )}
      </Box>
      <ConfirmDialog
        destructive
        open={deleteOpen}
        onOpenChange={setDeleteOpen}
        title={`‘${target.name}’ 프로젝트를 삭제할까요?`}
        description="연결된 일정과 첨부 파일도 함께 삭제되며 되돌릴 수 없습니다."
        confirmLabel="삭제"
        pendingLabel="삭제하고 있습니다."
        pending={pending}
        error={error}
        onConfirm={deleteProject}
      />
      <ConfirmDialog
        open={reviewOpen}
        onOpenChange={setReviewOpen}
        title="팀에 검토를 요청할까요?"
        description="프로젝트 목록을 팀 검토함에 보냅니다."
        confirmLabel="요청"
        pending={pending}
        onConfirm={requestReview}
      />
    </Box>
  );
}
