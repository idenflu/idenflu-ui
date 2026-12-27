import * as React from "react";
import { Box, Button, FileUpload, ImageViewer, Text } from "@idenflu/idf-ui-react";
import { ImageIcon } from "@idenflu/idf-ui-react/icons";

// SVG는 모양을 바꾸는 코드를 담을 수 있어 첨부 형식에서 제외합니다.
const imageTypes = ["image/png", "image/jpeg", "image/webp", "image/gif"];

export function PhotoAttachment() {
  const [files, setFiles] = React.useState<File[]>([]);
  const [open, setOpen] = React.useState(false);
  const [index, setIndex] = React.useState(0);
  // 고른 파일 가운데 이미지만 엽니다. PDF는 첨부 목록에만 남습니다.
  const photos = files.filter((file) => imageTypes.includes(file.type));
  return (
    <Box display="grid" gap="var(--ids-space-03)" width="100%" minWidth={0}>
      <FileUpload
        label="현장 사진과 보고서"
        name="attachments"
        multiple
        append
        accept={[...imageTypes, "application/pdf"].join(",")}
        maxSizeBytes={10 * 1024 * 1024}
        invalidFileBehavior="keep"
        helperText="PNG, JPG, WebP, GIF 이미지와 PDF를 파일당 10MB까지 첨부할 수 있습니다."
        files={files}
        onFilesChange={setFiles}
      />
      <Box display="flex" flexWrap="wrap" alignItems="center" gap="var(--ids-space-03)">
        <Button
          variant="outline"
          color="secondary"
          aria-haspopup="dialog"
          disabled={photos.length === 0}
          onClick={() => {
            setIndex(0);
            setOpen(true);
          }}
        >
          <ImageIcon />
          이미지 {photos.length}장 보기
        </Button>
        <Text role="status">
          {files.length === 0
            ? "첨부한 파일이 없습니다."
            : `첨부 ${files.length}개 중 이미지 ${photos.length}장`}
        </Text>
      </Box>
      {/* File을 그대로 전달하면 로컬 주소를 만들고 해제하는 일은 ImageViewer가 맡습니다. */}
      <ImageViewer
        images={photos.map((file) => ({ src: file, name: file.name }))}
        open={open}
        onOpenChange={setOpen}
        index={index}
        onIndexChange={setIndex}
      />
    </Box>
  );
}
