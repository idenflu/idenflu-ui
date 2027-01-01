import { ExampleSource } from "../../../components/ExampleSource";
import * as React from "react";
import { Grid, Alert, AlertDescription, AlertTitle, Button } from "@idenflu/idf-ui-react";
import { InfoIcon } from "@idenflu/idf-ui-react/icons";
import { ExampleFrame } from "../../../components/ExampleFrame";
import { Section } from "../../../components/Section";
import { APIReference } from "./api-reference";
import { AlertPlaygroundDemos } from "./playground-demo";

export function AlertDemos() {
  const [result, setResult] = React.useState<"success" | "danger" | null>(null);
  const messages = [
    ["info", "안내", "변경사항은 저장 후 적용됩니다."],
    ["success", "완료", "모든 변경사항을 저장했습니다."],
    [
      "warning",
      "주의",
      "저장 공간이 부족합니다. 불필요한 파일을 정리해 주세요.",
    ],
    [
      "danger",
      "오류",
      "변경사항을 저장하지 못했습니다. 연결을 확인하고 다시 시도해 주세요.",
    ],
  ] as const;

  return (
    <>
      <Section
        title="인라인 알림"
        description="관련된 입력이나 작업 영역 가까이에 안내와 결과를 표시합니다."
      >
        <ExampleFrame language="tsx" label="인라인 알림 코드" code={inlineCode}>
          <Grid
            container
            columns={{ xs: 1, sm: 2 }}
            rowGap={24}
            columnGap={32}
            alignItems="start"
            className="site-field-grid"
          >
            {messages.map(([severity, title, description]) => (
              <Alert key={severity} severity={severity}>
                <AlertTitle>{title}</AlertTitle>
                <AlertDescription>{description}</AlertDescription>
              </Alert>
            ))}
          </Grid>
        </ExampleFrame>
      </Section>
      <Section
        id="alert-usage"
        numbered={false}
        title="사용 기준"
        description="Alert는 관련 입력이나 작업 영역 가까이에 머무는 인라인 안내입니다."
      >
        <ul className="site-stack">
          <li>해결할 때까지 화면에 남아야 하는 안내와 오류에 사용합니다. 잠시 보여 주고 사라지는 작업 결과는 <a className="foundation-token-link" href="#/components/toast">Toast</a>를 사용합니다.</li>
          <li>계속하기 전에 사용자의 확인이 필요하면 Dialog를 사용합니다.</li>
          <li>목록이나 표 안에서 상태만 짧게 표시할 때는 읽기 전용 Chip을 사용합니다.</li>
          <li>처음부터 표시하는 안내에는 role을 지정하지 않습니다. 작업 후 나타나는 안내에만 status 또는 alert를 지정합니다.</li>
          <li>저장에 실패한 이유를 입력 화면 안에 남기는 예제는 <a className="foundation-token-link" href="#/patterns/save-form">등록과 저장</a>에서 확인합니다.</li>
        </ul>
      </Section>
      <AlertPlaygroundDemos />
      <Section
        title="테두리가 있는 알림"
        description="outline을 사용해 알림의 경계를 표시합니다."
      >
        <ExampleFrame language="tsx" label="테두리가 있는 알림 코드" code={outlineCode}>
          <Grid
            container
            columns={{ xs: 1, sm: 2 }}
            rowGap={24}
            columnGap={32}
            alignItems="start"
            className="site-field-grid"
          >
            {messages.map(([severity, title, description]) => (
              <Alert key={severity} severity={severity} variant="outline">
                <AlertTitle>{title}</AlertTitle>
                <AlertDescription>{description}</AlertDescription>
              </Alert>
            ))}
          </Grid>
        </ExampleFrame>
      </Section>
      <Section
        title="아이콘 설정"
        description="기본 아이콘을 바꾸거나 숨길 수 있습니다."
      >
        <ExampleFrame language="tsx" label="알림 아이콘 설정 코드" code={iconCode}>
          <Alert severity="warning" icon={<InfoIcon />}>
            <AlertTitle>저장 공간 확인</AlertTitle>
            <AlertDescription>남은 저장 공간을 확인해 주세요.</AlertDescription>
          </Alert>
          <Alert icon={null}>
            <AlertDescription>변경사항은 저장 후 적용됩니다.</AlertDescription>
          </Alert>
        </ExampleFrame>
      </Section>
      <Section
        id="alert-live-feedback"
        title="작업 결과 알림"
        description='작업 후 새로 나타나는 완료 안내에는 role="status", 즉시 알려야 하는 오류에는 role="alert"를 지정합니다.'
      >
        <ExampleSource id="doc-components-alert-section-5" code={usage}>
          <div className="site-row">
            <Button variant="outline" onClick={() => setResult("success")}>
              완료 예시 표시
            </Button>
            <Button variant="outline" onClick={() => setResult("danger")}>
              오류 예시 표시
            </Button>
          </div>
          {result === "success" && (
            <Alert severity="success" role="status">
              <AlertTitle>저장 완료</AlertTitle>
              <AlertDescription>모든 변경사항을 저장했습니다.</AlertDescription>
            </Alert>
          )}
          {result === "danger" && (
            <Alert
              severity="danger"
              variant="outline"
              action={
                <Button
                  type="button"
                  size="sm"
                  onClick={() => setResult("success")}
                >
                  다시 시도
                </Button>
              }
            >
              <div role="alert">
                <AlertTitle>저장 실패</AlertTitle>
                <AlertDescription>
                  연결을 확인한 뒤 다시 시도해 주세요.
                </AlertDescription>
              </div>
            </Alert>
          )}
        </ExampleSource>
      </Section>
      <APIReference />
    </>
  );
}

