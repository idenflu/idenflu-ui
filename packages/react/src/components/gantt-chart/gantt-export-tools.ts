import { columnName, crc32, maxTextLength, spreadsheetNamespace, spreadsheetText, workbookFile, xmlDeclaration } from "../../shared/xlsx";
import { dayDate, parseDay } from "./gantt-dates";
import { halfHeights, linkShape } from "./gantt-links";
import { axisParts, dayWidths, freeParts, isSummary, taskBar, taskNumbers, tickUnit } from "./gantt-model";

/**
 * What the files share with the chart and the DataGrid. GanttExport hands these over, and the modules it loads later
 * import only their types. An import there would move them into a file that every app loads first, even one with
 * only a Button.
 */
export const exportTools = {
  axisParts, columnName, crc32, dayDate, dayWidths, freeParts, halfHeights, isSummary, linkShape, maxTextLength, parseDay,
  spreadsheetNamespace, spreadsheetText, taskBar, taskNumbers, tickUnit, workbookFile, xmlDeclaration,
};
export type GanttExportTools = typeof exportTools;
