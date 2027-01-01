import { useState } from "react";
import { Box, Button, Checkbox } from "@idenflu/idf-ui-react";
import { SaveIcon } from "@idenflu/idf-ui-react/icons";
import { ExampleFrame } from "../../../components/ExampleFrame";

/** Matches saveButtonCode below so the copied module behaves like this demo. */
export const ButtonLoadingDemos = () => {
  const [loading, setLoading] = useState(false);
  const [saved, setSaved] = useState(0);
  const [failing, setFailing] = useState(false);
  const [failed, setFailed] = useState(false);

  const save = () => {
    setLoading(true);
    setFailed(false);
    window.setTimeout(() => {
      if (failing) setFailed(true);
      else setSaved((count) => count + 1);
      setLoading(false);
    }, 1000);
  };

  return (
    <Box display="grid" gap={16} minWidth={0}>
      <h3 className="site-example-title">처리 중 중복 실행 막기</h3>
      <p className="site-caption">
        처리 중에도 아이콘과 문구의 간격을 포함한 너비를 유지해 옆의 내용이
        움직이지 않습니다. 키보드로 실행하고 다른 곳으로 이동하지 않으면 성공·실패 뒤에도 버튼에
        포커스가 남습니다.
      </p>
      <ExampleFrame layout="center" language="tsx" label="저장 버튼 예제 코드" code={saveButtonCode}>
        <Box display="grid" gap={12} minWidth={0}>
          <Box display="flex" flexWrap="wrap" alignItems="center" gap={12}>
            <Button loading={loading} onClick={save}>
              <SaveIcon />
              저장하기
            </Button>
            <p role="status" aria-label="저장 상태">
              {loading
                ? "저장하는 중입니다."
                : failed
                ? "저장하지 못했습니다. 다시 시도해주세요."
                : saved
                ? `${saved}번 저장했습니다.`
                : ""}
            </p>
          </Box>
          <Checkbox
            label="실패 응답 재현"
            checked={failing}
            onChange={(event) => setFailing(event.target.checked)}
          />
        </Box>
      </ExampleFrame>
    </Box>
  );
};

const saveButtonCode = `import { useState } from 'react';
import { Box, Button, Checkbox } from '@idenflu/idf-ui-react';
import { SaveIcon } from '@idenflu/idf-ui-react/icons';
import '@idenflu/idf-ui-react/styles.css';

export function SaveButtonExample() {
  const [loading, setLoading] = useState(false);
  const [saved, setSaved] = useState(0);
  const [failing, setFailing] = useState(false);
  const [failed, setFailed] = useState(false);

  // loading 동안 Button이 비활성화되므로 저장 중에 다시 눌러도 실행되지 않습니다.
  // 처리 중 다른 곳으로 이동하지 않았다면 완료 후 버튼에 포커스가 돌아옵니다.
  const save = () => {
    setLoading(true);
    setFailed(false);
    window.setTimeout(() => {
      if (failing) setFailed(true);
      else setSaved((count) => count + 1);
      setLoading(false);
    }, 1000);
  };

  return (
    <Box display="grid" gap={12}>
      <Box display="flex" flexWrap="wrap" alignItems="center" gap={12}>
        <Button loading={loading} onClick={save}>
          <SaveIcon />
          저장하기
        </Button>
        <p role="status" aria-label="저장 상태">
          {loading ? '저장하는 중입니다.' : failed ? '저장하지 못했습니다. 다시 시도해주세요.' : saved ? \`\${saved}번 저장했습니다.\` : ''}
        </p>
      </Box>
      <Checkbox label="실패 응답 재현" checked={failing} onChange={(event) => setFailing(event.target.checked)} />
    </Box>
  );
}`;