const inlineCode = `import { Alert, AlertDescription, AlertTitle } from "@idenflu/idf-ui-react";

<Alert severity="info">
  <AlertTitle>안내</AlertTitle>
  <AlertDescription>변경사항은 저장 후 적용됩니다.</AlertDescription>
</Alert>
<Alert severity="success">
  <AlertTitle>완료</AlertTitle>
  <AlertDescription>모든 변경사항을 저장했습니다.</AlertDescription>
</Alert>
<Alert severity="warning">
  <AlertTitle>주의</AlertTitle>
  <AlertDescription>저장 공간이 부족합니다. 불필요한 파일을 정리해 주세요.</AlertDescription>
</Alert>
<Alert severity="danger">
  <AlertTitle>오류</AlertTitle>
  <AlertDescription>변경사항을 저장하지 못했습니다. 연결을 확인하고 다시 시도해 주세요.</AlertDescription>
</Alert>`;

const outlineCode = `import { Alert, AlertDescription, AlertTitle } from "@idenflu/idf-ui-react";

<Alert severity="info" variant="outline">
  <AlertTitle>안내</AlertTitle>
  <AlertDescription>변경사항은 저장 후 적용됩니다.</AlertDescription>
</Alert>
<Alert severity="success" variant="outline">
  <AlertTitle>완료</AlertTitle>
  <AlertDescription>모든 변경사항을 저장했습니다.</AlertDescription>
</Alert>
<Alert severity="warning" variant="outline">
  <AlertTitle>주의</AlertTitle>
  <AlertDescription>저장 공간이 부족합니다. 불필요한 파일을 정리해 주세요.</AlertDescription>
</Alert>
<Alert severity="danger" variant="outline">
  <AlertTitle>오류</AlertTitle>
  <AlertDescription>변경사항을 저장하지 못했습니다. 연결을 확인하고 다시 시도해 주세요.</AlertDescription>
</Alert>`;

const iconCode = `import { Alert, AlertDescription, AlertTitle } from "@idenflu/idf-ui-react";
import { InfoIcon } from "@idenflu/idf-ui-react/icons";

<Alert severity="warning" icon={<InfoIcon />}>
  <AlertTitle>저장 공간 확인</AlertTitle>
  <AlertDescription>남은 저장 공간을 확인해 주세요.</AlertDescription>
</Alert>
<Alert icon={null}>
  <AlertDescription>변경사항은 저장 후 적용됩니다.</AlertDescription>
</Alert>`;

export const usage = `import { useState } from 'react';
import { Alert, AlertDescription, AlertTitle, Box, Button } from '@idenflu/idf-ui-react';
import '@idenflu/idf-ui-react/styles.css';

export function AlertExample() {
  const [result, setResult] = useState<'success' | 'danger' | null>(null);
  return <Box display="grid" gap="var(--ids-space-04)">
    <Box display="flex" flexWrap="wrap" gap="var(--ids-space-02)">
      <Button variant="outline" onClick={() => setResult('success')}>완료 예시 표시</Button>
      <Button variant="outline" onClick={() => setResult('danger')}>오류 예시 표시</Button>
    </Box>
    {result === 'success' && <Alert severity="success" role="status">
      <AlertTitle>저장 완료</AlertTitle>
      <AlertDescription>모든 변경사항을 저장했습니다.</AlertDescription>
    </Alert>}
    {result === 'danger' && <Alert
      severity="danger"
      variant="outline"
      action={<Button type="button" size="sm" onClick={() => setResult('success')}>다시 시도</Button>}
    >
      <div role="alert">
        <AlertTitle>저장 실패</AlertTitle>
        <AlertDescription>연결을 확인한 뒤 다시 시도해 주세요.</AlertDescription>
      </div>
    </Alert>}
  </Box>;
}`;
