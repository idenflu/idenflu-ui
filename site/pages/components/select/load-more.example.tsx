import { useEffect, useRef, useState } from "react";
import { Checkbox, Grid, MultiSelect, SearchSelect, type SelectOption } from "@idenflu/idf-ui-react";

const partners: readonly SelectOption[] = Array.from({ length: 128 }, (_, index) => ({
  value: `P-${1001 + index}`,
  label: `${["한빛", "새봄", "푸른", "누리"][index % 4]}상사 ${index + 1}호점`,
  description: `P-${1001 + index}`,
  disabled: index % 40 === 25,
}));

type Page = { items: SelectOption[]; next: number | null };

// 20건씩 응답하는 모의 서버입니다. 실제 앱에서는 fetch(url, { signal })로 바꾸세요.
const fetchPartners = (query: string, page: number, fail: boolean) =>
  new Promise<Page>((resolve, reject) => {
    window.setTimeout(() => {
      if (fail) return reject(new Error("다음 결과를 받지 못했습니다."));
      const found = partners.filter((partner) => partner.label.includes(query.trim()));
      const end = (page + 1) * 20;
      resolve({ items: found.slice(page * 20, end), next: end < found.length ? page + 1 : null });
    }, 500);
  });

function usePartnerSearch(takeFailure: () => boolean) {
  const [options, setOptions] = useState<SelectOption[]>([]);
  const [next, setNext] = useState<number | null>(null);
  const [searchStatus, setSearchStatus] = useState<"success" | "loading" | "error">("loading");
  const [loadMoreStatus, setLoadMoreStatus] = useState<"idle" | "loading" | "error">("idle");
  const latest = useRef<AbortController | null>(null);

  const load = (query: string, page: number) => {
    // 검색어가 바뀌면 이전 검색어의 첫 페이지와 다음 페이지 요청을 모두 버립니다.
    latest.current?.abort();
    const request = new AbortController();
    latest.current = request;
    const first = page === 0;
    if (first) setSearchStatus("loading");
    setLoadMoreStatus(first ? "idle" : "loading");
    fetchPartners(query, page, !first && takeFailure()).then(
      (result) => {
        if (request.signal.aborted) return;
        setOptions((current) => (first ? result.items : [...current, ...result.items]));
        setNext(result.next);
        setSearchStatus("success");
        setLoadMoreStatus("idle");
      },
      () => {
        if (request.signal.aborted) return;
        if (first) setSearchStatus("error");
        else setLoadMoreStatus("error");
      }
    );
  };
  const search = (query: string) => load(query, 0);
  useEffect(() => {
    load("", 0);
    return () => latest.current?.abort();
  }, []);

  return {
    options,
    searchStatus,
    onQueryChange: search,
    onRetry: search,
    hasMore: next !== null,
    loadMoreStatus,
    onLoadMore: (query: string) => {
      if (next !== null) load(query, next);
    },
  };
}

export function LoadMoreExample() {
  const [failNext, setFailNext] = useState(false);
  const takeFailure = () => {
    if (failNext) setFailNext(false);
    return failNext;
  };
  const partner = usePartnerSearch(takeFailure);
  const references = usePartnerSearch(takeFailure);
  return (
    <Grid container columns={{ xs: 1, sm: 2 }} gap="space-04" alignItems="start">
      <SearchSelect label="거래처" placeholder="회사명 검색" searchMode="server" {...partner} />
      <MultiSelect label="참조 거래처" searchable showSelectAll searchMode="server" {...references} />
      <Checkbox
        label="다음 페이지 실패"
        description="켜면 다음 페이지 요청 하나가 실패하고 다시 꺼집니다."
        checked={failNext}
        onChange={(event) => setFailNext(event.target.checked)}
      />
    </Grid>
  );
}
