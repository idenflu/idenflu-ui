import * as React from "react";
import { Alert, AlertDescription, AlertTitle } from "@idenflu/idf-ui-react";
import {
  documentationCommit,
  packageVersionLabel,
  publishedVersion,
  releaseCompared,
  unpublished,
  unpublishedImports,
} from "./published-version";

/** The commit the documentation and its examples follow, or the build's own source when it was not recorded. */
export function DocumentationSource() {
  return documentationCommit ? <>소스 커밋 <code>{documentationCommit}</code></> : <>문서를 빌드한 소스</>;
}

/** What `npm install` gives, set apart from the source the examples follow. */
export function InstallableVersionNote() {
  if (!publishedVersion) {
    return (
      <>
        이 화면은 게시 정보가 없는 개발 빌드입니다. 예제는 <DocumentationSource /> 기준이므로 설치한 패키지에 없는 경로나 컴포넌트를 쓸 수 있습니다.
      </>
    );
  }
  return (
    <>
      <code>npm install</code>은 레지스트리의 최신 게시 버전({packageVersionLabel})을 설치합니다. 예제는 <DocumentationSource /> 기준이며,{" "}
      {releaseCompared
        ? "설치되는 버전에 아직 없는 경로나 컴포넌트를 쓰는 예제에는 경고를 표시합니다."
        : "이 빌드는 예제를 게시본과 대조하지 않았으므로 설치한 버전의 변경 이력에서 사용할 수 있는 기능을 확인하세요."}
    </>
  );
}

/**
 * Warns before an example is copied when the release `npm install` gives lacks a public import
 * path or named export it uses. Builds that did not compare their imports with a release, such
 * as development builds, render nothing.
 */
export function UnpublishedNotice({
  code = [],
  specifiers = [],
  components = [],
}: {
  /** Copyable example code whose import statements are checked. */
  code?: string | readonly string[];
  /** Public import paths the section relies on outside its example code. */
  specifiers?: readonly string[];
  /** Component names listed by API tables without an import statement. */
  components?: readonly string[];
}) {
  const missing = [...new Set([
    ...unpublishedImports(code),
    ...specifiers.flatMap(specifier => unpublished(specifier)),
    ...unpublished("@idenflu/idf-ui-react", components),
  ])];
  if (!missing.length) return null;
  return (
    <Alert severity="warning">
      <AlertTitle>{packageVersionLabel}에서 아직 사용할 수 없습니다</AlertTitle>
      <AlertDescription>
        {missing.map((item, index) => (
          <React.Fragment key={item}>
            {index > 0 && ", "}
            <code>{item}</code>
          </React.Fragment>
        ))}
      </AlertDescription>
      <AlertDescription>
        문서와 예제는 <DocumentationSource /> 기준입니다. 위 항목은 아직 게시되지 않아 설치되는 {packageVersionLabel}에는 없으며, 다음 버전이 게시된 뒤 사용할 수 있습니다.
      </AlertDescription>
    </Alert>
  );
}
