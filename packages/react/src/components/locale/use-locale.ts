import * as React from "react";
import * as colorPicker from "./color-picker-messages";
import * as splitButton from "./split-button-messages";
import * as dataGrid from "./data-grid-messages";
import * as ganttChart from "./gantt-chart-messages";
import * as kanbanBoard from "./kanban-board-messages";
import {
  LocaleContext,
  resolveGroup,
  type GroupMessages,
  type SeparateGroup,
  type SharedMessages,
} from "./locale-context";
import * as richTextEditor from "./rich-text-editor-messages";
import * as transferList from "./transfer-list-messages";

type ResolvedMessages = SharedMessages & { [Group in SeparateGroup]: GroupMessages<Group> };

/**
 * Current locale and resolved messages. This one is for apps and has the text of every component.
 * Components read the shared text from LocaleProvider and large ones add only their own.
 */
export function useLocale(): { locale: string; messages: ResolvedMessages } {
  const value = React.useContext(LocaleContext);
  return React.useMemo(
    () => ({
      locale: value.locale,
      messages: {
        ...value.messages,
        colorPicker: resolveGroup(value, "colorPicker", colorPicker.koMessages, colorPicker.enMessages),
        splitButton: resolveGroup(value, "splitButton", splitButton.koMessages, splitButton.enMessages),
        dataGrid: resolveGroup(value, "dataGrid", dataGrid.koMessages, dataGrid.enMessages),
        kanbanBoard: resolveGroup(value, "kanbanBoard", kanbanBoard.koMessages, kanbanBoard.enMessages),
        ganttChart: resolveGroup(value, "ganttChart", ganttChart.koMessages, ganttChart.enMessages),
        transferList: resolveGroup(value, "transferList", transferList.koMessages, transferList.enMessages),
        richTextEditor: resolveGroup(value, "richTextEditor", richTextEditor.koMessages, richTextEditor.enMessages),
      },
    }),
    [value]
  );
}
