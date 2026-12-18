import * as React from "react";
import { useLocale } from "../components/locale/LocaleProvider";

export const RequiredMark = () => {
  const { field } = useLocale().messages;
  return (
    <span className="idsField-required" aria-hidden="true">
      {" "}
      {field.required}
    </span>
  );
};
