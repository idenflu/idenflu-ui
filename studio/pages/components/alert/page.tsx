import { ExampleSource } from "../../../components/ExampleSource";
import * as React from "react";
import { Grid, Alert, AlertDescription, AlertTitle, Button, Icon } from "@idenflu/idf-ui-react";
import { Section } from "../../../components/Section";
import { APIReference } from "./api-reference";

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
        <Grid
          columns={{ base: 1, sm: 2 }}
          rowGap={6}
          columnGap={8}
          alignItems="start"
          className="react-studio-field-grid"
        >
          {messages.map(([severity, title, description]) => (
            <Alert key={severity} severity={severity}>
              <AlertTitle>{title}</AlertTitle>
              <AlertDescription>{description}</AlertDescription>
            </Alert>
          ))}
        </Grid>
      </Section>
      <Section
        title="테두리가 있는 알림"
        description="outline을 사용해 알림의 경계를 표시합니다."
      >
        <Grid
          columns={{ base: 1, sm: 2 }}
          rowGap={6}
          columnGap={8}
          alignItems="start"
          className="react-studio-field-grid"
        >
          {messages.map(([severity, title, description]) => (
            <Alert key={severity} severity={severity} variant="outline">
              <AlertTitle>{title}</AlertTitle>
              <AlertDescription>{description}</AlertDescription>
            </Alert>
          ))}
        </Grid>
      </Section>
      <Section
        title="아이콘 설정"
        description="기본 아이콘을 바꾸거나 숨길 수 있습니다."
      >
        <Alert severity="warning" icon={<Icon name="info" />}>
          <AlertTitle>저장 공간 확인</AlertTitle>
          <AlertDescription>남은 저장 공간을 확인해 주세요.</AlertDescription>
        </Alert>
        <Alert icon={null}>
          <AlertDescription>변경사항은 저장 후 적용됩니다.</AlertDescription>
        </Alert>
      </Section>
      <Section
        id="alert-live-feedback"
        title="작업 결과 알림"
        description='작업 후 새로 나타나는 완료 안내에는 role="status", 즉시 알려야 하는 오류에는 role="alert"를 지정합니다.'
      >
        <div className="react-studio-row">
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
        <ExampleSource id="doc-components-alert-section-5" code={usage} />
      </Section>
      <APIReference />
    </>
  );
}

export const usage = `import { useState } from 'react';
import { Alert, AlertDescription, AlertTitle, Button, Icon } from '@idenflu/idf-ui-react';
import '@idenflu/idf-ui-react/styles.css';

export function AlertExample() {
  const [result, setResult] = useState<'success' | 'danger' | null>(null);
  return <div style={{ display: 'grid', gap: 16 }}>
    <Alert><AlertTitle>안내</AlertTitle><AlertDescription>변경사항은 저장 후 적용됩니다.</AlertDescription></Alert>
    <Alert severity="warning" variant="outline" icon={<Icon name="info" />}>
      <AlertDescription>저장 공간을 확인해 주세요.</AlertDescription>
    </Alert>
    <Alert icon={null}>변경사항은 저장 후 적용됩니다.</Alert>
    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
      <Button variant="outline" onClick={() => setResult('success')}>완료 예시 표시</Button>
      <Button variant="outline" onClick={() => setResult('danger')}>오류 예시 표시</Button>
    </div>
    {result === 'success' && <Alert severity="success" role="status">
      <AlertTitle>저장 완료</AlertTitle>
      <AlertDescription>모든 변경사항을 저장했습니다.</AlertDescription>
    </Alert>}
    {result === 'danger' && <Alert severity="danger" variant="outline"
      action={<Button type="button" size="sm" onClick={() => setResult('success')}>다시 시도</Button>}>
      <div role="alert">
        <AlertTitle>저장 실패</AlertTitle>
        <AlertDescription>연결을 확인한 뒤 다시 시도해 주세요.</AlertDescription>
      </div>
    </Alert>}
  </div>;
}`;
