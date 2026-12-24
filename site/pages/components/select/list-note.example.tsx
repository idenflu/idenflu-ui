import { useState } from "react";
import { Grid, SearchSelect, Select, type SelectOption } from "@idenflu/idf-ui-react";

const partners: readonly SelectOption[] = Array.from({ length: 48 }, (_, index) => ({
  value: `P-${101 + index}`,
  label: `${["한빛", "새봄", "푸른", "누리"][index % 4]}상사 ${index + 1}호점`,
}));

// 서버가 앞쪽 20건만 보내는 조회입니다. 실제 앱에서는 응답을 받을 때까지 searchStatus를 loading으로 둡니다.
const findPartners = (query: string) => {
  const found = partners.filter((partner) => partner.label.includes(query.trim()));
  return { options: found.slice(0, 20), more: found.length > 20 };
};

export function ListNoteExample() {
  const [result, setResult] = useState(() => findPartners(""));
  return (
    <Grid container columns={{ xs: 1, sm: 2 }} gap="space-04" alignItems="start">
      <SearchSelect
        label="거래처"
        placeholder="회사명 검색"
        searchMode="server"
        options={result.options}
        onQueryChange={(query) => setResult(findPartners(query))}
        listNote={result.more && "앞쪽 20건만 표시합니다. 더 입력해 좁혀 보세요."}
      />
      <Select
        label="결재선"
        options={[
          { value: "team", label: "팀장 전결" },
          { value: "division", label: "본부장 결재" },
        ]}
        listNote="결재선은 관리자 설정에서 추가합니다."
      />
    </Grid>
  );
}
