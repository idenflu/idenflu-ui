import * as React from "react";
import { Grid, Button, Icon, Select, Switch, Table, TableContainer, TableHeader, TableBody, TableRow, TableHeaderCell, TableCell, TextField } from "@idenflu/mono-react";
import { Section } from "../../../components/Section";

const sizes = [
  {
    value: "sm",
    name: "Small",
    height: 30,
    padding: 10,
    icon: 14,
    switchTrack: "28 × 16",
  },
  {
    value: "md",
    name: "Medium",
    height: 36,
    padding: 12,
    icon: 16,
    switchTrack: "36 × 20",
  },
  {
    value: "lg",
    name: "Large",
    height: 42,
    padding: 16,
    icon: 18,
    switchTrack: "44 × 24",
  },
] as const;

export function SizeDemos() {
  const [message, setMessage] = React.useState("");
  return (
    <>
      <Section
        title="사이즈 토큰"
        description="sm·md·lg에 같은 크기 규칙을 적용합니다. 표의 수치는 기본 설정 기준이며 화면 조정 값에 따라 실제 크기가 달라집니다."
      >
        <TableContainer label="사이즈 토큰">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHeaderCell scope="col">Size</TableHeaderCell>
                <TableHeaderCell scope="col">높이</TableHeaderCell>
                <TableHeaderCell scope="col">좌우 패딩</TableHeaderCell>
                <TableHeaderCell scope="col">아이콘</TableHeaderCell>
                <TableHeaderCell scope="col">스위치 트랙</TableHeaderCell>
              </TableRow>
            </TableHeader>
            <TableBody>
              {sizes.map((size) => (
                <TableRow key={size.value}>
                  <TableCell>
                    {size.value}
                    {size.value === "md" ? " · 기본" : ""}
                  </TableCell>
                  <TableCell>{size.height}px</TableCell>
                  <TableCell>{size.padding}px</TableCell>
                  <TableCell>{size.icon}px</TableCell>
                  <TableCell>{size.switchTrack}px</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableContainer>
      </Section>
      <Section
        title="같은 크기로 조합"
        description="버튼·입력·선택 컨트롤의 크기를 함께 맞춰 비교해보세요."
      >
        <Grid
          columns={{ base: 1, sm: 3 }}
          gap={6}
          alignItems="start"
          className="react-studio-size-grid"
        >
          {sizes.map((size) => (
            <section
              className="react-studio-example react-studio-stack"
              key={size.value}
              aria-label={`${size.name} 예시`}
            >
              <div>
                <h3 className="react-studio-example-title">{size.name}</h3>
                <p className="react-studio-caption">
                  {size.value} · {size.height}px height
                </p>
              </div>
              <div
                className="react-studio-row"
                style={{ minHeight: "var(--size-lg-height)" }}
              >
                <Button
                  size={size.value}
                  onClick={() => setMessage(`${size.name} 버튼을 눌렀습니다.`)}
                >
                  <Icon name="plus" />
                  새로 만들기
                </Button>
                <Button
                  size={size.value}
                  variant="outline"
                  iconOnly
                  aria-label={`${size.name} 추가`}
                  onClick={() =>
                    setMessage(`${size.name} 아이콘 버튼을 눌렀습니다.`)
                  }
                >
                  <Icon name="plus" />
                </Button>
              </div>
              <div
                style={{
                  minHeight:
                    "calc(var(--size-lg-height) + var(--line-height-control) + var(--space-02))",
                }}
              >
                <TextField
                  label={`${size.value.toUpperCase()} 입력`}
                  size={size.value}
                  defaultValue="idenflu mono"
                />
              </div>
              <div
                style={{
                  minHeight:
                    "calc(var(--size-lg-height) + var(--line-height-control) + var(--space-02))",
                }}
              >
                <Select
                  label={`${size.value.toUpperCase()} 옵션`}
                  size={size.value}
                  defaultValue="default"
                  options={[
                    { value: "default", label: "기본 옵션" },
                    { value: "other", label: "다른 옵션" },
                  ]}
                />
              </div>
              <Switch
                label={`${size.name} 알림`}
                size={size.value}
                defaultChecked
              />
            </section>
          ))}
        </Grid>
        <p className="component-helper" role="status">
          {message}
        </p>
      </Section>
    </>
  );
}
