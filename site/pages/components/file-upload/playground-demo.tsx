import * as React from "react";
import { Box, FileUpload, type FileUploadAttachment } from "@idenflu/idf-ui-react";
import { Section } from "../../../components/Section";
import {
  PropsPlayground,
  jsxAttributes,
  type PlaygroundControl,
} from "../../../components/PropsPlayground";

const mebibyte = 1024 * 1024;

export type FileUploadPlaygroundValues = {
  accept: "all" | "image" | "pdf";
  maxSize: "none" | "1" | "5";
  multiple: boolean;
  append: boolean;
  maxFiles: "none" | "3";
  maxTotalSize: "none" | "10";
  invalidFileBehavior: "clear" | "keep";
  attachments: boolean;
  labelPosition: "top" | "left";
  required: boolean;
  disabled: boolean;
};

export const fileUploadPlaygroundDefaults: FileUploadPlaygroundValues = {
  accept: "all",
  maxSize: "none",
  multiple: false,
  append: false,
  maxFiles: "none",
  maxTotalSize: "none",
  invalidFileBehavior: "clear",
  attachments: false,
  labelPosition: "top",
  required: false,
  disabled: false,
};

const severalFiles = { name: "multiple" as const, values: ["true"] };

export const fileUploadPlaygroundControls: readonly PlaygroundControl<FileUploadPlaygroundValues>[] = [
  { name: "accept", options: [{ value: "all", label: "모든 파일" }, { value: "image", label: "이미지" }, { value: "pdf", label: "PDF" }] },
  { name: "maxSize", label: "maxSizeBytes", options: [{ value: "none", label: "제한 없음" }, { value: "1", label: "1MB" }, { value: "5", label: "5MB" }] },
  { name: "multiple" },
  { name: "append", belongsTo: severalFiles },
  { name: "maxFiles", options: [{ value: "none", label: "제한 없음" }, { value: "3" }], belongsTo: severalFiles },
  { name: "maxTotalSize", label: "maxTotalSizeBytes", options: [{ value: "none", label: "제한 없음" }, { value: "10", label: "10MB" }], belongsTo: severalFiles },
  { name: "invalidFileBehavior", options: [{ value: "clear" }, { value: "keep" }] },
  { name: "attachments", label: "attachments (저장된 첨부)" },
  { name: "labelPosition", options: [{ value: "top" }, { value: "left" }] },
  { name: "required" },
  { name: "disabled" },
];

const accepted = { all: undefined, image: "image/*", pdf: ".pdf" } as const;

/** Props with a plain value that differ from the defaults, in the order the copied code writes them. */
export function fileUploadPlaygroundProps(values: FileUploadPlaygroundValues) {
  return {
    accept: accepted[values.accept],
    multiple: values.multiple || undefined,
    append: values.append || undefined,
    maxFiles: values.maxFiles === "none" ? undefined : Number(values.maxFiles),
    invalidFileBehavior: values.invalidFileBehavior === "clear" ? undefined : values.invalidFileBehavior,
    labelPosition: values.labelPosition === "top" ? undefined : values.labelPosition,
    required: values.required || undefined,
    disabled: values.disabled || undefined,
  };
}
/** The rule in words, as the usage guidance asks for. maxFiles and the total show themselves as usage. */
const fileRule = (values: FileUploadPlaygroundValues) => [
  values.accept !== "all" && `${values.accept === "image" ? "이미지" : "PDF"} 파일만 선택할 수 있습니다.`,
  values.maxSize !== "none" && `파일 하나는 ${values.maxSize}MB까지 첨부할 수 있습니다.`,
].filter(Boolean).join(" ") || undefined;
const megabytes = (value: string) => (value === "none" ? undefined : Number(value));

const savedFiles: readonly FileUploadAttachment[] = [
  { id: "contract", name: "계약서.pdf", size: 482304 },
  { id: "site", name: "현장 사진.jpg", size: 1258291 },
];

