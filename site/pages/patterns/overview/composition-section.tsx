import * as React from "react";
import { Button, Card, Grid } from "@idenflu/idf-ui-react";
import { CheckIcon, MaximizeIcon } from "@idenflu/idf-ui-react/icons";
import { Section } from "../../../components/Section";
import { CompositionDiagram } from "./composition-diagram";
import { CompositionViewer, type CompositionView } from "./composition-viewer";
import { compositionKeys, compositions, type Composition, type CompositionKey } from "./compositions";

type Open = (id: string, view: CompositionView) => void;

function CompositionCard({ item, onOpen }: { item: Composition; onOpen: Open }) {
  return (
    <Card className="composition-card" data-composition={item.id}>
      <CompositionDiagram composition={item} />
      <div className="composition-card-body">
        {/* The heading group is what the search index reads; button names stay out of it. */}
        <div>
          <h3 id={item.id} data-document-section className="composition-card-title">{item.title}</h3>
          <p className="composition-card-layout">{item.layout}</p>
        </div>
        <p className="composition-card-action"><CheckIcon /><span>{item.action}</span></p>
        <div className="composition-card-tools">
          <Button size="sm" aria-haspopup="dialog" aria-label={`${item.title} 전체 화면으로 열기`} data-view="screen"
            onClick={() => onOpen(item.id, "screen")}>
            <MaximizeIcon />전체 화면으로 열기
          </Button>
          <Button size="sm" variant="outline" color="secondary" aria-haspopup="dialog" aria-label={`${item.title} 코드 보기`} data-view="code"
            onClick={() => onOpen(item.id, "code")}>
            코드 보기
          </Button>
        </div>
      </div>
    </Card>
  );
}

export function CompositionSection() {
  const [shown, setShown] = React.useState<{ name: CompositionKey; view: CompositionView } | null>(null);
  const gallery = React.useRef<HTMLDivElement>(null);
  // Closing returns to the card of the composition last shown, by the button of the kind that opened it.
  const returnTo = React.useRef<{ name: CompositionKey; view: CompositionView } | null>(null);

  const open: Open = (id, view) => {
    const name = compositionKeys.find((key) => compositions[key].id === id);
    if (!name) return;
    returnTo.current = { name, view };
    setShown({ name, view });
  };
  React.useLayoutEffect(() => {
    if (shown || !returnTo.current) return;
    const { name, view } = returnTo.current;
    returnTo.current = null;
    const card = gallery.current?.querySelector<HTMLElement>(`[data-composition="${compositions[name].id}"]`);
    card?.querySelector<HTMLButtonElement>(`button[data-view="${view}"]`)?.focus({ preventScroll: true });
    card?.scrollIntoView({ block: "nearest" });
  }, [shown]);

  return (
    <>
      <Section
        id="patterns-overview-compositions"
        title="배치 비교"
        description="검색 조건, 목록, 상세와 입력 영역을 어디에 둘지 구성도로 비교하세요. 전체 화면으로 열면 표시된 동작을 직접 확인하고, 사용한 컴포넌트와 React 코드를 가져갈 수 있습니다."
      >
        {/* Written out so that the search index reads each title and address from the source. */}
        <Grid container columns={{ xs: 1, sm: 2, xl: 3 }} gap="space-05" ref={gallery}>
          <CompositionCard item={compositions.query} onOpen={open} />
          <CompositionCard item={compositions.masterDetail} onOpen={open} />
          <CompositionCard item={compositions.topBottom} onOpen={open} />
          <CompositionCard item={compositions.treeList} onOpen={open} />
          <CompositionCard item={compositions.searchTabs} onOpen={open} />
          <CompositionCard item={compositions.listDrawer} onOpen={open} />
          <CompositionCard item={compositions.basicForm} onOpen={open} />
          <CompositionCard item={compositions.orderForm} onOpen={open} />
          <CompositionCard item={compositions.cardList} onOpen={open} />
          <CompositionCard item={compositions.dashboard} onOpen={open} />
        </Grid>
      </Section>
      {shown && (
        <CompositionViewer
          name={shown.name}
          view={shown.view}
          onNameChange={(name) => {
            if (returnTo.current) returnTo.current.name = name;
            setShown({ ...shown, name });
          }}
          onViewChange={(view) => setShown({ ...shown, view })}
          onClose={() => setShown(null)}
        />
      )}
    </>
  );
}
