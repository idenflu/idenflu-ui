/** Name and address rules of a project. An empty message means the value is accepted. */
export function projectFieldIssues(name: string, slug: string) {
  const address = slug.trim();
  return {
    name: name.trim() ? "" : "프로젝트 이름을 입력해주세요.",
    slug: !address ? "프로젝트 주소를 입력해주세요."
      : /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(address) ? "" : "영문 소문자, 숫자와 하이픈으로 입력해주세요.",
  };
}