/** The preview. fileUploadPlaygroundCode writes the same component for the same values. */
export function FileUploadPlaygroundExample({ values }: { values: FileUploadPlaygroundValues }) {
  const [files, setFiles] = React.useState<File[]>([]);
  const [saved, setSaved] = React.useState(savedFiles);
  const size = megabytes(values.maxSize), total = megabytes(values.maxTotalSize);
  return (
    <Box display="grid" gap="var(--ids-space-02)" width="100%" minWidth={0}>
      <FileUpload
        label="첨부 파일"
        helperText={fileRule(values)}
        {...fileUploadPlaygroundProps(values)}
        maxSizeBytes={size && size * mebibyte}
        maxTotalSizeBytes={total && total * mebibyte}
        files={files}
        onFilesChange={setFiles}
        attachments={values.attachments ? saved : undefined}
        onAttachmentRemove={values.attachments ? (removed) => setSaved(saved.filter((item) => item.id !== removed.id)) : undefined}
      />
      <span role="status" style={{ overflowWrap: "anywhere" }}>
        {files.length ? `새 파일 ${files.length}개: ${files.map((file) => file.name).join(", ")}` : "새로 고른 파일이 없습니다."}
      </span>
    </Box>
  );
}

// Lines are kept apart so the generator is not read as one copied module of this page.
export function fileUploadPlaygroundCode(values: FileUploadPlaygroundValues) {
  const size = megabytes(values.maxSize), total = megabytes(values.maxTotalSize), rule = fileRule(values);
  return [
    "import { useState } from 'react';",
    `import { Box, FileUpload${values.attachments ? ", type FileUploadAttachment" : ""} } from '@idenflu/idf-ui-react';`,
    "import '@idenflu/idf-ui-react/styles.css';",
    "",
    ...(values.attachments ? [
      "// 서버에서 받은 첨부입니다. 저장과 삭제는 앱이 처리합니다.",
      "const savedFiles: readonly FileUploadAttachment[] = [",
      ...savedFiles.map(({ id, name, size }) => `  { id: '${id}', name: '${name}', size: ${size} },`),
      "];",
      "",
    ] : []),
    "export function FileUploadExample() {",
    "  const [files, setFiles] = useState<File[]>([]);",
    ...(values.attachments ? ["  const [saved, setSaved] = useState(savedFiles);"] : []),
    "  return (",
    '    <Box display="grid" gap="var(--ids-space-02)" width="100%" minWidth={0}>',
    "      <FileUpload",
    '        label="첨부 파일"',
    ...(rule ? [`        helperText="${rule}"`] : []),
    ...Object.entries(fileUploadPlaygroundProps(values)).filter(([, value]) => value !== undefined)
      .map(([name, value]) => `       ${jsxAttributes({ [name]: value })}`),
    ...(size ? [`        maxSizeBytes={${size} * 1024 * 1024}`] : []),
    ...(total ? [`        maxTotalSizeBytes={${total} * 1024 * 1024}`] : []),
    "        files={files}",
    "        onFilesChange={setFiles}",
    ...(values.attachments ? [
      "        attachments={saved}",
      "        onAttachmentRemove={(removed) => setSaved(saved.filter((item) => item.id !== removed.id))}",
    ] : []),
    "      />",
    '      <span role="status" style={{ overflowWrap: "anywhere" }}>',
    "        {files.length ? `새 파일 ${files.length}개: ${files.map((file) => file.name).join(', ')}` : '새로 고른 파일이 없습니다.'}",
    "      </span>",
    "    </Box>",
    "  );",
    "}",
  ].join("\n");
}

export function FileUploadPlaygroundDemos() {
  return (
    // Unnumbered, so the numbered addresses of later sections stay the same.
    <Section
      id="file-upload-playground"
      numbered={false}
      title="FileUpload 조합 편집기"
      description="받을 형식과 용량을 정한 뒤 파일을 골라 봅니다. multiple을 켜면 이어서 추가하기(append)와 개수·합계 제한을 함께 쓸 수 있습니다. 받는 기준을 바꾸면 고른 파일을 비웁니다. 파일은 전송하지 않습니다."
    >
      <PropsPlayground
        label="FileUpload"
        controls={fileUploadPlaygroundControls}
        defaults={fileUploadPlaygroundDefaults}
        code={fileUploadPlaygroundCode}
      >
        {(values) => (
          // Files are checked when they are picked, so another rule starts over instead of keeping files it rejects.
          <FileUploadPlaygroundExample
            key={[values.accept, values.maxSize, values.multiple, values.maxFiles, values.maxTotalSize].join()}
            values={values}
          />
        )}
      </PropsPlayground>
    </Section>
  );
}
