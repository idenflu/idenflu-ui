/**
 * Text roles of the package, largest first. Each one is a size and a line height variable that
 * derive from --font-size-base and --line-height-base. Typography documents them and
 * Customization edits them, so both pages read this list.
 */
export const typeRoles = [
  { name: "Page title", size: "--font-size-page-title", line: "--line-height-page-title", component: '<Heading size="lg">', use: "페이지 제목" },
  { name: "Heading", size: "--font-size-heading", line: "--line-height-heading", component: "<Heading>", use: "페이지 안 섹션 제목·대화상자 제목" },
  { name: "Title", size: "--font-size-title", line: "--line-height-title", component: '<Heading size="sm">', use: "카드·작은 묶음의 제목" },
  { name: "Body", size: "--font-size-body", line: "--line-height-body", component: "<Text>", use: "본문·표·입력값·버튼" },
  { name: "Caption", size: "--font-size-caption", line: "--line-height-caption", component: "<Caption>", use: "보조 설명·상태 정보" },
] as const;
