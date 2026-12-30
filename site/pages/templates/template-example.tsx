import { Link } from "@idenflu/idf-ui-react";
import routes from "../../dist/routes.json";
import { documentHref } from "../../document-routes";
import { TemplateActions } from "../../templates/actions";
import { templates, type TemplateId } from "../../templates/catalog";

/** The runnable template of a document: an open preview, with new tab, download and source on request. */
export function TemplateExample({ id }: { id: TemplateId }) {
  const { title, tasks, kept, pattern, surfaces, layouts } = templates.find((item) => item.id === id)!;
  return (
    <>
      <TemplateActions id={id} title={title} tasks={tasks} surfaces={surfaces} layouts={layouts} />
      {pattern && (
        <p>
          화면의 일부만 적용하려면{" "}
          <Link href={documentHref(pattern)}>{routes.find((item) => item.route === pattern)?.title} 패턴</Link>에서 구성 방법을 확인하세요.
        </p>
      )}
      <p className="site-caption">
        예제 데이터는 브라우저 메모리에만 있어 새로고침하면 처음으로 돌아갑니다.{kept && ` 다만 ${kept}`} 미리보기와 내려받는 프로젝트의 테마는 템플릿 개요의{" "}
        <Link href={documentHref("templates", "templates-theme")}>적용할 테마</Link>에서 고릅니다.
      </p>
    </>
  );
}
