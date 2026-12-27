import * as React from "react";
import { Heading } from "@idenflu/idf-ui-react";
import { number as grouped } from "../shared/format";
import { supplier, taxModes, type Customer, type QuoteValues } from "./data";
import { koreanAmount, lineOf, money, titleOf, totalsOf } from "./rules";

/** 품목 합계에서 할인과 세금을 거쳐 합계가 되는 과정입니다. brief이면 없는 할인을 빼고 적습니다. */
export function Totals({ values, brief = false }: { values: Pick<QuoteValues, "items" | "discount" | "tax">; brief?: boolean }) {
  const totals = totalsOf(values);
  const rows = [
    { label: "품목 금액", value: totals.gross },
    { label: "품목 할인", value: -totals.lineDiscount, optional: true },
    { label: "추가 할인", value: -totals.extraDiscount, optional: true },
    { label: "공급가액", value: totals.supply },
    { label: values.tax === "exempt" ? "세액 (면세)" : "세액 (10%)", value: totals.vat },
  ].filter((row) => !brief || !row.optional || row.value !== 0n);
  return (
    <dl className="quo-totals">
      {rows.map(({ label, value }) => <div key={label}><dt>{label}</dt><dd>{money(value)}</dd></div>)}
      <div className="quo-total"><dt>합계</dt><dd>{money(totals.total)}</dd></div>
    </dl>
  );
}

/** 거래처에 보낼 견적서입니다. 종이처럼 보이고 그대로 인쇄되도록 다크 테마에서도 라이트 색을 씁니다. */
function QuotePaper({ number, quote, recipient }: { number?: string; quote: QuoteValues; recipient: Customer }) {
  const discounted = quote.items.some((item) => lineOf(item).discount > 0n);
  const { total } = totalsOf(quote);
  return (
    <article className="quo-paper" data-theme="light" aria-labelledby="quo-paper-title">
      <header className="quo-paper-head">
        <h2 id="quo-paper-title">견적서</h2>
        <p>{number ?? <strong>발행 전 확인용</strong>}</p>
      </header>
      <div className="quo-parties">
        <dl>
          <div><dt>받는 곳</dt><dd><strong>{recipient.name}</strong> 귀하</dd></div>
          <div><dt>담당자</dt><dd>{quote.contact}</dd></div>
          <div><dt>견적 이름</dt><dd>{titleOf(quote)}</dd></div>
          <div><dt>견적일</dt><dd>{quote.quotedOn}</dd></div>
          <div><dt>유효기한</dt><dd>{quote.validUntil}까지</dd></div>
        </dl>
        <dl>
          <div><dt>공급자</dt><dd><strong>{supplier.name}</strong></dd></div>
          <div><dt>대표자</dt><dd>{supplier.owner}</dd></div>
          <div><dt>등록번호</dt><dd>{supplier.businessNumber}</dd></div>
          <div><dt>주소</dt><dd>{supplier.address}</dd></div>
          <div><dt>전화</dt><dd>{supplier.phone}</dd></div>
        </dl>
      </div>
      <p className="quo-amount">
        <span>금 {koreanAmount(total)}원정</span>
        <strong>{money(total)} <small>({quote.tax === "exempt" ? "면세" : "부가세 포함"})</small></strong>
      </p>
      <table className="quo-table">
        <caption className="app-hidden">견적 품목</caption>
        <thead>
          <tr>
            <th scope="col">품목</th>
            <th scope="col" className="quo-wide">수량</th>
            <th scope="col" className="quo-wide">단가</th>
            {discounted && <th scope="col" className="quo-wide">할인</th>}
            <th scope="col">금액</th>
          </tr>
        </thead>
        <tbody>
          {quote.items.map((item) => {
            const { discount, amount } = lineOf(item);
            const quantity = `${grouped(Number(item.quantity))}${item.unit && ` ${item.unit}`}`, price = money(BigInt(item.price ?? 0));
            return (
              <tr key={item.key}>
                <th scope="row">
                  {item.name}
                  <span className="app-sub quo-narrow">{quantity} × {price}{discount > 0n && ` · ${item.discountRate}% 할인`}</span>
                </th>
                <td className="quo-wide">{quantity}</td>
                <td className="quo-wide">{price}</td>
                {discounted && <td className="quo-wide">{discount > 0n ? `${item.discountRate}%` : "없음"}</td>}
                <td>{money(amount)}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
      <div className="quo-paper-end">
        <div>
          {quote.note.trim() && <><h3>안내</h3><p className="quo-note">{quote.note.trim()}</p></>}
          <p className="app-sub">단가는 {taxModes[quote.tax]} 기준이며, 할인액과 세액의 원 미만은 버립니다.</p>
        </div>
        <Totals values={quote} brief />
      </div>
    </article>
  );
}

/** 견적서와 그 견적서로 할 일을 보여 줍니다. 발행하기 전에 확인할 때와 발행한 뒤에 함께 씁니다. */
export function SheetScreen({ title, description, alert, children, ...paper }: {
  title: string;
  description: string;
  alert?: React.ReactNode;
  children: React.ReactNode;
} & React.ComponentProps<typeof QuotePaper>) {
  const heading = React.useRef<HTMLHeadingElement>(null);
  React.useEffect(() => heading.current?.focus(), []);
  // 브라우저는 문서 제목을 PDF 파일 이름으로 제안합니다. 단축키로 인쇄해도 같습니다.
  const fileName = ["견적서", paper.number, paper.recipient.name].filter(Boolean).join("_");
  React.useEffect(() => {
    let title: string | null = null;
    const start = () => {
      title ??= document.title;
      document.title = fileName;
    };
    const end = () => {
      if (title !== null) document.title = title;
      title = null;
    };
    window.addEventListener("beforeprint", start);
    window.addEventListener("afterprint", end);
    return () => {
      end();
      window.removeEventListener("beforeprint", start);
      window.removeEventListener("afterprint", end);
    };
  }, [fileName]);
  return (
    <>
      <div className="app-page-head quo-screen">
        <div>
          <Heading as="h1" size="lg" ref={heading} tabIndex={-1}>{title}</Heading>
          <p className="app-note">{description}</p>
        </div>
        <div className="app-row">{children}</div>
      </div>
      {alert && <div className="quo-screen">{alert}</div>}
      <QuotePaper {...paper} />
    </>
  );
}
