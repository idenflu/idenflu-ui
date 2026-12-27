import * as React from "react";
import { Box, Button, RichTextEditor, Text, type RichTextDocument, type RichTextImageUpload } from "@idenflu/idf-ui-react";

// 실제 앱에서는 파일을 서버에 올리고 응답으로 받은 주소를 돌려줍니다.
const requestUpload = (attempt: number, signal: AbortSignal) =>
  new Promise<string>((resolve, reject) => {
    const timer = setTimeout(
      () => (attempt === 1 ? reject(new Error("network")) : resolve("./assets/image-viewer/conveyor-check.svg")),
      1200
    );
    signal.addEventListener("abort", () => {
      clearTimeout(timer);
      reject(signal.reason);
    });
  });

export function ImageUpload() {
  const [value, setValue] = React.useState<RichTextDocument>({
    blocks: [{ type: "paragraph", content: [{ text: "교체한 부위의 사진을 아래에 첨부합니다." }] }],
  });
  const [uploading, setUploading] = React.useState(false);
  const [notice, setNotice] = React.useState("아직 저장하지 않았습니다.");
  const attempts = React.useRef(0);
  const upload = React.useCallback<RichTextImageUpload>(async (file, { signal }) => {
    attempts.current += 1;
    const src = await requestUpload(attempts.current, signal);
    return { src, alt: file.name };
  }, []);
  return (
    <Box display="grid" gap="var(--ids-space-03)" width="100%" minWidth={0}>
      <RichTextEditor
        label="조치 결과"
        value={value}
        onValueChange={setValue}
        onImageUpload={upload}
        onUploadingChange={setUploading}
        maxImageBytes={10 * 1024 * 1024}
      />
      <Box display="flex" flexWrap="wrap" alignItems="center" gap="var(--ids-space-03)">
        <Button
          disabled={uploading}
          onClick={() => {
            const images = value.blocks.filter((block) => block.type === "image").length;
            setNotice(`이미지 ${images}장을 포함해 저장했습니다.`);
          }}
        >
          저장
        </Button>
        <Text role="status">{uploading ? "이미지를 올린 뒤 저장할 수 있습니다." : notice}</Text>
      </Box>
    </Box>
  );
}
