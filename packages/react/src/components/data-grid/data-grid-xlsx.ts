import { columnName, spreadsheetNamespace, spreadsheetText, workbookFile, xmlDeclaration } from '../../shared/xlsx';
import { dataGridExportValue, isDataGridColumnExported, type DataGridExportColumn } from './data-grid-file';

/** Excel에 저장할 열입니다. DataGridColumn을 그대로 전달할 수 있습니다. */
export interface DataGridXlsxColumn<T> extends DataGridExportColumn<T> {}

export interface DataGridXlsxOptions<T> {
  /** 저장할 행입니다. 받은 순서 그대로 저장하므로 검색과 정렬은 먼저 적용합니다. */
  rows: readonly T[];
  /** 저장할 열입니다. 배열 순서대로 저장합니다. */
  columns: readonly DataGridXlsxColumn<T>[];
  /**
   * 시트 이름입니다. 1~31자이며 Excel에서 금지하는 문자를 사용하면 오류가 발생합니다.
   * @defaultValue '데이터'
   */
  sheetName?: string;
}

const maxRows = 1_048_576;
const maxColumns = 16_384;

function hasUnpairedSurrogate(value: string) {
  for (let index = 0; index < value.length; index++) {
    const code = value.charCodeAt(index);
    if (code >= 0xd800 && code <= 0xdbff) {
      const next = value.charCodeAt(++index);
      if (!(next >= 0xdc00 && next <= 0xdfff)) return true;
    } else if (code >= 0xdc00 && code <= 0xdfff) return true;
  }
  return false;
}

function cellXml(reference: string, value: string | number | null | undefined, header = false) {
  const style = header ? ' s="1"' : '';
  if (value == null) return `<c r="${reference}"${style}/>`;
  if (typeof value === 'number' && Number.isFinite(value)) return `<c r="${reference}"${style} t="n"><v>${value}</v></c>`;
  // Explicit inline strings never become formulas, hyperlinks, or executable content.
  return `<c r="${reference}"${style} t="inlineStr"><is><t xml:space="preserve">${spreadsheetText(String(value))}</t></is></c>`;
}

/**
 * Excel 파일의 바이트를 만듭니다. 서버에서도 사용할 수 있습니다. 유한한 number는 숫자 셀로, 나머지는
 * 텍스트 셀로 저장하므로 수식으로 시작하는 문자열도 실행하지 않습니다.
 */
export function createDataGridXlsx<T>({rows, columns: allColumns, sheetName = '데이터'}: DataGridXlsxOptions<T>): Uint8Array {
  const columns = allColumns.filter(isDataGridColumnExported);
  if (!sheetName.trim() || sheetName.length > 31 || /[\\/*?:\[\]\u0000-\u001f\ufffe\uffff]/.test(sheetName) || /^'|'$/.test(sheetName) || hasUnpairedSurrogate(sheetName)) {
    throw new RangeError('Excel 시트명은 1~31자이며 \\ / * ? : [ ] 또는 제어 문자를 포함하거나 작은따옴표로 시작·끝날 수 없습니다.');
  }
  if (columns.length > maxColumns) throw new RangeError('Excel은 최대 16,384개의 열을 지원합니다.');
  if (rows.length + 1 > maxRows) throw new RangeError('Excel은 헤더를 포함해 최대 1,048,576개의 행을 지원합니다.');
  const names = columns.map((_, index) => columnName(index));
  const rowXml = [`<row r="1">${columns.map((column, index) => cellXml(`${names[index]}1`, column.header, true)).join('')}</row>`];
  for (let index = 0; index < rows.length; index++) {
    const rowNumber = index + 2;
    rowXml.push(`<row r="${rowNumber}">${columns.map((column, columnIndex) => cellXml(`${names[columnIndex]}${rowNumber}`, dataGridExportValue(column, rows[index]))).join('')}</row>`);
  }
  const dimension = columns.length ? `A1:${names[names.length - 1]}${rows.length + 1}` : 'A1';
  const worksheet = `${xmlDeclaration}<worksheet xmlns="${spreadsheetNamespace}"><dimension ref="${dimension}"/><sheetViews><sheetView workbookViewId="0"><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/><selection pane="bottomLeft" activeCell="A2" sqref="A2"/></sheetView></sheetViews><sheetFormatPr defaultRowHeight="15"/>${columns.length ? `<cols><col min="1" max="${columns.length}" width="18" customWidth="1"/></cols>` : ''}<sheetData>${rowXml.join('')}</sheetData></worksheet>`;
  const styles = `${xmlDeclaration}<styleSheet xmlns="${spreadsheetNamespace}"><fonts count="2"><font><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="11"/><name val="Calibri"/></font></fonts><fills count="2"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill></fills><borders count="1"><border><left/><right/><top/><bottom/><diagonal/></border></borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="2"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/><xf numFmtId="0" fontId="1" fillId="0" borderId="0" xfId="0" applyFont="1"/></cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>`;
  return workbookFile({sheetName, styles, worksheet});
}
