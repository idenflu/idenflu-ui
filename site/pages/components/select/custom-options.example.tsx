import { Avatar, Box, Caption, Chip, Grid, SearchSelect, Select } from "@idenflu/idf-ui-react";

const people = [
  { value: "u01", label: "김서연", description: "seoyeon@example.com", team: "기획" },
  { value: "u02", label: "이도윤", description: "doyun@example.com", team: "개발" },
  { value: "u03", label: "박지우", description: "jiwoo@example.com", team: "디자인" },
];

const projects = [
  { value: "portal", label: "고객 포털", description: "진행 중", color: "success" },
  { value: "checkout", label: "결제 개선", description: "검토 중", color: "info" },
  { value: "archive", label: "문서 이관", description: "종료", color: "neutral", disabled: true },
] as const;

export function CustomOptionsExample() {
  return (
    <Grid container columns={{ xs: 1, sm: 2 }} gap="space-04" alignItems="start">
      <SearchSelect
        label="담당자 검색"
        placeholder="이름 검색"
        options={people}
        defaultValue="u01"
        clearable
        renderOption={(person, { active }) => (
          <>
            <Avatar shape="circle" size="sm" aria-hidden="true">{person.label[0]}</Avatar>
            <Box as="span" display="grid" minWidth={0}>
              {person.label}
              <Caption color={active ? "default" : "secondary"}>{person.description}</Caption>
            </Box>
          </>
        )}
        renderValue={(person) => <>{person.label} · {person.team}</>}
      />
      <Select
        label="참여 프로젝트"
        options={projects}
        defaultValue="portal"
        renderOption={(project, { disabled }) => (
          <>
            <Box as="span" flex="1">{project.label}</Box>
            <Chip size="sm" color={project.color} disabled={disabled}>{project.description}</Chip>
          </>
        )}
        renderValue={(project) => <Chip size="sm" color={project.color}>{project.label}</Chip>}
      />
    </Grid>
  );
}
