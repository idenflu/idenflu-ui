import { readFile } from "node:fs/promises";
import { resolve } from "node:path";

// Standalone publish artifacts scheduled for removal. They stay out of
// styles.css. Do not use them as a reference for new component styles.
// See docs/development/deprecated-styles.md.
export const deprecatedStyleArtifacts = {
  "tokens.css": "src/styles/tokens.css",
  "base.css": "src/styles/base.css",
  "fields.css": "src/styles/fields.css",
  "theme.css": "src/styles/theme.css",
  "reset.css": "src/styles/reset.css",
};
export const componentStyleAddons = {
  "tokens.css": deprecatedStyleArtifacts["tokens.css"],
  "base.css": deprecatedStyleArtifacts["base.css"],
  "fields.css": deprecatedStyleArtifacts["fields.css"],
  "theme.css": deprecatedStyleArtifacts["theme.css"],
};
export const documentStyleFiles = {
  "reset.css": deprecatedStyleArtifacts["reset.css"],
  "normalize.css": "src/styles/normalize.css",
};

export function readTokenStyles(packageRoot) {
  return readFile(
    resolve(packageRoot, deprecatedStyleArtifacts["tokens.css"]),
    "utf8"
  );
}

// Package-root-relative sources, in dependency order. Keep document styles opt-in.
// Each component owns its base, variants, states and responsive rules together.
export const componentStyles = [
  "src/styles/space.css",
  "src/styles/colors.css",
  "src/styles/fonts.css",
  "src/styles/shared.css",
  "src/components/icon/icon.css",
  "src/icons/svg-icon.css",
  "src/components/button/button.css",
  "src/components/button-group/buttonGroup.css",
  "src/components/icon-button/icon-button.css",
  "src/components/field/field.css",
  "src/components/text-area/text-area.css",
  "src/components/select/select.css",
  "src/components/selection/selection.css",
  "src/components/segmented/segmented.css",
  "src/components/tabs/tabs.css",
  "src/components/badge/badge.css",
  "src/components/badge/BadgeAnchor.css",
  "src/components/alert/alert.css",
  "src/components/accordion/accordion.css",
  "src/components/table/table.css",
  "src/components/pagination/pagination.css",
  "src/components/dialog/dialog.css",
  "src/components/drawer/drawer.css",
  "src/components/tooltip/tooltip.css",
  "src/components/dropdown-menu/dropdownMenu.css",
  "src/components/popover/popover.css",
  "src/components/toast/toast.css",
  "src/components/tree/tree.css",
  "src/components/chip/chip.css",
  "src/components/select/inline-select-tags.css",
  "src/components/list/list.css",
  "src/components/progress/progress.css",
  "src/components/slider/slider.css",
  "src/components/slides/slides.css",
  "src/components/card/card.css",
  "src/components/skeleton/skeleton.css",
  "src/components/spinner/spinner.css",
  "src/components/nova-spinner/nova-spinner.css",
  "src/components/file-upload/file-upload.css",
  "src/components/avatar/avatar.css",
  "src/components/stepper/stepper.css",
  "src/components/number-field/numberField.css",
  "src/components/date-picker/date-picker.css",
  "src/components/datetime-picker/datetime-picker.css",
  "src/components/time-picker/time-picker.css",
  "src/components/data-state/data-state.css",
  "src/components/data-grid/data-grid.css",
  "src/components/divider/divider.css",
  "src/components/code-block/code-block.css",
  "src/components/grid/grid.css",
];
