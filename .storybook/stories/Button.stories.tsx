import type { ComponentProps, CSSProperties } from "react";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { Button } from "../../packages/react/src/components/button/Button";
import { Icon } from "../../packages/react/src/components/icon/Icon";
import buttonStyles from "../../packages/react/src/components/button/button.css?inline";
import iconStyles from "../../packages/react/src/components/icon/icon.css?inline";
import spinnerStyles from "../../packages/react/src/components/spinner/spinner.css?inline";
import normalize from "../../packages/react/src/styles/normalize.css?inline";
import fonts from "../../packages/react/src/styles/fonts.css?inline";
import colors from "../../packages/react/src/styles/colors.css?inline";
import shared from "../../packages/react/src/styles/shared.css?inline";
import space from "../../packages/react/src/styles/space.css?inline";

type Args = Pick<
  ComponentProps<typeof Button>,
  | "variant"
  | "color"
  | "size"
  | "fullWidth"
  | "iconOnly"
  | "disabled"
  | "loading"
> & { children?: string };

const meta = {
  title: "Button",
  component: Button,
  parameters: {
    controls: {
      include: [
        "children",
        "variant",
        "color",
        "size",
        "fullWidth",
        "iconOnly",
        "disabled",
        "loading",
      ],
    },
  },
  args: {
    children: "버튼",
    variant: "default",
    color: "primary",
    size: "md",
    fullWidth: false,
    iconOnly: false,
    disabled: false,
    loading: false,
  },
  argTypes: {
    children: { control: "text" },
    variant: { control: "select", options: ["default", "outline", "ghost"] },
    color: { control: "select", options: ["primary", "secondary", "danger"] },
    size: { control: "select", options: ["sm", "md", "lg"] },
    fullWidth: { control: "boolean" },
    iconOnly: { control: "boolean" },
    disabled: { control: "boolean" },
    loading: { control: "boolean" },
  },
} satisfies Meta<Args>;

export default meta;

const styles = [normalize, fonts, colors, shared, space, spinnerStyles, buttonStyles, iconStyles].join("\n");
const iconStyle = { "--icon-size": "16px" } as CSSProperties;

export const Playground: StoryObj<Args> = {
  render: ({ children, iconOnly, ...args }) => (
    <>
      <style>{styles}</style>
      <Button {...args} iconOnly={iconOnly} aria-label={iconOnly ? children || "추가" : undefined}>
        {iconOnly ? <Icon name="plus" style={iconStyle} /> : children}
      </Button>
    </>
  ),
};
