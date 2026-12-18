import type { CSSProperties } from "react";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { Spinner } from "../../packages/react/src/components/spinner/Spinner";
import spinnerStyles from "../../packages/react/src/components/spinner/spinner.css?inline";
import novaSpinnerStyles from "../../packages/react/src/components/nova-spinner/nova-spinner.css?inline";
import normalize from "../../packages/react/src/styles/normalize.css?inline";
import colors from "../../packages/react/src/styles/colors.css?inline";

const styles = [normalize, colors, spinnerStyles, novaSpinnerStyles].join("\n");
const previewStyle = {
  "--motion-spinner": "1200ms",
  "--inverse-text": "var(--text-on-color)",
  display: "grid",
  placeItems: "center",
  width: "6rem",
  height: "6rem",
} as CSSProperties;

const meta = {
  title: "Spinner",
  component: Spinner,
  parameters: {
    layout: "centered",
    controls: { include: ["variant", "size", "color"] },
  },
  args: {
    variant: "ring",
    size: "md",
    color: "primary",
  },
  argTypes: {
    variant: { control: "select", options: ["ring", "dual", "dots", "bars", "nova"] },
    size: { control: "select", options: ["sm", "md", "lg"] },
    color: { control: "select", options: ["primary", "neutral", "inverse"] },
  },
} satisfies Meta<typeof Spinner>;

export default meta;

export const Playground: StoryObj<typeof meta> = {
  render: (args) => (
    <div
      style={{
        ...previewStyle,
        background: args.color === "inverse" ? "var(--canvas-inverse)" : "var(--canvas)",
      }}
    >
      <style>{styles}</style>
      <Spinner {...args} />
    </div>
  ),
};
