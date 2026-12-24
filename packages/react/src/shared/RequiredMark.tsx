import * as React from "react";
import { useLocale } from "../components/locale/LocaleProvider";
import { RequiredMarkContext } from "./required-mark-context";

/**
 * Visual mark next to a required label. The field's own mark wins over the
 * provider's, and only undefined falls through, so null and false hide the mark
 * together with its spacing while 0 is shown. The control states required on its
 * own; the mark is always hidden from assistive technology.
 */
export const RequiredMark = ({ mark }: { mark?: React.ReactNode }) => {
  const { field } = useLocale().messages;
  const shared = React.useContext(RequiredMarkContext);
  const own = mark === undefined ? shared : mark;
  const content = own === undefined ? field.required : own;
  if (content == null || typeof content === "boolean" || content === "")
    return null;
  return (
    <span className="idsField-required" aria-hidden="true">
      {" "}
      {content}
    </span>
  );
};
