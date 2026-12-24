import * as React from "react";
import {
  changelogUrl,
  documentationCommit,
  packageDiffers,
  packageVersionLabel,
  publishedVersion,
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
        이 화면은 게시 정보가 없는 개발 빌드입니다. 예제는 <DocumentationSource /> 기준이므로 설치한 패키지와 다를 수 있습니다.
      </>
    );
  }
  return (
    <>
      <code>npm install</code>은 레지스트리의 최신 게시 버전({packageVersionLabel})을 설치합니다. 예제는 <DocumentationSource /> 기준입니다.
    </>
  );
}

/**
 * One line under a document's title while the package source has unpublished changes. It does not
 * list them: names alone missed new props, and a page without a list looked fully published.
 */
export function VersionNotice() {
  if (!packageDiffers) return null;
  return (
    <p className="doc-version-notice">
      최신 소스 기준 문서입니다. 설치되는 {packageVersionLabel}과 다를 수 있습니다.{" "}
      <a href={changelogUrl}>변경 이력</a>
    </p>
  );
}
