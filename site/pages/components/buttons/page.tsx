import { ButtonBasicDemos } from "./basic-demo";
import { ButtonUsageGuide } from "./usage-guide";
import { ButtonColorDemos } from "./color-demo";
import { ButtonStateDemos } from "./states-demo";
import { ButtonToggleDemos } from "./toggle-demo";
import { ButtonSizeDemos } from "./size-demo";
import { ButtonIconsDemos } from "./icons-demo";
import { ButtonLinkDemos } from "./link-demo";
import { ButtonTextDemos } from "./text-demo";
import { ButtonAPIReference, ButtonStyleReference } from "./api-reference";
import { ButtonPlaygroundDemos } from "./playground-demo";

// Former section links are redirected in shell.tsx (buttonSectionAliases).
export function ButtonDemos() {
  return (
    <>
      <ButtonBasicDemos />
      <ButtonUsageGuide />
      <ButtonPlaygroundDemos />
      <ButtonColorDemos />
      <ButtonStateDemos />
      <ButtonTextDemos />
      <ButtonToggleDemos />
      <ButtonSizeDemos />
      <ButtonIconsDemos />
      <ButtonLinkDemos />
      <ButtonAPIReference />
      <ButtonStyleReference />
    </>
  );
}
