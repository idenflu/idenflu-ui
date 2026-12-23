import { saveDataGridFile, type DataGridFileMessages } from './data-grid-file';
import { createDataGridXlsx, type DataGridXlsxOptions } from './data-grid-xlsx';

export interface DownloadDataGridXlsxOptions<T> extends DataGridXlsxOptions<T> {
  /**
   * 저장할 때 제안할 파일 이름입니다. .xlsx 확장자가 없으면 붙입니다.
   * @defaultValue 'data-grid.xlsx'
   */
  fileName?:string;
  /**
   * 저장 대화상자의 문구입니다.
   * @defaultValue 한국어 문구
   */
  messages?:Partial<DataGridFileMessages>;
}

/**
 * 저장 위치를 묻고 Excel 파일을 저장합니다. 저장 대화상자를 지원하지 않는 브라우저에서는
 * 다운로드합니다. 버튼 클릭처럼 사용자가 조작할 때 호출합니다.
 */
export async function downloadDataGridXlsx<T>({fileName='data-grid.xlsx',messages,...options}:DownloadDataGridXlsxOptions<T>) {
  return saveDataGridFile({format:'xlsx',fileName,messages,createBlob:()=>new Blob([new Uint8Array(createDataGridXlsx(options)).buffer],{type:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'})});
}
