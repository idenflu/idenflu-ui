import * as React from "react";
import {
  Alert,
  AlertDescription,
  Badge,
  Box,
  Button,
  Card,
  Checkbox,
  Chip,
  DataGrid,
  DatePicker,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Heading,
  IconButton,
  Progress,
  Radio,
  RadioGroup,
  Segmented,
  Select,
  Switch,
  Tabs,
  Text,
  TextField,
  type DataGridColumn,
} from "@idenflu/idf-ui-react";
import { BellIcon, XIcon } from "@idenflu/idf-ui-react/icons";
import { themeScope } from "./scope";
import type { ThemeMode, ThemeSettings } from "./settings";

type Project = { id: string; name: string; status: "진행 중" | "검토" | "완료" };
const projects: readonly Project[] = [
  { id: "spring", name: "봄 기획전", status: "진행 중" },
  { id: "members", name: "멤버십 개편", status: "검토" },
  { id: "archive", name: "문서 보관함", status: "완료" },
];
const statusColors = { "진행 중": "info", 검토: "warning", 완료: "success" } as const;
const columns: readonly DataGridColumn<Project>[] = [
  { id: "name", header: "프로젝트", accessor: (row) => row.name },
  {
    id: "status", header: "상태", accessor: (row) => row.status,
    cell: (row) => <Chip size="sm" color={statusColors[row.status]}>{row.status}</Chip>,
  },
];
const statuses = ["진행 중", "검토", "완료"].map((value) => ({ value, label: value }));
const periods = [{ value: "week", label: "이번 주" }, { value: "month", label: "이번 달" }];
const stack = { display: "grid", gap: "var(--ids-space-03)", gridTemplateColumns: "minmax(0, 1fr)" } as const;

/** Components an app shows most, in the states a brand color, radius and density change. */
export function ThemeSample({ label }: { label: string }) {
  const [name, setName] = React.useState("봄 기획전");
  const [open, setOpen] = React.useState(false);
  const [saved, setSaved] = React.useState("");
  const [period, setPeriod] = React.useState("week");
  const description = React.useId();
  const nameError = name.trim() ? undefined : "프로젝트 이름을 입력해주세요.";
  return (
    <>
      <Box display="flex" flexWrap="wrap" alignItems="center" justifyContent="space-between" gap="var(--ids-space-03)">
        <Heading as="h3" size="lg">프로젝트 설정</Heading>
        <Badge count={3}>
          <IconButton label="알림 3건"><BellIcon /></IconButton>
        </Badge>
      </Box>
      <Tabs
        label={`${label} 업무 구분`}
        items={[
          {
            value: "edit", label: "기본 정보",
            content: (
              <form
                noValidate
                style={stack}
                onSubmit={(event) => {
                  event.preventDefault();
                  setSaved(nameError ? "" : `${name.trim()} 정보를 저장했습니다.`);
                }}
              >
                <TextField label="프로젝트 이름" required value={name} error={nameError} onChange={(event) => { setName(event.target.value); setSaved(""); }} />
                <Select label="진행 상태" options={statuses} defaultValue="진행 중" />
                <DatePicker label="마감일" defaultValue="2027-01-15" />
                <RadioGroup label="공개 범위" orientation="horizontal" defaultValue="team">
                  <Radio label="팀" value="team" />
                  <Radio label="전체" value="all" />
                </RadioGroup>
                <Checkbox label="변경 내용을 팀에 알리기" defaultChecked />
                <Switch label="자동 저장" defaultChecked />
                <Box display="flex" flexWrap="wrap" gap="var(--ids-space-02)">
                  <Button type="submit">저장</Button>
                  <Button type="button" variant="soft">미리보기</Button>
                  <Button type="button" variant="outline" color="secondary">취소</Button>
                  <Button type="button" color="danger" onClick={() => setOpen(true)}>삭제</Button>
                </Box>
                <Text as="p" role="status">{saved}</Text>
              </form>
            ),
          },
          {
            value: "help", label: "안내",
            content: <Text as="p">저장하기 전까지는 다른 팀원에게 보이지 않습니다.</Text>,
          },
        ]}
      />
      <Alert severity="info">
        <AlertDescription>검토가 끝나면 담당자에게 알림을 보냅니다.</AlertDescription>
      </Alert>
      <Card>
        <Box style={stack}>
          <Segmented label={`${label} 조회 기간`} options={periods} value={period} onValueChange={setPeriod} />
          <Progress aria-label="진행률" max={100} value={period === "week" ? 64 : 82} />
        </Box>
      </Card>
      <DataGrid
        label={`${label} 프로젝트 목록`}
        rows={projects}
        columns={columns}
        getRowId={(row) => row.id}
        getRowLabel={(row) => row.name}
        selectable
        defaultSelectedRowIds={["spring"]}
        searchable={false}
        showDensityToggle={false}
        showColumnVisibility={false}
        pagination={false}
      />
      <Dialog open={open} onOpenChange={setOpen} aria-describedby={description}>
        <header>
          <DialogTitle>프로젝트를 삭제할까요?</DialogTitle>
          <IconButton label="삭제 확인 닫기" onClick={() => setOpen(false)}><XIcon /></IconButton>
        </header>
        <DialogContent>
          <p id={description}>이 미리보기에서는 실제로 삭제하지 않습니다.</p>
        </DialogContent>
        <DialogActions>
          <Button variant="outline" color="secondary" onClick={() => setOpen(false)}>취소</Button>
          <Button color="danger" onClick={() => setOpen(false)}>삭제</Button>
        </DialogActions>
      </Dialog>
    </>
  );
}

const labels: Readonly<Record<ThemeMode, string>> = { light: "라이트", dark: "다크" };

/** One theme of the settings. ThemeScopeStyles must be rendered beside it. */
export function ThemePreview({ settings, mode, title, compared = false }: {
  settings: ThemeSettings;
  mode: ThemeMode;
  /** Shown before the theme name while two settings are side by side. */
  title?: string;
  compared?: boolean;
}) {
  // Two areas of one theme need names of their own, also for the controls inside them.
  const label = compared ? `비교 ${labels[mode]}` : labels[mode];
  const { className, ...attributes } = themeScope(settings, mode);
  return (
    <div role="region" aria-label={`${label} 미리보기`} {...attributes} className={`${className} theme-preview`}>
      <p className="theme-preview-name" aria-hidden="true">{title ? `${title} · ${labels[mode]}` : labels[mode]}</p>
      <ThemeSample label={label} />
    </div>
  );
}
