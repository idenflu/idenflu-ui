/** 내보낼 파일 형식입니다. xlsx는 Excel 파일입니다. */
export type DataGridExportFormat = 'csv' | 'xlsx';

/** 파일에 저장할 열입니다. CSV와 Excel에 같은 규칙을 적용합니다. */
export interface DataGridExportColumn<T> {
  /** 파일 첫 행에 저장할 제목입니다. */
  header: string;
  /** 저장할 원시 값입니다. */
  accessor: (row: T) => string | number | null | undefined;
  /**
   * 파일에만 저장할 값입니다. 코드값을 이름으로 바꿀 때 사용합니다. 생략하면 accessor 값을,
   * null과 undefined를 반환하면 빈 셀을 저장합니다.
   * @defaultValue undefined
   */
  exportAccessor?: (row: T) => string | number | null | undefined;
  /**
   * false이면 파일에서 제외합니다. 동작 버튼만 있는 열에 사용합니다.
   * @defaultValue true
   */
  exportable?: boolean;
}

export const isDataGridColumnExported = (column: {exportable?: boolean}) => column.exportable !== false;
export const dataGridExportValue = <T>(column: DataGridExportColumn<T>, row: T) => column.exportAccessor ? column.exportAccessor(row) : column.accessor(row);

export function dataGridFileName(fileName:string, format:DataGridExportFormat) {
  const clean=fileName.trim().replace(/[\\/:*?"<>|\u0000-\u001f]/g,'_') || `data-grid.${format}`;
  return `${clean.replace(/\.(csv|xlsx)$/i,'')}.${format}`;
}

/** 저장 대화상자와 파일 이름 입력창의 문구입니다. format에는 CSV나 Excel을 전달합니다. */
export interface DataGridFileMessages {
  /** 저장 대화상자의 파일 형식 이름입니다. */
  fileType: (format: string) => string;
  /** 저장 대화상자를 지원하지 않는 브라우저에서 파일 이름을 묻는 문구입니다. */
  fileNamePrompt: (format: string) => string;
}

const defaultFileMessages: DataGridFileMessages = {
  fileType: format => `${format} 파일`,
  fileNamePrompt: format => `${format} 파일명을 입력해주세요.\n저장 위치는 브라우저의 다운로드 설정을 따릅니다.`,
};

type SaveWindow = Window & {
  showSaveFilePicker?: (options:{id:string;suggestedName:string;types:{description:string;accept:Record<string,string[]>}[]})=>Promise<FileSystemFileHandle>;
};

/** Ask for the destination before building the file to preserve user activation. */
export async function saveDataGridFile({format,fileName,createBlob,messages}:{format:DataGridExportFormat;fileName:string;createBlob:()=>Blob;messages?:Partial<DataGridFileMessages>}) {
  const text={...defaultFileMessages,...messages};
  const label=format==='csv'?'CSV':'Excel';
  if(typeof document==='undefined'||typeof Blob==='undefined')throw new Error(`${label} 파일 다운로드는 브라우저에서만 사용할 수 있습니다. 서버에서는 ${format==='csv'?'createDataGridCsv':'createDataGridXlsx'}를 사용해주세요.`);
  const suggestedName=dataGridFileName(fileName,format);
  const view=document.defaultView as SaveWindow|null;
  const mime=format==='csv'?'text/csv':'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';
  if(typeof view?.showSaveFilePicker==='function') {
    let handle:FileSystemFileHandle;
    try {
      handle=await view.showSaveFilePicker({id:`idenflu-data-grid-${format}`,suggestedName,types:[{description:text.fileType(label),accept:{[mime]:[`.${format}`]}}]});
    } catch(error) {
      if(error&&typeof error==='object'&&'name'in error&&error.name==='AbortError')return;
      throw error;
    }
    const blob=createBlob();
    const writable=await handle.createWritable();
    try {await writable.write(blob);await writable.close();}
    catch(error) {await writable.abort().catch(()=>{});throw error;}
    return;
  }
  const name=view?.prompt(text.fileNamePrompt(label),suggestedName);
  if(name==null)return;
  if(typeof URL==='undefined'||typeof URL.createObjectURL!=='function')throw new Error(`이 브라우저에서는 ${label} 파일을 다운로드할 수 없습니다.`);
  const url=URL.createObjectURL(createBlob());
  const anchor=document.createElement('a');
  anchor.href=url;
  anchor.download=dataGridFileName(name.trim()||suggestedName,format);
  anchor.hidden=true;
  try {(document.body||document.documentElement).appendChild(anchor);anchor.click();}
  finally {anchor.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);}
}
