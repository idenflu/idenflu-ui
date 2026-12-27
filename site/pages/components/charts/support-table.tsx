import {
  Link, Table, TableBody, TableCell, TableContainer, TableHeader, TableHeaderCell, TableRow,
} from "@idenflu/idf-ui-react";
import { documentHref } from "../../../document-routes";
import { chartExamples, chartNames, features, type Support } from "./support";

const stateNames = { yes: "지원", partial: "일부 지원", no: "미지원" } as const;
const sectionHref = (id: string) => documentHref("components/charts", `${id}-title`);
/** Callbacks, controlled values and their empty starts have no default worth comparing. */
const shownDefaults = ({ defaults }: Support) => Object.entries(defaults).filter(([name, value]) => value !== "undefined" && !name.startsWith("default"));

export function ChartSupportTable() {
  return (
    <TableContainer label="차트 유형별 지원 기능">
      <Table size="sm" className="chart-support">
        <caption className="sr-only">차트 여섯 가지의 지원 여부, 속성의 기본값과 제약</caption>
        <TableHeader>
          <TableRow>
            <TableHeaderCell scope="col">기능</TableHeaderCell>
            {chartNames.map((name) => (
              <TableHeaderCell key={name} scope="col"><Link href={sectionHref(chartExamples[name])}>{name}</Link></TableHeaderCell>
            ))}
          </TableRow>
        </TableHeader>
        <TableBody>
          {features.map(({ name, example, charts }) => (
            <TableRow key={name}>
              <TableHeaderCell scope="row"><Link href={sectionHref(example)}>{name}</Link></TableHeaderCell>
              {chartNames.map((chart) => {
                const support = charts[chart];
                return (
                  <TableCell key={chart} data-support={support.state}>
                    <strong>{stateNames[support.state]}</strong>
                    {shownDefaults(support).map(([property, value]) => <code key={property}>{property}: {value}</code>)}
                    {support.note && <span>{support.note}</span>}
                  </TableCell>
                );
              })}
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </TableContainer>
  );
}
