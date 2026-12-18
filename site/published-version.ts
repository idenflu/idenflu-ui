// Pages resolves the authenticated registry metadata at build time.
const published = typeof document === "undefined" ? undefined :
  document.querySelector<HTMLMetaElement>('meta[name="idenflu-ui-published-version"]')?.content;

export const packageVersionLabel = published ? `v${published}` : "개발 빌드";
