import type { RichTextHeadingLevel, RichTextMark } from "../rich-text-editor/model";
import type { TableAction } from "../rich-text-editor/edits";

export interface RichTextEditorMessages {
  toolbar: string;
  /** 키보드 사용자에게 읽어 주는 도구 모음 이동 방법입니다. */
  toolbarHint: string;
  blockStyle: (current: string) => string;
  paragraph: string;
  headings: Record<RichTextHeadingLevel, string>;
  quote: string;
  marks: Record<RichTextMark, string>;
  bulletList: string;
  orderedList: string;
  indent: string;
  outdent: string;
  undo: string;
  redo: string;
  link: string;
  linkText: string;
  linkAddress: string;
  linkInvalid: string;
  linkOpen: string;
  linkRemove: string;
  apply: string;
  insert: string;
  imageAdd: string;
  imageEdit: string;
  imageAlt: string;
  imageAltHelp: string;
  imageRemove: string;
  tableInsert: string;
  tableEdit: string;
  tableRows: string;
  tableColumns: string;
  tableHeaderRow: string;
  tableActions: Record<TableAction, string>;
  uploading: (count: number) => string;
  uploadCancel: string;
  uploadFailed: (name: string) => string;
  uploadRetry: string;
  imageType: (name: string) => string;
  imageTooLarge: (name: string, limit: string) => string;
  imagesDropped: string;
  dismiss: string;
  required: string;
  uploadPending: string;
}

export const koMessages: RichTextEditorMessages = {
  toolbar: "서식 도구 모음",
  toolbarHint: "Alt+F10을 누르면 서식 도구 모음으로 이동합니다.",
  blockStyle: (current) => `문단 종류: ${current}`,
  paragraph: "본문",
  headings: { 2: "큰 제목", 3: "중간 제목", 4: "작은 제목" },
  quote: "인용문",
  marks: { bold: "굵게", italic: "기울임", underline: "밑줄", strike: "취소선" },
  bulletList: "글머리 기호 목록",
  orderedList: "번호 목록",
  indent: "들여쓰기",
  outdent: "내어쓰기",
  undo: "실행 취소",
  redo: "다시 실행",
  link: "링크",
  linkText: "표시할 글자",
  linkAddress: "주소",
  linkInvalid: "https://로 시작하는 주소나 이메일 주소를 입력하세요.",
  linkOpen: "새 탭에서 열기",
  linkRemove: "링크 해제",
  apply: "적용",
  insert: "삽입",
  imageAdd: "이미지 첨부",
  imageEdit: "이미지 편집",
  imageAlt: "대체 텍스트",
  imageAltHelp: "이미지를 볼 수 없는 사람에게 읽어 줄 설명입니다.",
  imageRemove: "이미지 삭제",
  tableInsert: "표 삽입",
  tableEdit: "표 편집",
  tableRows: "행",
  tableColumns: "열",
  tableHeaderRow: "첫 행을 제목으로 사용",
  tableActions: {
    "row-above": "위에 행 추가",
    "row-below": "아래에 행 추가",
    "column-before": "앞에 열 추가",
    "column-after": "뒤에 열 추가",
    "header-row": "제목 행 켜기·끄기",
    "delete-row": "행 삭제",
    "delete-column": "열 삭제",
    "delete-table": "표 삭제",
  },
  uploading: (count) => `이미지 ${count}개를 올리는 중입니다.`,
  uploadCancel: "올리기 취소",
  uploadFailed: (name) => `이미지를 올리지 못했습니다: ${name}`,
  uploadRetry: "다시 시도",
  imageType: (name) => `PNG, JPG, GIF, WebP, AVIF 이미지만 넣을 수 있습니다: ${name}`,
  imageTooLarge: (name, limit) => `${limit} 이하의 이미지만 넣을 수 있습니다: ${name}`,
  imagesDropped: "붙여넣은 내용에서 가져올 수 없는 이미지는 제외했습니다. 이미지 파일을 직접 첨부하세요.",
  dismiss: "알림 닫기",
  required: "내용을 입력하세요.",
  uploadPending: "이미지를 모두 올린 뒤 제출하세요.",
};

export const enMessages: RichTextEditorMessages = {
  toolbar: "Formatting",
  toolbarHint: "Press Alt+F10 to move to the formatting toolbar.",
  blockStyle: (current) => `Paragraph style: ${current}`,
  paragraph: "Body",
  headings: { 2: "Large heading", 3: "Medium heading", 4: "Small heading" },
  quote: "Quote",
  marks: { bold: "Bold", italic: "Italic", underline: "Underline", strike: "Strikethrough" },
  bulletList: "Bulleted list",
  orderedList: "Numbered list",
  indent: "Increase indent",
  outdent: "Decrease indent",
  undo: "Undo",
  redo: "Redo",
  link: "Link",
  linkText: "Text to display",
  linkAddress: "Address",
  linkInvalid: "Enter an address that starts with https:// or an email address.",
  linkOpen: "Open in a new tab",
  linkRemove: "Remove link",
  apply: "Apply",
  insert: "Insert",
  imageAdd: "Add images",
  imageEdit: "Edit image",
  imageAlt: "Alternative text",
  imageAltHelp: "Read aloud to people who cannot see the image.",
  imageRemove: "Delete image",
  tableInsert: "Insert table",
  tableEdit: "Edit table",
  tableRows: "Rows",
  tableColumns: "Columns",
  tableHeaderRow: "Use the first row as a header",
  tableActions: {
    "row-above": "Insert row above",
    "row-below": "Insert row below",
    "column-before": "Insert column before",
    "column-after": "Insert column after",
    "header-row": "Toggle header row",
    "delete-row": "Delete row",
    "delete-column": "Delete column",
    "delete-table": "Delete table",
  },
  uploading: (count) => `Uploading ${count} image${count === 1 ? "" : "s"}.`,
  uploadCancel: "Cancel upload",
  uploadFailed: (name) => `Could not upload the image: ${name}`,
  uploadRetry: "Try again",
  imageType: (name) => `Only PNG, JPG, GIF, WebP and AVIF images can be added: ${name}`,
  imageTooLarge: (name, limit) => `Only images up to ${limit} can be added: ${name}`,
  imagesDropped: "Some pasted images could not be brought over. Add the image files instead.",
  dismiss: "Dismiss message",
  required: "Enter some content.",
  uploadPending: "Wait until every image is uploaded before you submit.",
};
